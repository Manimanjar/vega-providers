import { Stream, ProviderContext } from "../types";
import {
  DESKTOP_CHROME_UA,
  buildDesktopHeaders,
  buildMediaHeaders,
  raceWithTimeout,
  isAbortError,
  normalizeValidOrigin,
  normalizeSafeHttpUrl,
  extractFinalUrl,
  decodeHtmlEntities,
  extractSetCookies,
  mergeCookieHeader,
} from "../http";

const DEFAULT_BASE_URL = "https://rule34video.com";
const RELAY_BASE = "https://vega-tv.vercel.app";
const HTTP_ORIGIN_RE = /^https?:\/\//i;
const R34_HOST_RE = /(?:^|\.)rule34video\./i;

let memoryCache = { data: null as any, expiresAt: 0 };

function cleanStreamUrl(raw: string, baseUrl: string): string {
  const u = decodeHtmlEntities(raw)
    .trim()
    .replace(/\\\//g, "/")
    .replace(/^function\/\d+\//i, "");
  if (!u || u === "#") return "";
  return normalizeSafeHttpUrl(u, baseUrl);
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

function getOrigin(url: string, fallback: string): string {
  try {
    return new URL(url).origin.replace(/\/+$/, "");
  } catch (e) {
    return fallback;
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

function matchQualityToken(text: string): { qual: string; rank: number; shortLabel: string } | null {
  if (!text) return null;
  if (/(?:^|[^0-9a-z])(?:2160p?|4k)(?:[^0-9a-z]|$)/i.test(text) || /_2160\./i.test(text) || /_4k\b/i.test(text)) {
    return { qual: "2160", rank: 2160, shortLabel: "4K 2160p" };
  }
  if (/(?:^|[^0-9a-z])(?:1440p?|2k)(?:[^0-9a-z]|$)/i.test(text) || /_1440\./i.test(text)) {
    return { qual: "1440", rank: 1440, shortLabel: "1440p" };
  }
  if (/(?:^|[^0-9a-z])1080p?(?:[^0-9a-z]|$)/i.test(text) || /_1080\./i.test(text)) {
    return { qual: "1080", rank: 1080, shortLabel: "1080p" };
  }
  if (/(?:^|[^0-9a-z])720p?(?:[^0-9a-z]|$)/i.test(text) || /_720\./i.test(text)) {
    return { qual: "720", rank: 720, shortLabel: "720p" };
  }
  if (/(?:^|[^0-9a-z])480p?(?:[^0-9a-z]|$)/i.test(text) || /_480\./i.test(text)) {
    return { qual: "480", rank: 480, shortLabel: "480p" };
  }
  if (/(?:^|[^0-9a-z])360p?(?:[^0-9a-z]|$)/i.test(text) || /_360\./i.test(text)) {
    return { qual: "360", rank: 360, shortLabel: "360p" };
  }
  return null;
}

function classifyQuality(lbl: string, urlStr: string, fallbackIndex: number) {
  const fromLabel = matchQualityToken(String(lbl || "").toLowerCase());
  if (fromLabel) return fromLabel;

  let pathname = "";
  try {
    pathname = new URL(urlStr).pathname.toLowerCase();
  } catch (e) {
    pathname = String(urlStr || "").split("?")[0].split("#")[0].toLowerCase();
  }
  // Strip numeric video IDs so IDs like /1080123/ never false-match quality.
  const sanitizedPath = pathname.replace(/\/\d{5,}(?=\/|$)/g, "/");
  const fromPath = matchQualityToken(sanitizedPath);
  if (fromPath) return fromPath;

  return {
    qual: fallbackIndex === 0 ? "auto" : "auto_" + fallbackIndex,
    rank: 100 - fallbackIndex,
    shortLabel: fallbackIndex === 0 ? "HD" : "HD " + (fallbackIndex + 1),
  };
}

function resolveLocation(loc: string, baseUrl: string): string {
  return normalizeSafeHttpUrl(loc, baseUrl);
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
    return await raceWithTimeout(
      fetch(url, {
        ...options,
        signal: controller ? controller.signal : undefined,
      }),
      timeoutMs,
      parentSignal
    );
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (parentSignal && typeof parentSignal.removeEventListener === "function") {
      parentSignal.removeEventListener("abort", onParentAbort);
    }
  }
}

function extractLocationHeader(headers: any): string {
  if (!headers || typeof headers !== "object") return "";
  let raw: any = headers.location ?? headers.Location;
  if (raw === undefined) {
    for (const k of Object.keys(headers)) {
      if (k.toLowerCase() === "location") {
        raw = headers[k];
        break;
      }
    }
  }
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === "string" && item.trim()) return item.trim();
    }
    return "";
  }
  return typeof raw === "string" ? raw.trim() : "";
}

function extractAxiosFinalUrl(res: any, origUrl: string): string {
  const loc = extractLocationHeader(res && res.headers);
  if (loc) {
    const resolved = resolveLocation(loc, origUrl);
    if (resolved && resolved !== origUrl) return resolved;
  }
  const finalUrl = extractFinalUrl(res, "");
  if (finalUrl && finalUrl !== origUrl) {
    const safe = normalizeSafeHttpUrl(finalUrl, origUrl);
    if (safe && safe !== origUrl) return safe;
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
async function resolveDirectUrlInner(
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
          const safe = normalizeSafeHttpUrl(res.url, url);
          if (safe && safe !== url) return { url: safe, resolved: true };
        }
      }
    } catch (e) {}
  }

  if (signal && signal.aborted) return { url, resolved: false };

  // 2) Axios HEAD fallback (also checks request.responseURL when XHR auto-follows)
  if (axios && typeof axios.head === "function") {
    try {
      const aRes = await raceWithTimeout(
        axios.head(url, {
          headers: reqHeaders,
          maxRedirects: 0,
          validateStatus: (status: number) => status >= 200 && status < 400,
          timeout: 3500,
          signal,
        }),
        3500,
        signal
      );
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
        const contentLengthRaw = res.headers && res.headers.get ? res.headers.get("content-length") : null;
        const contentLength = contentLengthRaw ? parseInt(contentLengthRaw, 10) : 0;
        if (res.status >= 300 && res.status < 400) {
          try {
            if (res.body && typeof res.body.cancel === "function") {
              res.body.cancel().catch(() => {});
            }
          } catch (e) {}
          const loc = res.headers && res.headers.get ? res.headers.get("location") : null;
          if (loc) {
            const resolved = resolveLocation(loc, url);
            if (resolved && resolved !== url) return { url: resolved, resolved: true };
          }
        } else {
          // Never download a full 200 OK media body (especially if content-length is large).
          try {
            if ((contentLength > 1024 || res.status === 200 || res.status === 206) && res.body && typeof res.body.cancel === "function") {
              res.body.cancel().catch(() => {});
            }
          } catch (e) {}
        }
        if (res.url && HTTP_ORIGIN_RE.test(res.url) && res.url !== url && res.status >= 200 && res.status < 400) {
          const safe = normalizeSafeHttpUrl(res.url, url);
          if (safe && safe !== url) return { url: safe, resolved: true };
        }
      }
    } catch (e) {}
  }

  return { url, resolved: false };
}

async function resolveDirectUrl(
  url: string,
  axios: any,
  reqHeaders: Record<string, string>,
  signal?: AbortSignal
): Promise<{ url: string; resolved: boolean }> {
  if (signal && signal.aborted) return { url, resolved: false };
  try {
    return await raceWithTimeout(resolveDirectUrlInner(url, axios, reqHeaders, signal), 3500, signal);
  } catch (e) {
    return { url, resolved: false };
  }
}

export const getStream = async function (params: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const { link, signal, providerContext, isDownload } = params || ({} as any);
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) return [];
  if (signal && signal.aborted) return [];

  const baseUrl = await getBase(kvStore);
  const videoPageUrl = cleanStreamUrl(link, baseUrl);
  if (!videoPageUrl) return [];

  const pageOrigin = getOrigin(videoPageUrl, baseUrl);
  const pageHost = getHostname(videoPageUrl) || getHostname(baseUrl);

  // Full navigation headers prevent DDoS-Guard 403 "Access denied." on direct fetches.
  // Note: the video page MUST be fetched from the caller's IP because v-acctoken is
  // IP-bound (a token fetched through a proxy gets HTTP 403 when resolved directly).
  const pageHeaders = buildDesktopHeaders(commonHeaders, {
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Upgrade-Insecure-Requests": "1",
    Referer: pageOrigin + "/",
  });

  try {
    const res = await raceWithTimeout(
      axios.get(videoPageUrl, {
        headers: pageHeaders,
        signal,
        timeout: 12000,
        maxRedirects: 5,
      }),
      10000,
      signal
    );
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html || isDdosChallengeHtml(html)) return [];

    await updateLearnedDomain(res, pageOrigin, kvStore);

    let jarCookies: Record<string, string> | null = null;
    if (providerContext && typeof providerContext.getCookies === "function") {
      try {
        jarCookies = await providerContext.getCookies(videoPageUrl);
      } catch (e) {
        jarCookies = null;
      }
    }
    const resSetCookies = extractSetCookies(res && res.headers);
    const pageCookies = mergeCookieHeader(jarCookies, resSetCookies);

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
    for (const m of html.matchAll(/["']?\b(video_(?:alt_)?url\d*)\b["']?\s*:\s*['"]([^'"]+)['"]/g)) {
      const cleaned = cleanStreamUrl(m[2], pageOrigin);
      if (cleaned) flashVarUrlMap.push({ key: m[1], url: cleaned });
    }
    const flashVarLabelMap: Record<string, string> = {};
    for (const m of html.matchAll(/["']?\b(video_(?:alt_)?url\d*)_text\b["']?\s*:\s*['"]([^'"]+)['"]/g)) {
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
      const href = cleanStreamUrl($(el).attr("href") || "", pageOrigin);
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

    // Do not set Cookie manually here — let Vega's Cookie Jar manage same-origin
    // cookies automatically in case redirect:"manual" auto-follows cross-origin.
    // Use buildDesktopHeaders so Vega's sandboxFetch doesn't merge contradictory Android CH.
    const resolveHeaders: Record<string, string> = buildDesktopHeaders(commonHeaders, {
      Referer: videoPageUrl,
    });

    // Resolve in batches of 2 to stay comfortably inside Vega's 4-thread HTTP pool.
    for (let i = 0; i < rawVariants.length; i += 2) {
      if (signal && signal.aborted) return [];
      const batch = rawVariants.slice(i, i + 2);
      await Promise.all(
        batch.map(async (item) => {
          const itemHost = getHostname(item.url);
          const alreadyOffsite =
            !!itemHost &&
            !!pageHost &&
            itemHost !== pageHost &&
            !itemHost.endsWith("." + pageHost);
          if (alreadyOffsite && !/\/get_file\//i.test(item.url)) {
            item.resolved = true;
            return;
          }
          try {
            const out = await resolveDirectUrl(item.url, axios, resolveHeaders, signal);
            if (out && out.url && HTTP_ORIGIN_RE.test(out.url)) {
              item.url = out.url;
              item.resolved = out.resolved;
            }
          } catch (e) {}
        })
      );
    }

    if (signal && signal.aborted) return [];

    // Live-verified (2026-12-31): boomio-cdn direct with NO Referer, NO Origin,
    // NO Cookie achieves 4.3x lower TTFB and 3x higher throughput than with Referer.
    const cdnHeaders = buildMediaHeaders();
    const originHeaders = buildMediaHeaders({
      referer: pageOrigin + "/",
      origin: pageOrigin,
    });
    if (pageCookies) {
      originHeaders.Cookie = pageCookies;
    }

    const directStreams: Stream[] = [];
    const relayStreams: Stream[] = [];
    const emittedUrls = new Set<string>();

    for (const v of rawVariants) {
      if (!v.url || emittedUrls.has(v.url)) continue;
      emittedUrls.add(v.url);

      const isHls = /\.m3u8(?:\?|#|$)/i.test(v.url);
      const streamType: "m3u8" | "mp4" = isHls ? "m3u8" : "mp4";
      const fmtLabel = isHls ? "HLS" : "MP4";
      const targetHost = getHostname(v.url);
      const isOffsiteCdn =
        !!targetHost &&
        !!pageHost &&
        targetHost !== pageHost &&
        !targetHost.endsWith("." + pageHost);

      directStreams.push({
        server: isOffsiteCdn
          ? `Direct ${v.shortLabel} ${fmtLabel}`
          : `${v.shortLabel} ${fmtLabel} (Origin)`,
        link: v.url,
        type: streamType,
        quality: v.quality,
        headers: isOffsiteCdn ? cdnHeaders : originHeaders,
      });

      // Only relay resolved offsite CDN URLs (never /get_file/ — relay returns 403),
      // and never emit Relay when isDownload is true.
      if (!isDownload && isOffsiteCdn && v.resolved && !/\/get_file\//i.test(v.url)) {
        const relayed = buildRelayUrl(v.url, pageOrigin);
        if (relayed && !emittedUrls.has(relayed)) {
          emittedUrls.add(relayed);
          relayStreams.push({
            server: `Relay ${v.shortLabel} ${fmtLabel} (Alt Route)`,
            link: relayed,
            type: streamType,
            quality: v.quality,
          });
        }
      }
    }

    if (isDownload) {
      directStreams.sort((a, b) => {
        const aIsMp4 = a.type === "mp4" ? 0 : 1;
        const bIsMp4 = b.type === "mp4" ? 0 : 1;
        return aIsMp4 - bIsMp4;
      });
      return directStreams;
    }

    return directStreams.concat(relayStreams);
  } catch (err: any) {
    if (isAbortError(err, signal)) return [];
    console.error("Rule34Video stream extraction error:", err?.message || err);
    return [];
  }
};
