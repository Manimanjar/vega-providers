import { Info, ProviderContext } from "../types";
import { parsePartTitle, fetchSeriesParts, isExplicitSeriesTitle } from "../series";
import {
  buildDesktopHeaders,
  raceWithTimeout,
  isAbortError,
  normalizeValidOrigin,
  normalizeSafeHttpUrl,
  extractFinalUrl,
  decodeHtmlEntities,
} from "../http";

const DEFAULT_BASE_URL = "https://rule34video.com";
const RELAY_BASE = "https://vega-tv.vercel.app";
const R34_HOST_RE = /(?:^|\.)rule34video\./i;
let memoryCache = { data: null as any, expiresAt: 0 };

function isDdosChallengeHtml(html: string): boolean {
  if (!html) return false;
  if (/item\s+thumb|data-video-card-id|flashvars|vp-tags/i.test(html)) return false;
  return /ddos-guard|access denied\.|checking your browser/i.test(html.slice(0, 1200));
}

function buildProxyUrl(targetUrl: string, baseUrl: string): string {
  return (
    RELAY_BASE +
    "/api/proxy?referer=" +
    encodeURIComponent(baseUrl + "/") +
    "&origin=" +
    encodeURIComponent(baseUrl) +
    "&url=" +
    encodeURIComponent(targetUrl)
  );
}

// "... - Rule34video.com" left a dangling ".com" behind the old
// /- Rule34Video/i strip (the site title has the TLD attached).
function cleanSiteTitle(t: string): string {
  return decodeHtmlEntities(t).replace(/\s*-\s*Rule34video(\.com)?\s*$/i, "").trim();
}

function normalizeUrl(raw: string, baseUrl: string): string {
  const s = decodeHtmlEntities(raw).trim().replace(/\\\//g, "/");
  if (!s || s === "#") return "";
  return normalizeSafeHttpUrl(s, baseUrl);
}

function normalizeThumbUrl(raw: string, baseUrl: string): string {
  const u = normalizeUrl(raw, baseUrl);
  if (!u) return "";
  if (/^http:\/\//i.test(u)) {
    return "https://" + u.slice(7);
  }
  return u;
}

async function getBase(kvStore: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string") {
        const cleanCustom = normalizeValidOrigin(custom);
        if (cleanCustom && cleanCustom.indexOf("vega-tv.vercel.app") === -1) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["rule34video"];
    const valid = cachedEntry && normalizeValidOrigin(String(cachedEntry.url || ""));
    if (valid && valid.indexOf("vega-tv.vercel.app") === -1) {
      return valid;
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get("rule34video_baseUrlCacheV1");
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        const valid = cached && cached.expiresAt > now ? normalizeValidOrigin(String(cached.url || "")) : "";
        if (valid && valid.indexOf("vega-tv.vercel.app") === -1) {
          return valid;
        }
      }
    } catch (e) {}
    try {
      const learned = await kvStore.get("rule34video_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: R34_HOST_RE });
      if (validLearned && validLearned.indexOf("vega-tv.vercel.app") === -1) {
        return validLearned;
      }
    } catch (e) {}
  }

  return DEFAULT_BASE_URL;
}

async function updateLearnedDomain(res: any, baseUrl: string, kvStore: any): Promise<void> {
  try {
    const body = res && typeof res.data === "string" ? res.data : "";
    if (!body || !/item\s+thumb|data-video-card-id|flashvars/i.test(body)) return;
    const finalUrl = extractFinalUrl(res, "");
    if (!finalUrl) return;
    const origin = normalizeValidOrigin(finalUrl, { allowedHostRe: R34_HOST_RE });
    if (
      origin &&
      origin !== baseUrl &&
      origin.indexOf("vega-tv.vercel.app") === -1 &&
      kvStore &&
      typeof kvStore.set === "function"
    ) {
      await Promise.resolve(kvStore.set("rule34video_learnedDomain", origin)).catch(() => {});
    }
  } catch (e) {}
}

function matchQualityRank(text: string): number {
  if (!text) return 0;
  if (/(?:^|[^0-9a-z])(?:2160p?|4k)(?:[^0-9a-z]|$)/i.test(text) || /_2160\./i.test(text) || /_4k\b/i.test(text)) return 2160;
  if (/(?:^|[^0-9a-z])(?:1440p?|2k)(?:[^0-9a-z]|$)/i.test(text) || /_1440\./i.test(text)) return 1440;
  if (/(?:^|[^0-9a-z])1080p?(?:[^0-9a-z]|$)/i.test(text) || /_1080\./i.test(text)) return 1080;
  if (/(?:^|[^0-9a-z])720p?(?:[^0-9a-z]|$)/i.test(text) || /_720\./i.test(text)) return 720;
  if (/(?:^|[^0-9a-z])480p?(?:[^0-9a-z]|$)/i.test(text) || /_480\./i.test(text)) return 480;
  if (/(?:^|[^0-9a-z])360p?(?:[^0-9a-z]|$)/i.test(text) || /_360\./i.test(text)) return 360;
  return 0;
}

function sanitizeUrlForQuality(rawUrl: string): string {
  const s = String(rawUrl || "").toLowerCase();
  let pathname = "";
  try {
    pathname = new URL(s).pathname;
  } catch (e) {
    pathname = s.split("?")[0].split("#")[0];
  }
  return pathname.replace(/\/\d{5,}(?=\/|$)/g, "/");
}

function detectQualityFromPlayer(html: string, $: any): string {
  const candidates: string[] = [];
  for (const m of html.matchAll(/["']?\bvideo_(?:alt_)?url\d*_text\b["']?\s*:\s*['"]([^'"]+)['"]/g)) {
    candidates.push(String(m[1] || "").toLowerCase());
  }
  for (const m of html.matchAll(/["']?\bvideo_(?:alt_)?url\d*\b["']?\s*:\s*['"](https?:\/\/[^'"]+)['"]/g)) {
    candidates.push(sanitizeUrlForQuality(m[1]));
  }
  $("a.tag_item_download, a[href*='download=true']").each((_: any, el: any) => {
    const href = String($(el).attr("href") || "");
    const txt = String($(el).text() || "").toLowerCase();
    candidates.push(txt, sanitizeUrlForQuality(href));
  });
  let best = 0;
  for (const c of candidates) {
    const rank = matchQualityRank(c);
    if (rank > best) best = rank;
  }
  return best > 0 ? best + "p" : "720p";
}

const R34_ALBUMS_KV_KEY = "r34_albums";

function r34AlbumKey(link: string): string {
  const s = String(link || "").trim();
  const m = s.match(/\/video\/(\d+)/);
  if (m) return "v:" + m[1];
  return s.replace(/\/+$/, "");
}

async function getStoredAlbum(kvStore: any, url: string, rawLink: string): Promise<any | null> {
  if (!kvStore || typeof kvStore.get !== "function") return null;
  try {
    const raw = await kvStore.get(R34_ALBUMS_KV_KEY);
    if (!raw) return null;
    const map = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!map || typeof map !== "object") return null;
    const entry = map[r34AlbumKey(url)] || map[r34AlbumKey(rawLink)];
    if (entry && Array.isArray(entry.items) && entry.items.length >= 2) {
      return entry;
    }
  } catch (e) {}
  return null;
}

export const getMeta = async function (params: {
  link: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Info> {
  const { link, signal, providerContext } = params || ({} as any);
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }
  const baseUrl = await getBase(kvStore);
  const url = normalizeUrl(link, baseUrl);
  if (!url) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }

  const storedAlbum = await getStoredAlbum(kvStore, url, link);
  if (storedAlbum) {
    const label = decodeHtmlEntities(
      storedAlbum.label ||
        (storedAlbum.albumType === "compilation"
          ? "Compilation"
          : storedAlbum.albumType === "collection"
          ? "Collection"
          : "Videos")
    );
    const validItems = storedAlbum.items.filter((item: any) => item && item.link);
    if (validItems.length >= 2) {
      const firstImage =
        normalizeThumbUrl(storedAlbum.image || "", baseUrl) ||
        `${baseUrl}/apple-touch-icon.png`;
      return {
        title: decodeHtmlEntities(storedAlbum.title || label),
        synopsis: `${label} album — ${validItems.length} videos.`,
        image: firstImage,
        poster: firstImage,
        imdbId: "",
        type: "series",
        tags: [],
        rating: "8.5/10",
        webUrl: url,
        linkList: [
          {
            title: label,
            directLinks: validItems.map((item: any) => ({
              title: decodeHtmlEntities(item.title || "Video"),
              link: normalizeUrl(item.link, baseUrl) || item.link,
              type: "movie",
            })),
          },
        ],
      };
    }
  }

  if (signal && signal.aborted) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }

  try {
    const reqHeaders = buildDesktopHeaders(commonHeaders, {
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Upgrade-Insecure-Requests": "1",
      Referer: baseUrl + "/",
    });
    let res: any = null;
    let html = "";
    let needProxy = false;
    let directErr: any = null;
    try {
      res = await raceWithTimeout(
        axios.get(url, {
          headers: reqHeaders,
          signal,
          timeout: 12000,
          maxRedirects: 5,
        }),
        10000,
        signal
      );
      html = res && typeof res.data === "string" ? res.data : "";
      if (isDdosChallengeHtml(html)) needProxy = true;
    } catch (eDirect: any) {
      directErr = eDirect;
      const st = eDirect && eDirect.response && eDirect.response.status;
      if (st === 404 || st === 410 || isAbortError(eDirect, signal)) throw eDirect;
      if (st === 403 || st === 503) needProxy = true;
      else throw eDirect;
    }

    if (needProxy && !(signal && signal.aborted)) {
      try {
        const pRes = await raceWithTimeout(
          axios.get(buildProxyUrl(url, baseUrl), {
            signal,
            timeout: 12000,
            maxRedirects: 3,
          }),
          10000,
          signal
        );
        const pHtml = pRes && typeof pRes.data === "string" ? pRes.data : "";
        if (pHtml && !isDdosChallengeHtml(pHtml)) {
          res = pRes;
          html = pHtml;
          directErr = null;
        }
      } catch (eProxy) {
        if (directErr) throw directErr;
      }
    }

    if (directErr) throw directErr;
    await updateLearnedDomain(res, baseUrl, kvStore);

    if (!html || isDdosChallengeHtml(html)) {
      return { title: "Rule34Video", type: "movie", linkList: [] };
    }
    const $ = cheerio.load(html);

    if (url.includes("/tags/") || url.includes("/categories/")) {
      const directLinks: { title: string; link: string; type: "movie" }[] = [];
      const seenIds = new Set<string>();
      let firstImage = "";
      $(".item.thumb, [data-video-card-id]").each((_: any, element: any) => {
        const $el = $(element);
        const linkEl = $el.find("a.th, a[href*='/video/']").first();
        const rawHref = linkEl.attr("href") || "";
        const rawTitle = decodeHtmlEntities(
          linkEl.attr("title") ||
            $el.find("img.thumb").attr("alt") ||
            linkEl.text() ||
            ""
        )
          .replace(/\s+/g, " ")
          .trim();

        if (!rawHref || !rawTitle) return;
        if (/^advertisement$/i.test(rawTitle) || /\/d\.php\?/i.test(rawHref) || !/\/video\/\d+/i.test(rawHref)) return;
        const idM = rawHref.match(/\/video\/(\d+)/i);
        const vid = idM ? idM[1] : rawHref;
        if (seenIds.has(vid)) return;
        seenIds.add(vid);

        const abs = normalizeUrl(rawHref, baseUrl);
        if (!abs) return;

        if (!firstImage) {
          const imgEl = $el.find("img.thumb, img").first();
          const imgCandidates = [
            imgEl.attr("data-rd-src"),
            imgEl.attr("data-original"),
            imgEl.attr("data-src"),
            imgEl.attr("src"),
            imgEl.attr("data-rd-jpg"),
          ];
          for (const c of imgCandidates) {
            const normImg = normalizeThumbUrl(c || "", baseUrl);
            if (normImg) {
              firstImage = normImg;
              break;
            }
          }
        }

        directLinks.push({
          title: rawTitle,
          link: abs,
          type: "movie",
        });
      });

      const tagTitle = (
        decodeHtmlEntities($("h1").first().text()) ||
        cleanSiteTitle($("title").text()) ||
        "Tag Playlist"
      )
        .replace(/\s+/g, " ")
        .trim();

      if (!firstImage) firstImage = `${baseUrl}/apple-touch-icon.png`;

      return {
        title: tagTitle,
        synopsis: `Watch ${tagTitle} videos on Rule34Video.`,
        image: firstImage,
        poster: firstImage,
        imdbId: "",
        type: "series",
        tags: [],
        cast: [],
        rating: "8.5/10",
        webUrl: url,
        linkList: [
          {
            title: "Videos",
            directLinks,
          },
        ],
      };
    }

    const title = (
      decodeHtmlEntities($("h1").first().text()) ||
      decodeHtmlEntities($("meta[property='og:title']").attr("content")) ||
      cleanSiteTitle($("title").text()) ||
      "Video"
    )
      .replace(/\s+/g, " ")
      .trim();

    const noPlayerEl = $(".no-player").first();
    const noPlayerMsg = (
      noPlayerEl.find(".message").first().text() || noPlayerEl.text() || ""
    )
      .replace(/\s+/g, " ")
      .trim();
    if (noPlayerEl.length > 0 && !/["']?\bvideo_(?:alt_)?url\d*\b["']?\s*:/i.test(html)) {
      return {
        title: title !== "Video" ? title : "Unavailable",
        synopsis: noPlayerMsg || "This video is currently unavailable.",
        image: "",
        poster: "",
        imdbId: "",
        type: "movie",
        tags: [],
        cast: [],
        rating: "0/10",
        webUrl: url,
        linkList: [],
      };
    }

    const thumbMatch = html.match(/"thumbnailUrl"\s*:\s*"([^"]+)"/i);
    let image = normalizeThumbUrl((thumbMatch && thumbMatch[1]) || "", baseUrl);
    if (!image) {
      const idMatch = url.match(/\/video\/(\d+)/);
      if (idMatch) {
        const vid = parseInt(idMatch[1], 10);
        const bucket = Math.floor(vid / 1000) * 1000;
        image = `${baseUrl}/contents/videos_screenshots/${bucket}/${vid}/336x189/1.jpg`;
      }
    }

    const quality = detectQualityFromPlayer(html, $);

    const tags: string[] = [];
    const seenTagLower = new Set<string>();
    const addTag = (raw: string) => {
      const t = decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
      const k = t.toLowerCase();
      if (t && k !== "tags" && !seenTagLower.has(k)) {
        seenTagLower.add(k);
        tags.push(t);
      }
    };
    const fvCatsM = html.match(/["']?\bvideo_categories\b["']?\s*:\s*['"]([^'"]+)['"]/i);
    if (fvCatsM && fvCatsM[1]) {
      for (const c of fvCatsM[1].split(",")) addTag(c);
    }
    $('.vp-tags a[href*="/tags/"]').each((_: any, el: any) => {
      addTag($(el).text());
    });

    let duration = "";
    const durMatch = html.match(
      /"duration":\s*"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?"/i
    );
    if (durMatch && (durMatch[1] || durMatch[2] || durMatch[3])) {
      const h = parseInt(durMatch[1] || "0", 10);
      const m = parseInt(durMatch[2] || "0", 10);
      const s = parseInt(durMatch[3] || "0", 10);
      duration =
        h > 0
          ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
          : `${m}:${String(s).padStart(2, "0")}`;
    }

    const synopsisParts = [
      `${title}${duration ? ` — ${duration}` : ""} • ${quality}.`,
    ];
    if (tags.length > 0) {
      synopsisParts.push(`Tags: ${tags.join(", ")}.`);
    }
    const synopsis = synopsisParts.join(" ");

    const parsed = parsePartTitle(title);
    if (parsed && parsed.partNum != null && isExplicitSeriesTitle(title) && !(signal && signal.aborted)) {
      let seriesParts: any[] = [];
      try {
        seriesParts = await raceWithTimeout(
          fetchSeriesParts({
            axios,
            cheerio,
            baseUrl,
            site: "rule34video",
            baseTitle: parsed.base,
            commonHeaders,
            signal,
          }),
          1500,
          signal
        );
      } catch (e) {
        seriesParts = [];
      }
      if (seriesParts.length >= 2) {
        const firstImage =
          normalizeThumbUrl((seriesParts[0] && seriesParts[0].image) || "", baseUrl) || image;
        const seriesSynopsisParts = [
          parsed.base + " — " + seriesParts.length + " parts • " + quality + ".",
        ];
        if (tags.length > 0) {
          seriesSynopsisParts.push("Tags: " + tags.join(", ") + ".");
        }
        return {
          title: decodeHtmlEntities(parsed.base),
          synopsis: seriesSynopsisParts.join(" "),
          image: firstImage,
          poster: firstImage,
          imdbId: "",
          type: "series",
          tags,
          cast: [],
          rating: "8.5/10",
          webUrl: url,
          linkList: [
            {
              title: "Parts",
              directLinks: seriesParts.map((p) => ({
                title: decodeHtmlEntities(p.title),
                link: p.link,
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
      cast: [],
      rating: "8.5/10",
      webUrl: url,
      linkList: [
        {
          title: "Stream Video",
          quality,
          directLinks: [
            {
              title,
              link: url,
              type: "movie",
            },
          ],
        },
      ],
    };
  } catch (err: any) {
    if (isAbortError(err, signal)) {
      return { title: "Rule34Video", type: "movie", linkList: [] };
    }
    const status = err && err.response && err.response.status;
    console.error("Rule34Video meta error:", err?.message || err);
    if (status === 404 || status === 410) {
      return {
        title: "Not Found",
        synopsis: "Video not found on Rule34Video.",
        image: "",
        poster: "",
        imdbId: "",
        type: "movie",
        tags: [],
        cast: [],
        rating: "0/10",
        linkList: [],
      };
    }
    return {
      title: "Rule34Video",
      synopsis: "Unable to load video from Rule34Video.",
      image: "",
      poster: "",
      imdbId: "",
      type: "movie",
      tags: [],
      cast: [],
      rating: "0/10",
      webUrl: url,
      linkList: [],
    };
  }
};
