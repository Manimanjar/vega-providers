import { Stream, ProviderContext } from "../types";

const DEFAULT_BASE_URL = "https://rule34video.com";
const RELAY_BASE = "https://vega-tv.vercel.app";
const HTTP_ORIGIN_RE = /^https?:\/\//i;
const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let memoryCache = { data: null as any, expiresAt: 0 };

function decodeBasicEntities(input: string): string {
  return String(input || "")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function cleanStreamUrl(raw: string, baseUrl: string): string {
  let u = decodeBasicEntities(raw)
    .trim()
    .replace(/\\\//g, "/")
    .replace(/^function\/\d+\//i, "");
  if (!u || u === "#" || /^javascript:/i.test(u) || /^data:/i.test(u)) return "";
  if (HTTP_ORIGIN_RE.test(u)) return u;
  if (u.startsWith("//")) return "https:" + u;
  if (u.startsWith("/")) return baseUrl.replace(/\/+$/, "") + u;
  return "";
}

function isAbortError(err: any, signal?: AbortSignal): boolean {
  if (signal && signal.aborted) return true;
  if (!err) return false;
  return err.name === "AbortError" || err.code === "ERR_CANCELED";
}

function isDdosChallengeHtml(html: string): boolean {
  if (!html) return false;
  const head = html.slice(0, 1200);
  if (/flashvars|video_url|item\s+thumb|data-video-card-id/i.test(html)) return false;
  return /ddos-guard|access denied\.|checking your browser/i.test(head);
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch (e) {
    return "";
  }
}

function buildRelayUrl(targetUrl: string, refererOrigin: string): string {
  if (!targetUrl || !HTTP_ORIGIN_RE.test(targetUrl)) return "";
  return (
    RELAY_BASE +
    "/api/proxy?referer=" +
    encodeURIComponent(refererOrigin + "/") +
    "&origin=" +
    encodeURIComponent(refererOrigin) +
    "&url=" +
    encodeURIComponent(targetUrl)
  );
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
      if (
        learned &&
        typeof learned === "string" &&
        /^https:\/\//i.test(learned.trim()) &&
        learned.indexOf("vega-tv.vercel.app") === -1
      ) {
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
    return { qual: "2160", rank: 2160, shortLabel: "4K 2160p" };
  }
  if (t.includes("1440") || t.includes("2k") || u.includes("1440p")) {
    return { qual: "1440", rank: 1440, shortLabel: "1440p" };
  }
  if (t.includes("1080") || u.includes("1080p")) {
    return { qual: "1080", rank: 1080, shortLabel: "1080p" };
  }
  if (t.includes("720") || u.includes("720p")) {
    return { qual: "720", rank: 720, shortLabel: "720p" };
  }
  if (t.includes("480") || u.includes("480p")) {
    return { qual: "480", rank: 480, shortLabel: "480p" };
  }
  if (t.includes("360") || u.includes("360p") || u.includes("_360")) {
    return { qual: "360", rank: 360, shortLabel: "360p" };
  }
  return {
    qual: fallbackIndex === 0 ? "auto" : "auto_" + fallbackIndex,
    rank: 100 - fallbackIndex,
    shortLabel: "HD",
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

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
  parentSignal?: AbortSignal
): Promise<Response> {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const onParentAbort = () => {
    if (controller) controller.abort();
  };
  if (parentSignal && typeof parentSignal.addEventListener === "function") {
    parentSignal.addEventListener("abort", onParentAbort, { once: true });
  }
  const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, {
      ...options,
      signal: controller ? controller.signal : undefined,
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (parentSignal && typeof parentSignal.removeEventListener === "function") {
      parentSignal.removeEventListener("abort", onParentAbort);
    }
  }
}

function extractAxiosFinalUrl(res: any, origUrl: string): string {
  const loc = res && res.headers && res.headers.location;
  if (loc) {
    const resolved = resolveLocation(String(loc), origUrl);
    if (resolved && resolved !== origUrl) return resolved;
  }
  const finalUrl =
    res &&
    res.request &&
    (res.request.responseURL || (res.request.res && res.request.res.responseUrl));
  if (finalUrl && typeof finalUrl === "string" && HTTP_ORIGIN_RE.test(finalUrl) && finalUrl !== origUrl) {
    return finalUrl;
  }
  return "";
}

/**
 * Resolve a rule34video /get_file/.../?v-acctoken=... URL to its underlying
 * direct CDN URL (e.g. boomio-cdn.com/remote_control.php?file=...).
 * Handles Node, React Native (where redirect:"manual" may auto-follow and
 * populate res.url instead of returning 302 + Location), and GET Range fallback.
 * Never strips query tokens (?v-acctoken / ?file) because the CDN rejects
 * stripped URLs with HTTP 403.
 */
async function resolveDirectUrl(
  url: string,
  axios: any,
  reqHeaders: Record<string, string>,
  signal?: AbortSignal
): Promise<{ url: string; resolved: boolean }> {
  if (signal && signal.aborted) return { url, resolved: false };

  // 1) Fast fetch HEAD with redirect: "manual"
  if (typeof fetch === "function") {
    try {
      const res = await fetchWithTimeout(
        url,
        { method: "HEAD", redirect: "manual", headers: reqHeaders },
        3500,
        signal
      );
      if (res) {
        if (res.status >= 300 && res.status < 400) {
          const loc = res.headers && res.headers.get ? res.headers.get("location") : null;
          if (loc) {
            const resolved = resolveLocation(loc, url);
            if (resolved && resolved !== url) return { url: resolved, resolved: true };
          }
        }
        // React Native / browser fetch may silently follow redirects into res.url
        if (res.url && HTTP_ORIGIN_RE.test(res.url) && res.url !== url && res.status >= 200 && res.status < 400) {
          return { url: res.url, resolved: true };
        }
      }
    } catch (e) {}
  }

  if (signal && signal.aborted) return { url, resolved: false };

  // 2) Axios HEAD fallback (also checks request.responseURL when XHR auto-follows)
  if (axios && typeof axios.head === "function") {
    try {
      const aRes = await axios.head(url, {
        headers: reqHeaders,
        maxRedirects: 0,
        validateStatus: (status: number) => status >= 200 && status < 400,
        timeout: 3500,
        signal,
      });
      const resolved = extractAxiosFinalUrl(aRes, url);
      if (resolved) return { url: resolved, resolved: true };
    } catch (e: any) {
      const resolved = extractAxiosFinalUrl(e && e.response, url);
      if (resolved) return { url: resolved, resolved: true };
    }
  }

  if (signal && signal.aborted) return { url, resolved: false };

  // 3) GET Range: bytes=0-0 fallback (some edge gateways reject HEAD)
  if (typeof fetch === "function") {
    try {
      const res = await fetchWithTimeout(
        url,
        {
          method: "GET",
          redirect: "manual",
          headers: { ...reqHeaders, Range: "bytes=0-0" },
        },
        3500,
        signal
      );
      if (res) {
        try {
          if (res.body && typeof res.body.cancel === "function") {
            res.body.cancel().catch(() => {});
          }
        } catch (e) {}
        if (res.status >= 300 && res.status < 400) {
          const loc = res.headers && res.headers.get ? res.headers.get("location") : null;
          if (loc) {
            const resolved = resolveLocation(loc, url);
            if (resolved && resolved !== url) return { url: resolved, resolved: true };
          }
        }
        if (res.url && HTTP_ORIGIN_RE.test(res.url) && res.url !== url && res.status >= 200 && res.status < 400) {
          return { url: res.url, resolved: true };
        }
      }
    } catch (e) {}
  }

  return { url, resolved: false };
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
  const baseHost = getHostname(baseUrl);
  const videoPageUrl = cleanStreamUrl(link, baseUrl);
  if (!videoPageUrl) return [];

  // Full navigation headers prevent DDoS-Guard 403 "Access denied." on direct fetches.
  // Note: the video page MUST be fetched from the caller's IP because v-acctoken is
  // IP-bound (a token fetched through a proxy gets HTTP 403 when resolved directly).
  const pageHeaders: Record<string, string> = {
    ...(commonHeaders || {}),
    "User-Agent": CHROME_UA,
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Upgrade-Insecure-Requests": "1",
    Referer: baseUrl + "/",
  };

  try {
    const res = await axios.get(videoPageUrl, {
      headers: pageHeaders,
      signal,
      timeout: 12000,
      maxRedirects: 5,
    });
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html || isDdosChallengeHtml(html)) return [];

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

    const addedUrls = new Set<string>();
    const seenQualities = new Set<string>();
    const rawVariants: {
      shortLabel: string;
      url: string;
      resolved: boolean;
      quality: string;
      rank: number;
    }[] = [];

    const flashVarUrlMap: { key: string; url: string }[] = [];
    for (const m of html.matchAll(/\b(video_(?:alt_)?url\d*)\s*:\s*['"]([^'"]+)['"]/g)) {
      const cleaned = cleanStreamUrl(m[2], baseUrl);
      if (cleaned) flashVarUrlMap.push({ key: m[1], url: cleaned });
    }
    const flashVarLabelMap: Record<string, string> = {};
    for (const m of html.matchAll(/\b(video_(?:alt_)?url\d*)_text\s*:\s*['"]([^'"]+)['"]/g)) {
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
      rawVariants.push({
        shortLabel: q.shortLabel,
        url: u,
        resolved: false,
        quality: q.qual.startsWith("auto") ? "auto" : q.qual,
        rank: q.rank,
      });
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
      rawVariants.push({
        shortLabel: q.shortLabel,
        url: href,
        resolved: false,
        quality: q.qual.startsWith("auto") ? "auto" : q.qual,
        rank: q.rank,
      });
    });

    if (rawVariants.length === 0) return [];
    rawVariants.sort((a, b) => b.rank - a.rank);

    const resolveHeaders: Record<string, string> = {
      "User-Agent": CHROME_UA,
      Referer: videoPageUrl,
    };
    if (pageCookies) {
      resolveHeaders.Cookie = pageCookies;
    }

    await Promise.all(
      rawVariants.map(async (item) => {
        try {
          const out = await resolveDirectUrl(item.url, axios, resolveHeaders, signal);
          if (out && out.url && HTTP_ORIGIN_RE.test(out.url)) {
            item.url = out.url;
            item.resolved = out.resolved;
          }
        } catch (e) {}
      })
    );

    if (signal && signal.aborted) return [];

    // Resolved CDN URLs (boomio-cdn.com) get clean headers without foreign
    // rule34video DDoS-Guard cookies. Unresolved get_file URLs keep session cookies.
    const cdnHeaders: Record<string, string> = {
      Referer: baseUrl + "/",
      "User-Agent": CHROME_UA,
    };
    const originHeaders: Record<string, string> = {
      Referer: baseUrl + "/",
      Origin: baseUrl,
      "User-Agent": CHROME_UA,
    };
    if (pageCookies) {
      originHeaders.Cookie = pageCookies;
    }

    const streams: Stream[] = [];
    const emittedUrls = new Set<string>();

    for (const v of rawVariants) {
      if (!v.url || emittedUrls.has(v.url)) continue;
      emittedUrls.add(v.url);

      const isHls = /\.m3u8(\?|$)/i.test(v.url);
      const streamType: "m3u8" | "mp4" = isHls ? "m3u8" : "mp4";
      const fmtLabel = isHls ? "HLS" : "MP4";
      const targetHost = getHostname(v.url);
      const isOffsiteCdn = v.resolved && !!targetHost && targetHost !== baseHost;

      streams.push({
        server: isOffsiteCdn
          ? `Direct ${v.shortLabel} ${fmtLabel}`
          : `${v.shortLabel} ${fmtLabel} (Origin)`,
        link: v.url,
        type: streamType,
        quality: v.quality,
        headers: isOffsiteCdn ? cdnHeaders : originHeaders,
      });

      // Only relay offsite CDN URLs (e.g. boomio-cdn.com). Relaying raw
      // rule34video.com/get_file/... URLs returns HTTP 403 because v-acctoken is
      // IP-bound, whereas boomio-cdn accepts the Vega edge proxy with HTTP 206,
      // adding Accept-Ranges: bytes + CORS and bypassing congested CDN routes.
      if (isOffsiteCdn) {
        const relayed = buildRelayUrl(v.url, baseUrl);
        if (relayed && !emittedUrls.has(relayed)) {
          emittedUrls.add(relayed);
          streams.push({
            server: `Relay ${v.shortLabel} ${fmtLabel} (Alt Route)`,
            link: relayed,
            type: streamType,
            quality: v.quality,
          });
        }
      }
    }

    return streams;
  } catch (err: any) {
    if (isAbortError(err, signal)) return [];
    console.error("Rule34Video stream extraction error:", err?.message || err);
    return [];
  }
};
