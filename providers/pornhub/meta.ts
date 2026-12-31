import { Info, ProviderContext } from "../types";
import { parsePartTitle, fetchSeriesParts, isExplicitSeriesTitle } from "../series";
import {
  buildDesktopHeaders,
  decodeHtmlEntities as baseDecodeHtmlEntities,
  isAbortError,
  normalizeSafeHttpUrl,
  normalizeValidOrigin,
  raceWithTimeout,
} from "../http";

const DEFAULT_BASE_URL = "https://www.pornhub.org";
const BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";
const PORNHUB_HOST_RE = /(?:^|\.)pornhub\.(?:org|com|net)$/i;
const memoryCache = { data: null as any, expiresAt: 0 };

function decodeHtmlEntities(input: any): string {
  if (input == null) return "";
  let s = typeof input === "string" ? input : String(input);
  if (s.indexOf("&") === -1) return s;
  for (let pass = 0; pass < 2; pass++) {
    const next = baseDecodeHtmlEntities(s);
    if (next === s) break;
    s = next;
  }
  return s;
}

async function getBase(kvStore: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      const validCustom = normalizeValidOrigin(custom);
      if (validCustom) {
        return validCustom;
      }
    } catch (e) {}
  }
  const now = Date.now();
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learned = await kvStore.get("pornhub_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: PORNHUB_HOST_RE });
      if (validLearned) {
        return validLearned;
      }
    } catch (e) {}
  }
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["pornhub"];
    const validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: PORNHUB_HOST_RE,
    });
    if (validMem) {
      return validMem;
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validCached = normalizeValidOrigin(String(cached.url), {
            allowedHostRe: PORNHUB_HOST_RE,
          });
          if (validCached) {
            return validCached;
          }
        }
      }
    } catch (e) {}
  }
  return DEFAULT_BASE_URL;
}

function getDistinctMirrors(baseUrl: string): string[] {
  const list = [baseUrl, DEFAULT_BASE_URL, "https://rt.pornhub.com"];
  const out: string[] = [];
  for (const item of list) {
    const valid = normalizeValidOrigin(item, { allowedHostRe: PORNHUB_HOST_RE }) ||
      normalizeValidOrigin(item);
    if (valid && out.indexOf(valid) === -1) out.push(valid);
  }
  return out.slice(0, 3);
}

function parseViews(text: any): number {
  const t = String(text || "").replace(/views?/i, "").trim();
  const m = t.match(/([\d.,]+)\s*([KMB])?/i);
  if (!m) return 0;
  let numStr = m[1];
  const suffix = m[2] ? m[2].toUpperCase() : "";
  if (suffix) {
    if (numStr.indexOf(",") !== -1 && numStr.indexOf(".") === -1) {
      numStr = numStr.replace(",", ".");
    } else {
      numStr = numStr.replace(/,/g, "");
    }
  } else {
    // Handle European dot thousands separators (e.g. 1.234.567 -> 1234567)
    if (/^\d{1,3}(?:\.\d{3})+$/.test(numStr)) {
      numStr = numStr.replace(/\./g, "");
    } else if (/^\d{1,3}(?:,\d{3})+$/.test(numStr)) {
      numStr = numStr.replace(/,/g, "");
    } else {
      numStr = numStr.replace(/[.,]/g, "");
    }
  }
  let n = parseFloat(numStr) || 0;
  if (suffix === "K") n *= 1000;
  if (suffix === "M") n *= 1000000;
  if (suffix === "B") n *= 1000000000;
  return Math.round(n);
}

function parseApiDuration(text: any): number {
  const parts = String(text || "").split(":").map((p) => parseInt(p, 10) || 0);
  if (parts.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < parts.length; i++) s = s * 60 + parts[i];
  return s;
}

export function upgradePornhubImageUrl(url: string): string {
  if (!url || typeof url !== "string") return "";
  let cleanUrl = decodeHtmlEntities(url).trim().replace(/\\\//g, "/");
  if (!cleanUrl || /^data:/i.test(cleanUrl) || /^javascript:/i.test(cleanUrl)) return "";
  if (cleanUrl.startsWith("//")) cleanUrl = "https:" + cleanUrl;

  const qIdx = cleanUrl.indexOf("?");
  const queryPart = qIdx !== -1 ? cleanUrl.slice(qIdx).split("#")[0] : "";
  const hasTokenParam = /[?&](?:hdnea|token|sig|signature|expires)=/i.test(queryPart);

  const origMatch = cleanUrl.match(
    /(?:https?:\/\/[^\/]+)?(\/(?:c\d+\/)?videos\/\d+\/\d+\/\d+\/original\/[^\/?#]+\.(?:jpe?g|png|webp))/i
  );
  if (origMatch && origMatch[1]) {
    // Preserve signed token query params if present.
    return "https://ei.phncdn.com" + origMatch[1] + (hasTokenParam ? queryPart : "");
  }

  if (
    cleanUrl.includes("pix-egi.phncdn.com") ||
    cleanUrl.includes("ei.phncdn.com") ||
    (cleanUrl.includes("pix-fl.phncdn.com") && cleanUrl.includes("hdnea="))
  ) {
    return cleanUrl;
  }

  if (cleanUrl.includes("pix-cdn77.phncdn.com") && cleanUrl.includes("hdnea=")) {
    return cleanUrl.replace("pix-cdn77.phncdn.com", "pix-fl.phncdn.com");
  }

  return normalizeSafeHttpUrl(cleanUrl) || cleanUrl;
}

function extractViewkey(link: string): string | null {
  const m = String(link || "").match(/viewkey=([a-zA-Z0-9]+)/i);
  return m ? m[1] : null;
}

function normalizePageUrl(rawLink: string, baseUrl: string): string {
  return normalizeSafeHttpUrl(rawLink, baseUrl);
}

function hasGoodMetaThumb(video: any): boolean {
  if (!video) return false;
  const list = [video.default_thumb, video.thumb];
  if (Array.isArray(video.thumbs)) {
    for (const t of video.thumbs) if (t && t.src) list.push(t.src);
  }
  for (const c of list) {
    if (c && typeof c === "string") {
      const up = upgradePornhubImageUrl(c);
      if (
        up &&
        (up.includes("ei.phncdn.com") ||
          up.includes("pix-egi.phncdn.com") ||
          (up.includes("pix-fl.phncdn.com") && up.includes("hdnea=")))
      ) {
        return true;
      }
    }
  }
  return false;
}

async function fetchVideoById(
  viewkey: string,
  axios: any,
  candidateBases: string[],
  commonHeaders: any,
  signal?: AbortSignal
): Promise<any | null> {
  const thumbSizes = ["large_hd", "large", "medium"];
  let fallbackVideo: any = null;
  for (const base of candidateBases) {
    for (const ts of thumbSizes) {
      if (signal && signal.aborted) return fallbackVideo;
      try {
        const apiUrl = `${base}/webmasters/video_by_id?id=${encodeURIComponent(viewkey)}&thumbsize=${ts}`;
        const res: any = await raceWithTimeout(
          axios.get(apiUrl, {
            headers: buildDesktopHeaders(commonHeaders, {
              Accept: "application/json",
              Referer: `${base}/`,
            }),
            signal,
            timeout: 4500,
          }),
          4500,
          signal
        );
        let data = res && res.data;
        if (typeof data === "string") {
          try { data = JSON.parse(data); } catch (e) { data = null; }
        }
        if (data && data.video) {
          if (hasGoodMetaThumb(data.video)) return data.video;
          if (!fallbackVideo) fallbackVideo = data.video;
        }
      } catch (e: any) {
        if (isAbortError(e, signal)) return fallbackVideo;
        const status = e && e.response && e.response.status;
        if (status === 404 || status === 410) return null;
        break;
      }
    }
    if (fallbackVideo && hasGoodMetaThumb(fallbackVideo)) return fallbackVideo;
  }
  return fallbackVideo;
}

export const getMeta = async function (params: {
  link: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Info> {
  const { link, signal, providerContext } = params || ({} as any);
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) {
    return { title: "PornHub Video", type: "movie", linkList: [] };
  }
  if (signal && signal.aborted) {
    return { title: "PornHub Video", type: "movie", linkList: [] };
  }

  const baseUrl = await getBase(kvStore);
  const viewkey = extractViewkey(link);
  const safeWebUrl = normalizePageUrl(link, baseUrl);
  const candidateBases = getDistinctMirrors(baseUrl);

  try {
    let apiVideo: any = null;
    if (viewkey) {
      apiVideo = await fetchVideoById(viewkey, axios, candidateBases, commonHeaders, signal);
    }

    let title = apiVideo ? decodeHtmlEntities(apiVideo.title || "").trim() : "";
    let image = "";

    if (apiVideo) {
      const metaCandidates = [apiVideo.default_thumb, apiVideo.thumb];
      if (apiVideo.thumbs && Array.isArray(apiVideo.thumbs)) {
        for (const t of apiVideo.thumbs) {
          if (t && t.src) metaCandidates.push(t.src);
        }
      }

      for (const c of metaCandidates) {
        if (c && typeof c === "string" && c.includes("/original/")) {
          const up = upgradePornhubImageUrl(c);
          if (up && up.includes("ei.phncdn.com")) {
            image = up;
            break;
          }
        }
      }

      if (!image) {
        for (const c of metaCandidates) {
          if (c && typeof c === "string") {
            const up = upgradePornhubImageUrl(c);
            if (
              up &&
              (up.includes("ei.phncdn.com") ||
                up.includes("pix-egi.phncdn.com") ||
                (up.includes("pix-fl.phncdn.com") && up.includes("hdnea=")))
            ) {
              image = up;
              break;
            }
          }
        }
      }

      if (!image) {
        image = upgradePornhubImageUrl(apiVideo.default_thumb || apiVideo.thumb || "");
      }
    }

    let tags: string[] = [];
    if (apiVideo && Array.isArray(apiVideo.tags)) {
      tags = apiVideo.tags
        .map((t: any) => decodeHtmlEntities(typeof t === "string" ? t : t?.tag_name || "").trim())
        .filter(Boolean);
    }
    if (apiVideo && Array.isArray(apiVideo.categories)) {
      apiVideo.categories.forEach((c: any) => {
        const catName = decodeHtmlEntities(typeof c === "string" ? c : c?.category || "").trim();
        if (catName && !tags.includes(catName)) tags.push(catName);
      });
    }

    const cast: string[] = [];
    if (apiVideo && Array.isArray(apiVideo.pornstars)) {
      apiVideo.pornstars.forEach((p: any) => {
        const name = decodeHtmlEntities(typeof p === "string" ? p : p?.pornstar_name || "").trim();
        if (name && !cast.includes(name)) cast.push(name);
      });
    }

    let views = apiVideo ? parseInt(apiVideo.views, 10) || 1000 : 1000;
    let rawRating = apiVideo ? parseFloat(apiVideo.rating) || 0 : 0;
    let durationSec = apiVideo ? parseApiDuration(apiVideo.duration) : 600;

    if (!apiVideo && !(signal && signal.aborted)) {
      let pathPart = viewkey ? `/view_video.php?viewkey=${viewkey}` : safeWebUrl;
      if (!viewkey && /^https?:\/\//i.test(safeWebUrl)) {
        try {
          const u = new URL(safeWebUrl);
          pathPart = u.pathname + u.search;
        } catch (e) {}
      }

      let notFound = false;
      for (const curBase of candidateBases) {
        if (signal && signal.aborted) break;
        const targetUrl = `${curBase}${pathPart.startsWith("/") ? "" : "/"}${pathPart}`;
        try {
          const res: any = await raceWithTimeout(
            axios.get(targetUrl, {
              headers: buildDesktopHeaders(commonHeaders, {
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9",
                Referer: `${curBase}/`,
                Cookie: "platform=pc; bs=0",
              }),
              signal,
              timeout: 4500,
              maxRedirects: 3,
            }),
            4500,
            signal
          );

          const html = res && typeof res.data === "string" ? res.data : "";
          if (html.length > 500) {
            const $ = cheerio.load(html);
            const htmlTitle =
              decodeHtmlEntities($("h1").first().text()).trim() ||
              decodeHtmlEntities($("title").first().text().replace(/- Pornhub\.com/i, "")).trim();
            if (htmlTitle && htmlTitle !== "Video" && htmlTitle !== "Page Not Found") {
              title = htmlTitle;
            }

            const ogImg =
              $('meta[property="og:image"]').attr("content") ||
              $('meta[name="twitter:image"]').attr("content");
            if (ogImg) image = upgradePornhubImageUrl(ogImg);

            const pageViews = parseViews($(".views").first().text());
            if (pageViews > 0) views = pageViews;

            const durMeta = $('meta[property="video:duration"]').attr("content");
            if (durMeta) {
              const d = parseInt(durMeta, 10) || 0;
              if (d > 0) durationSec = d;
            }

            $('a[href*="/video/tag/"], a[href*="/categories/"]').each((_: any, el: any) => {
              const t = decodeHtmlEntities($(el).text()).trim();
              if (t && !tags.includes(t) && tags.length < 30) tags.push(t);
            });

            break;
          }
        } catch (e: any) {
          if (isAbortError(e, signal)) break;
          const st = e && e.response && e.response.status;
          if (st === 404 || st === 410) {
            notFound = true;
            break;
          }
        }
      }

      if (notFound && !title) {
        return {
          title: "Not Found",
          synopsis: "Video not found on PornHub.",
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
    }

    const finalTitle = title || (viewkey ? `PornHub Video ${viewkey}` : "PornHub Video");
    const finalImage = image || "";
    const durationMin = Math.floor((durationSec || 600) / 60);
    const durationRemSec = (durationSec || 600) % 60;
    const durFormatted = `${durationMin}m ${durationRemSec}s`;

    let synopsis = `${finalTitle} • ${durFormatted}.`;
    if (cast.length > 0) synopsis += ` Starring ${cast.join(", ")}.`;
    if (tags.length > 0) synopsis += ` Tags: ${tags.slice(0, 8).join(", ")}.`;

    const ratingStr = rawRating > 0
      ? (rawRating > 10 ? (rawRating / 10).toFixed(1) : rawRating.toFixed(1)) + "/10"
      : "7.2/10";

    const parsed = parsePartTitle(finalTitle);
    if (parsed && parsed.partNum != null && isExplicitSeriesTitle(finalTitle) && !(signal && signal.aborted)) {
      let seriesParts: any[] = [];
      let seriesTimer: any = null;
      try {
        seriesParts = await Promise.race([
          fetchSeriesParts({
            axios,
            cheerio,
            baseUrl,
            site: "pornhub",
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
        const cleanBaseTitle = decodeHtmlEntities(parsed.base || finalTitle).trim();
        const firstImage = (seriesParts[0] && seriesParts[0].image) || finalImage;
        const cleanFirstImage = upgradePornhubImageUrl(firstImage);
        return {
          title: cleanBaseTitle,
          synopsis: `${cleanBaseTitle} — ${seriesParts.length} parts. ${cast.length > 0 ? "Starring " + cast.join(", ") + "." : ""}`,
          image: cleanFirstImage,
          poster: cleanFirstImage,
          imdbId: "",
          type: "series",
          tags,
          cast,
          rating: ratingStr,
          views,
          duration: durationSec,
          webUrl: safeWebUrl,
          linkList: [
            {
              title: "Parts",
              directLinks: seriesParts.map((p) => ({
                title: decodeHtmlEntities(p.title || "Part").trim(),
                link: normalizePageUrl(p.link || "", baseUrl),
                type: "movie",
              })),
            },
          ],
        };
      }
    }

    return {
      title: finalTitle,
      synopsis,
      image: finalImage,
      poster: finalImage,
      imdbId: "",
      type: "movie",
      tags,
      cast,
      rating: ratingStr,
      views,
      duration: durationSec,
      webUrl: safeWebUrl,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: finalTitle || "Watch",
              link: safeWebUrl,
              type: "movie",
            },
          ],
        },
      ],
    };
  } catch (err: any) {
    const fallbackTitle = viewkey ? `PornHub Video ${viewkey}` : "PornHub Video";
    return {
      title: fallbackTitle,
      synopsis: `Watch ${fallbackTitle} on PornHub.`,
      image: "",
      poster: "",
      imdbId: "",
      type: "movie",
      tags: [],
      cast: [],
      rating: "7.0/10",
      views: 1000,
      duration: 600,
      webUrl: safeWebUrl,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: fallbackTitle,
              link: safeWebUrl,
              type: "movie",
            },
          ],
        },
      ],
    };
  }
};
