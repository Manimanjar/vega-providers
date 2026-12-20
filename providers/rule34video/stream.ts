import { Stream, ProviderContext } from "../types";

const URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
const DEFAULT_BASE_URL = "https://rule34video.com";
let memoryCache = { data: null as any, expiresAt: 0 };

async function getBase(kvStore: any, axios: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const cleanCustom = custom.trim().replace(/\/+$/, "");
        if (cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["rule34video"];
    if (cachedEntry && cachedEntry.url) {
      return cachedEntry.url.replace(/\/+$/, "");
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get("rule34video_baseUrlCacheV1");
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          return String(cached.url).replace(/\/+$/, "");
        }
      }
    } catch (e) {}
    try {
      const learned = await kvStore.get("rule34video_learnedDomain");
      if (learned && typeof learned === "string" && learned.startsWith("http")) {
        return learned.replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  return DEFAULT_BASE_URL;
}

async function resolveDirectUrl(
  url: string,
  axios: any,
  defaultHeaders: any
): Promise<string> {
  if (typeof fetch === "function") {
    try {
      const controller =
        typeof AbortController === "function" ? new AbortController() : null;
      const timeoutId = controller
        ? setTimeout(() => controller.abort(), 3500)
        : null;
      const res = await fetch(url, {
        method: "HEAD",
        redirect: "manual",
        headers: {
          "User-Agent": defaultHeaders["User-Agent"] || "Mozilla/5.0",
          Referer: defaultHeaders["Referer"] || "https://rule34video.com/",
        },
        signal: controller ? controller.signal : undefined,
      });
      if (timeoutId) clearTimeout(timeoutId);
      if (res && res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (loc && loc.startsWith("http")) return loc;
      }
    } catch (e) {}
  }
  if (axios && typeof axios.head === "function") {
    try {
      const aRes = await axios.head(url, {
        headers: defaultHeaders,
        maxRedirects: 0,
        validateStatus: (status: number) => status >= 200 && status < 400,
        timeout: 3500,
      });
      if (aRes && aRes.headers && aRes.headers.location) {
        const aLoc = aRes.headers.location;
        if (aLoc && aLoc.startsWith("http")) return aLoc;
      }
    } catch (e: any) {
      if (e.response && e.response.headers && e.response.headers.location) {
        const eLoc = e.response.headers.location;
        if (eLoc && eLoc.startsWith("http")) return eLoc;
      }
    }
  }
  return url;
}

export const getStream = async function ({
  link,
  type,
  signal,
  providerContext,
  isDownload,
}: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) return [];
  const baseUrl = await getBase(kvStore, axios);
  const videoPageUrl = link.startsWith("http")
    ? link
    : `${baseUrl}${link.startsWith("/") ? "" : "/"}${link}`;

  const defaultHeaders = {
    ...commonHeaders,
    Referer: baseUrl + "/",
    Origin: baseUrl,
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept: "*/*",
    "Accept-Language": "en-US,en;q=0.9",
  };

  try {
    const res = await axios.get(videoPageUrl, {
      headers: defaultHeaders,
      signal,
      maxRedirects: 5,
    });
    const html = res.data;
    const rawCookies = res.headers && res.headers["set-cookie"];
    const cookieArr = Array.isArray(rawCookies) ? rawCookies : (typeof rawCookies === "string" ? [rawCookies] : []);
    const pageCookies = cookieArr.map((c: string) => c.split(";")[0]).join("; ");
    const streams: Stream[] = [];
    const addedUrls = new Set<string>();
    const seenQualities = new Set<string>();
    const rawVariants: { label: string; url: string; quality: string; rank: number }[] = [];

    // 1. Direct flashvars (fastest direct CDN streams), paired by key name
    const flashVarUrlMap: { key: string; url: string }[] = [];
    for (const m of html.matchAll(/(video_(?:alt_)?url\d*):\s*['"](https?:\/\/[^'"]+)['"]/g)) {
      flashVarUrlMap.push({ key: m[1], url: m[2] });
    }
    const flashVarLabelMap: Record<string, string> = {};
    for (const m of html.matchAll(/(video_(?:alt_)?url\d*)_text:\s*['"]([^'"]+)['"]/g)) {
      flashVarLabelMap[m[1]] = m[2];
    }

    for (let i = 0; i < flashVarUrlMap.length; i++) {
      const u = flashVarUrlMap[i].url;
      const lbl = (flashVarLabelMap[flashVarUrlMap[i].key] || "").toLowerCase();
      const uLow = u.toLowerCase();

      if (!u || addedUrls.has(u)) continue;

      let qual = "720";
      let rank = 720;
      let label = "Direct 720p HD (High Speed CDN)";

      if (lbl.includes("4k") || lbl.includes("2160") || uLow.includes("2160p") || uLow.includes("_4k")) {
        qual = "2160";
        rank = 2160;
        label = "Direct 4K Ultra HD (High Speed CDN)";
      } else if (lbl.includes("1080") || uLow.includes("1080p")) {
        qual = "1080";
        rank = 1080;
        label = "Direct 1080p Full HD (High Speed CDN)";
      } else if (lbl.includes("720") || uLow.includes("720p")) {
        qual = "720";
        rank = 720;
        label = "Direct 720p HD (High Speed CDN)";
      } else if (lbl.includes("480") || uLow.includes("480p")) {
        qual = "480";
        rank = 480;
        label = "Direct 480p SD (High Speed CDN)";
      } else if (lbl.includes("360") || uLow.includes("360p") || uLow.includes("_360")) {
        qual = "360";
        rank = 360;
        label = "Direct 360p (High Speed CDN)";
      }

      if (seenQualities.has(qual)) continue;
      seenQualities.add(qual);
      addedUrls.add(u);
      rawVariants.push({ label, url: u, quality: qual, rank });
    }

    // 2. Fallback to download links only for missing qualities
    const $ = cheerio.load(html);
    $("a.tag_item_download, a[href*='download=true']").each((_, el) => {
      const href = $(el).attr("href");
      const text = $(el).text().trim();
      if (!href || addedUrls.has(href)) return;

      let qual = "720";
      let rank = 720;
      let label = "Direct 720p HD (High Speed CDN)";

      const tLow = text.toLowerCase();
      const hLow = href.toLowerCase();
      if (tLow.includes("4k") || tLow.includes("2160") || hLow.includes("2160p") || hLow.includes("_4k")) {
        qual = "2160";
        rank = 2160;
        label = "Direct 4K Ultra HD (High Speed CDN)";
      } else if (tLow.includes("1080") || hLow.includes("1080p")) {
        qual = "1080";
        rank = 1080;
        label = "Direct 1080p Full HD (High Speed CDN)";
      } else if (tLow.includes("720") || hLow.includes("720p")) {
        qual = "720";
        rank = 720;
        label = "Direct 720p HD (High Speed CDN)";
      } else if (tLow.includes("480") || hLow.includes("480p")) {
        qual = "480";
        rank = 480;
        label = "Direct 480p SD (High Speed CDN)";
      } else if (tLow.includes("360") || hLow.includes("360p") || hLow.includes("_360")) {
        qual = "360";
        rank = 360;
        label = "Direct 360p (High Speed CDN)";
      }

      if (seenQualities.has(qual)) return;
      seenQualities.add(qual);
      addedUrls.add(href);
      rawVariants.push({ label, url: href, quality: qual, rank });
    });

    rawVariants.sort((a, b) => b.rank - a.rank);

    const resolveHeaders = {
      ...defaultHeaders,
      Cookie: pageCookies || undefined,
      Referer: videoPageUrl,
    };

    // Resolve all direct CDN redirects in parallel (cut latency from ~4-14s to ~630ms)
    await Promise.all(
      rawVariants.map(async (item) => {
        try {
          const direct = await resolveDirectUrl(item.url, axios, resolveHeaders);
          if (direct && direct.startsWith("http") && direct !== item.url) {
            item.url = direct;
          }
        } catch (e) {}
      })
    );

    const streamHeaders: Record<string, string> = {
      Referer: baseUrl + "/",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    };
    if (pageCookies) {
      streamHeaders.Cookie = pageCookies;
    }

    for (const v of rawVariants) {
      streams.push({
        server: v.label,
        link: v.url,
        type: "mp4",
        quality: v.quality,
        headers: streamHeaders,
      });
    }

    return streams;
  } catch (err: any) {
    console.error("Rule34Video stream extraction error:", err?.message || err);
    return [];
  }
};
