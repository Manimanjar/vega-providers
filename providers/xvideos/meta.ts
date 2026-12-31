import { Info, ProviderContext } from "../types";
import { parsePartTitle, fetchSeriesParts, isExplicitSeriesTitle } from "../series";
import {
  buildDesktopHeaders,
  decodeHtmlEntities,
  extractFinalUrl,
  isAbortError,
  normalizeSafeHttpUrl,
  normalizeValidOrigin,
  raceWithTimeout,
} from "../http";

const DEFAULT_BASE_URL = "https://www.xvideos.com";
const BASE_CACHE_KEY = "xvideos_baseUrlCacheV1";
const XVIDEOS_HOST_RE = /(?:^|\.)xvideos\d*\.com$/i;
let memoryCache = { data: null as any, expiresAt: 0 };

async function getBase(kvStore: any): Promise<{ baseUrl: string; hasOverride: boolean }> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      const validCustom = normalizeValidOrigin(custom);
      if (validCustom) {
        return { baseUrl: validCustom, hasOverride: true };
      }
    } catch (e) {}
  }

  const now = Date.now();
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learned = await kvStore.get("xvideos_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: XVIDEOS_HOST_RE });
      if (validLearned) {
        return { baseUrl: validLearned, hasOverride: false };
      }
    } catch (e) {}
  }

  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["xvideos"];
    const validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: XVIDEOS_HOST_RE,
    });
    if (validMem) {
      return { baseUrl: validMem, hasOverride: false };
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached =
          typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validCached = normalizeValidOrigin(String(cached.url), {
            allowedHostRe: XVIDEOS_HOST_RE,
          });
          if (validCached) {
            return { baseUrl: validCached, hasOverride: false };
          }
        }
      }
    } catch (e) {}
  }

  return { baseUrl: DEFAULT_BASE_URL, hasOverride: false };
}

function isAvifUrl(url: string): boolean {
  return /\.avif(?:\?|$)/i.test(url);
}

function raceMirrors(
  candidateBases: string[],
  pathPart: string,
  axios: any,
  commonHeaders: any,
  signal?: AbortSignal,
  maxAttemptsPerMirror = 2
): Promise<{ html: string; workingBase: string; effectiveUrl: string } | null> {
  return new Promise((resolve) => {
    let resolved = false;
    let pending = candidateBases.length;
    const timers: any[] = [];

    const finish = (val: { html: string; workingBase: string; effectiveUrl: string } | null) => {
      if (resolved) return;
      resolved = true;
      for (const t of timers) clearTimeout(t);
      resolve(val);
    };

    if (pending === 0 || signal?.aborted) {
      finish(null);
      return;
    }

    const attemptMirror = (curBase: string, attempt: number) => {
      if (resolved || signal?.aborted) {
        pending--;
        if (pending === 0 && !resolved) finish(null);
        return;
      }
      const targetUrl = `${curBase}${pathPart}`;
      const reqHeaders = buildDesktopHeaders(commonHeaders, {
        Referer: `${curBase}/`,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      });
      raceWithTimeout(
        axios.get(targetUrl, {
          headers: reqHeaders,
          signal,
          timeout: 4500,
          maxRedirects: 5,
        }),
        4500,
        signal
      )
        .then((res: any) => {
          if (resolved) return;
          const html = res && typeof res.data === "string" ? res.data : "";
          if (html.includes("html5player")) {
            const finalUrl = extractFinalUrl(res, targetUrl);
            const validOrigin = normalizeValidOrigin(finalUrl, {
              allowedHostRe: XVIDEOS_HOST_RE,
            });
            finish({
              html,
              workingBase: validOrigin || curBase,
              effectiveUrl: normalizeSafeHttpUrl(finalUrl, curBase) || targetUrl,
            });
            return;
          }
          pending--;
          if (pending === 0 && !resolved) finish(null);
        })
        .catch((err: any) => {
          if (resolved) return;
          if (isAbortError(err, signal)) {
            finish(null);
            return;
          }
          const status = err?.response?.status;
          if (!status && attempt < maxAttemptsPerMirror && !signal?.aborted) {
            const timer = setTimeout(() => attemptMirror(curBase, attempt + 1), 150);
            timers.push(timer);
            return;
          }
          pending--;
          if (pending === 0 && !resolved) finish(null);
        });
    };

    for (const curBase of candidateBases) {
      attemptMirror(curBase, 1);
    }
  });
}

function parseDurationSeconds(text: string): number {
  if (!text) return 0;
  let sec = 0;
  const hMatch = text.match(/(\d+)\s*h/i);
  const mMatch = text.match(/(\d+)\s*min/i);
  const sMatch = text.match(/(\d+)\s*sec/i);
  if (hMatch) sec += parseInt(hMatch[1], 10) * 3600;
  if (mMatch) sec += parseInt(mMatch[1], 10) * 60;
  if (sMatch) sec += parseInt(sMatch[1], 10);
  return sec;
}

export const getMeta = async function (params: {
  link: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Info> {
  const { link, signal, providerContext } = params || ({} as any);
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) {
    return { title: "XVideos Video", type: "movie", linkList: [] };
  }
  if (signal?.aborted) {
    return { title: "XVideos Video", type: "movie", linkList: [] };
  }

  const { baseUrl, hasOverride } = await getBase(kvStore);

  let pathPart = String(link || "").trim();
  if (/^https?:\/\//i.test(pathPart) || pathPart.startsWith("//")) {
    try {
      const parsedUrl = new URL(pathPart.startsWith("//") ? "https:" + pathPart : pathPart);
      pathPart = parsedUrl.pathname + parsedUrl.search;
    } catch (e) {}
  }
  if (!pathPart.startsWith("/")) {
    pathPart = "/" + pathPart;
  }

  const candidateBases = [
    baseUrl,
    DEFAULT_BASE_URL,
    "https://www.xvideos3.com",
    "https://www.xvideos2.com",
  ].filter((b, idx, arr) => b && arr.indexOf(b) === idx);

  let effectiveUrl = `${baseUrl}${pathPart}`;

  try {
    let winner = await raceMirrors(candidateBases, pathPart, axios, commonHeaders, signal);
    if (!winner && !signal?.aborted) {
      winner = await raceMirrors(candidateBases, pathPart, axios, commonHeaders, signal, 1);
    }
    if (!winner) {
      throw new Error("No valid HTML returned from any XVideos mirror");
    }

    const { html, workingBase } = winner;
    effectiveUrl = winner.effectiveUrl;
    if (!hasOverride && kvStore && typeof kvStore.set === "function" && workingBase) {
      const validLearned = normalizeValidOrigin(workingBase, {
        allowedHostRe: XVIDEOS_HOST_RE,
      });
      if (validLearned) {
        await Promise.resolve(kvStore.set("xvideos_learnedDomain", validLearned)).catch(() => {});
      }
    }

    const $ = cheerio.load(html);

    const playerTitleMatch = html.match(
      /html5player\.setVideoTitle\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const title =
      decodeHtmlEntities(
        (playerTitleMatch ? playerTitleMatch[1] : null) ||
          $("h2.page-title, .page-title, title")
            .first()
            .text()
            .replace(/- XVIDEOS\.COM/i, "")
            .trim()
      ).trim() || "Video";

    // Prefer JPG thumbnails over .avif (React Native Android <Image> handles JPG reliably)
    const playerThumbMatch = html.match(
      /html5player\.setThumbUrl\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const playerThumb169Match = html.match(
      /html5player\.setThumbUrl169\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const ogImage = normalizeSafeHttpUrl(
      decodeHtmlEntities($('meta[property="og:image"]').attr("content") || ""),
      workingBase
    );
    const thumb169 = normalizeSafeHttpUrl(
      decodeHtmlEntities(playerThumb169Match ? playerThumb169Match[1] : ""),
      workingBase
    );
    const thumbStd = normalizeSafeHttpUrl(
      decodeHtmlEntities(playerThumbMatch ? playerThumbMatch[1] : ""),
      workingBase
    );

    const image =
      (thumb169 && !isAvifUrl(thumb169) ? thumb169 : "") ||
      (ogImage && !isAvifUrl(ogImage) ? ogImage : "") ||
      (thumbStd && !isAvifUrl(thumbStd) ? thumbStd : "") ||
      thumbStd ||
      thumb169 ||
      ogImage ||
      "";

    const tags: string[] = [];
    $('.video-tags-list a[href^="/tags/"]').each((_: any, el: any) => {
      const tagText = decodeHtmlEntities($(el).text()).trim();
      if (tagText && tagText !== "Edit tags" && !tags.includes(tagText)) {
        tags.push(tagText);
      }
    });

    const cast: string[] = [];
    $(
      '.video-tags-list a[href^="/models/"], .video-tags-list a[href^="/amateurs/"]'
    ).each((_: any, el: any) => {
      const name = decodeHtmlEntities(
        $(el)
          .clone()
          .find(".count, .user-subscribe")
          .remove()
          .end()
          .text()
          .trim()
          .replace(/\s*\d+[kM]?$/, "")
      ).trim();
      if (name && !cast.includes(name)) {
        cast.push(name);
      }
    });

    const duration = $(".duration, .video-duration").first().text().trim();
    const durationSec = parseDurationSeconds(duration);
    const quality =
      html.includes("setVideoUrlHigh") || html.includes("1080p")
        ? "1080p"
        : "720p";

    const ratingMatch = $(".rating-good-perc").first().text().trim().match(/(\d+)/);
    const ratingVal = ratingMatch ? (parseInt(ratingMatch[1], 10) / 10).toFixed(1) : "8.2";
    const ratingStr = `${ratingVal}/10`;

    const synopsisParts = [
      `${title}${duration ? ` — ${duration}` : ""} • ${quality}.`,
    ];
    if (cast.length > 0) {
      synopsisParts.push(`Starring ${cast.join(", ")}.`);
    }
    if (tags.length > 0) {
      synopsisParts.push(`Tags: ${tags.join(", ")}.`);
    }
    const synopsis = synopsisParts.join(" ");

    const parsed = parsePartTitle(title);
    if (parsed && parsed.partNum != null && isExplicitSeriesTitle(title) && !signal?.aborted) {
      let seriesParts: any[] = [];
      let seriesTimer: any = null;
      try {
        seriesParts = await Promise.race([
          fetchSeriesParts({
            axios,
            cheerio,
            baseUrl: workingBase,
            site: "xvideos",
            baseTitle: parsed.base,
            commonHeaders,
            signal,
          }),
          new Promise<any[]>((resolve) => {
            seriesTimer = setTimeout(() => resolve([]), 1500);
          }),
        ]);
      } catch (e) {
        seriesParts = [];
      } finally {
        if (seriesTimer) clearTimeout(seriesTimer);
      }
      if (seriesParts.length >= 2) {
        const cleanBaseTitle = decodeHtmlEntities(parsed.base || title).trim();
        const firstImage = normalizeSafeHttpUrl(
          (seriesParts[0] && seriesParts[0].image) || image,
          workingBase
        ) || image;
        const seriesSynopsisParts = [
          cleanBaseTitle + " — " + seriesParts.length + " parts • " + quality + ".",
        ];
        if (cast.length > 0) {
          seriesSynopsisParts.push("Starring " + cast.join(", ") + ".");
        }
        if (tags.length > 0) {
          seriesSynopsisParts.push("Tags: " + tags.join(", ") + ".");
        }
        return {
          title: cleanBaseTitle,
          synopsis: seriesSynopsisParts.join(" "),
          image: firstImage,
          poster: firstImage,
          imdbId: "",
          type: "series",
          tags,
          cast,
          rating: ratingStr,
          duration: durationSec || 600,
          webUrl: effectiveUrl,
          linkList: [
            {
              title: "Parts",
              directLinks: seriesParts.map((p) => ({
                title: decodeHtmlEntities(p.title || "Part").trim(),
                link: normalizeSafeHttpUrl(p.link || "", workingBase) || p.link,
                type: "movie",
              })),
            },
          ],
        };
      }
    }

    return {
      title,
      synopsis,
      image,
      poster: image,
      imdbId: "",
      type: "movie",
      tags,
      cast,
      rating: ratingStr,
      duration: durationSec || 600,
      webUrl: effectiveUrl,
      linkList: [
        {
          title: "Stream Video",
          quality,
          directLinks: [
            {
              title,
              link: effectiveUrl,
              type: "movie",
            },
          ],
        },
      ],
    };
  } catch (err: any) {
    console.error("XVideos meta error:", err?.message || err);
    return {
      title: "XVideos Video",
      synopsis: "Watch video on XVideos.",
      image: "",
      poster: "",
      imdbId: "",
      type: "movie",
      tags: [],
      cast: [],
      rating: "8.0/10",
      duration: 600,
      webUrl: effectiveUrl,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: "Play",
              link: effectiveUrl,
              type: "movie",
            },
          ],
        },
      ],
    };
  }
};
