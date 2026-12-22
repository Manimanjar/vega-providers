import { Stream, ProviderContext } from "../types";

const DEFAULT_BASE_URL = "https://rule34video.com";
const HTTP_ORIGIN_RE = /^https?:\/\//i;
let memoryCache = { data: null as any, expiresAt: 0 };

function cleanStreamUrl(raw: string, baseUrl: string): string {
  let u = String(raw || "")
    .trim()
    .replace(/\\\//g, "/")
    .replace(/&amp;/g, "&")
    .replace(/^function\/\d+\//i, "");
  if (!u || u === "#" || /^javascript:/i.test(u)) return "";
  if (HTTP_ORIGIN_RE.test(u)) return u;
  if (u.startsWith("//")) return "https:" + u;
  if (u.startsWith("/")) return baseUrl.replace(/\/+$/, "") + u;
  return "";
}

async function getBase(kvStore: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string") {
        const cleanCustom = custom.trim().replace(/\/+$/, "");
        if (cleanCustom && HTTP_ORIGIN_RE.test(cleanCustom) && cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["rule34video"];
    if (cachedEntry && cachedEntry.url && HTTP_ORIGIN_RE.test(String(cachedEntry.url))) {
      return String(cachedEntry.url).trim().replace(/\/+$/, "");
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get("rule34video_baseUrlCacheV1");
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && HTTP_ORIGIN_RE.test(String(cached.url)) && cached.expiresAt > now) {
          return String(cached.url).trim().replace(/\/+$/, "");
        }
      }
    } catch (e) {}
    try {
      const learned = await kvStore.get("rule34video_learnedDomain");
      if (learned && typeof learned === "string" && HTTP_ORIGIN_RE.test(learned.trim())) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  return DEFAULT_BASE_URL;
}

function classifyQuality(lbl: string, urlStr: string, fallbackIndex: number) {
  const t = String(lbl || "").toLowerCase();
  const u = String(urlStr || "").toLowerCase();
  if (t.includes("4k") || t.includes("2160") || u.includes("2160p") || u.includes("_4k")) {
    return { qual: "2160", rank: 2160, label: "Direct 4K Ultra HD (High Speed CDN)" };
  }
  if (t.includes("1080") || u.includes("1080p")) {
    return { qual: "1080", rank: 1080, label: "Direct 1080p Full HD (High Speed CDN)" };
  }
  if (t.includes("720") || u.includes("720p")) {
    return { qual: "720", rank: 720, label: "Direct 720p HD (High Speed CDN)" };
  }
  if (t.includes("480") || u.includes("480p")) {
    return { qual: "480", rank: 480, label: "Direct 480p SD (High Speed CDN)" };
  }
  if (t.includes("360") || u.includes("360p") || u.includes("_360")) {
    return { qual: "360", rank: 360, label: "Direct 360p (High Speed CDN)" };
  }
  return {
    qual: fallbackIndex === 0 ? "auto" : "auto_" + fallbackIndex,
    rank: 100 - fallbackIndex,
    label: "Direct HD (High Speed CDN)",
  };
}

function resolveLocation(loc: string, baseUrl: string): string {
  try {
    const abs = new URL(loc, baseUrl).toString();
    return HTTP_ORIGIN_RE.test(abs) ? abs : "";
  } catch (e) {
    return HTTP_ORIGIN_RE.test(loc) ? loc : "";
  }
}

async function resolveDirectUrl(
  url: string,
  axios: any,
  defaultHeaders: Record<string, string>,
  signal?: AbortSignal
): Promise<string> {
  if (signal && signal.aborted) return url;
  const reqHeaders: Record<string, string> = {
    "User-Agent": defaultHeaders["User-Agent"] || "Mozilla/5.0",
    Referer: defaultHeaders["Referer"] || "https://rule34video.com/",
  };
  if (defaultHeaders["Cookie"]) {
    reqHeaders["Cookie"] = defaultHeaders["Cookie"];
  }

  if (typeof fetch === "function") {
    try {
      const controller =
        typeof AbortController === "function" ? new AbortController() : null;
      const onParentAbort = () => {
        if (controller) controller.abort();
      };
      if (signal && typeof signal.addEventListener === "function") {
        signal.addEventListener("abort", onParentAbort, { once: true });
      }
      const timeoutId = controller
        ? setTimeout(() => controller.abort(), 3500)
        : null;
      try {
        const res = await fetch(url, {
          method: "HEAD",
          redirect: "manual",
          headers: reqHeaders,
          signal: controller ? controller.signal : undefined,
        });
        if (res && res.status >= 300 && res.status < 400) {
          const loc = res.headers.get("location");
          if (loc) {
            const resolved = resolveLocation(loc, url);
            if (resolved) return resolved;
          }
        }
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
        if (signal && typeof signal.removeEventListener === "function") {
          signal.removeEventListener("abort", onParentAbort);
        }
      }
    } catch (e) {}
  }

  if (signal && signal.aborted) return url;
  if (axios && typeof axios.head === "function") {
    try {
      const aRes = await axios.head(url, {
        headers: reqHeaders,
        maxRedirects: 0,
        validateStatus: (status: number) => status >= 200 && status < 400,
        timeout: 3500,
        signal,
      });
      if (aRes && aRes.headers && aRes.headers.location) {
        const resolved = resolveLocation(String(aRes.headers.location), url);
        if (resolved) return resolved;
      }
    } catch (e: any) {
      if (e && e.response && e.response.headers && e.response.headers.location) {
        const resolved = resolveLocation(String(e.response.headers.location), url);
        if (resolved) return resolved;
      }
    }
  }
  return url;
}

export const getStream = async function (params: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const { link, signal, providerContext } = params || ({} as any);
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) return [];
  if (signal && signal.aborted) return [];

  const baseUrl = await getBase(kvStore);
  const videoPageUrl = cleanStreamUrl(link, baseUrl);
  if (!videoPageUrl) return [];

  const defaultHeaders: Record<string, string> = {
    ...(commonHeaders || {}),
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
      timeout: 12000,
      maxRedirects: 5,
    });
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html) return [];

    const rawCookies = res.headers && res.headers["set-cookie"];
    const cookieArr = Array.isArray(rawCookies)
      ? rawCookies
      : typeof rawCookies === "string"
      ? [rawCookies]
      : [];
    const pageCookies = cookieArr
      .map((c: any) => String(c || "").split(";")[0].trim())
      .filter(Boolean)
      .join("; ");

    const streams: Stream[] = [];
    const addedUrls = new Set<string>();
    const seenQualities = new Set<string>();
    const rawVariants: { label: string; url: string; quality: string; rank: number }[] = [];

    const flashVarUrlMap: { key: string; url: string }[] = [];
    for (const m of html.matchAll(/(video_(?:alt_)?url\d*):\s*['"]([^'"]+)['"]/g)) {
      const cleaned = cleanStreamUrl(m[2], baseUrl);
      if (cleaned) flashVarUrlMap.push({ key: m[1], url: cleaned });
    }
    const flashVarLabelMap: Record<string, string> = {};
    for (const m of html.matchAll(/(video_(?:alt_)?url\d*)_text:\s*['"]([^'"]+)['"]/g)) {
      flashVarLabelMap[m[1]] = m[2];
    }

    let unknownIdx = 0;
    for (let i = 0; i < flashVarUrlMap.length; i++) {
      const u = flashVarUrlMap[i].url;
      if (!u || addedUrls.has(u)) continue;
      const lbl = flashVarLabelMap[flashVarUrlMap[i].key] || "";
      const q = classifyQuality(lbl, u, unknownIdx);
      if (q.qual.startsWith("auto")) unknownIdx++;
      if (seenQualities.has(q.qual)) continue;
      seenQualities.add(q.qual);
      addedUrls.add(u);
      rawVariants.push({ label: q.label, url: u, quality: q.qual.startsWith("auto") ? "auto" : q.qual, rank: q.rank });
    }

    const $ = cheerio.load(html);
    $("a.tag_item_download, a[href*='download=true']").each((_: any, el: any) => {
      const href = cleanStreamUrl($(el).attr("href") || "", baseUrl);
      const text = String($(el).text() || "").trim();
      if (!href || addedUrls.has(href)) return;
      const q = classifyQuality(text, href, unknownIdx);
      if (q.qual.startsWith("auto")) unknownIdx++;
      if (seenQualities.has(q.qual)) return;
      seenQualities.add(q.qual);
      addedUrls.add(href);
      rawVariants.push({ label: q.label, url: href, quality: q.qual.startsWith("auto") ? "auto" : q.qual, rank: q.rank });
    });

    rawVariants.sort((a, b) => b.rank - a.rank);

    const resolveHeaders: Record<string, string> = {
      ...defaultHeaders,
      Referer: videoPageUrl,
    };
    if (pageCookies) {
      resolveHeaders.Cookie = pageCookies;
    }

    await Promise.all(
      rawVariants.map(async (item) => {
        try {
          const direct = await resolveDirectUrl(item.url, axios, resolveHeaders, signal);
          if (direct && HTTP_ORIGIN_RE.test(direct) && direct !== item.url) {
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
      // KVS serves HLS playlists from the same flashvars for some videos
      // (video_url ending in .m3u8) - label them correctly so the player
      // picks its HLS path instead of treating them as progressive MP4.
      const isHls = /\.m3u8(\?|$)/i.test(v.url);
      streams.push({
        server: v.label,
        link: v.url,
        type: isHls ? "m3u8" : "mp4",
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
