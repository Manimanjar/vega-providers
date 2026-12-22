// @vega-provider rule34video
// @vega-version 2.4.11
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// providers/rule34video/stream.ts
var stream_exports = {};
__export(stream_exports, {
  getStream: () => getStream
});
module.exports = __toCommonJS(stream_exports);
var DEFAULT_BASE_URL = "https://rule34video.com";
var RELAY_BASE = "https://vega-tv.vercel.app";
var HTTP_ORIGIN_RE = /^https?:\/\//i;
var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var memoryCache = { data: null, expiresAt: 0 };
function decodeBasicEntities(input) {
  return String(input || "").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#0*39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">");
}
function cleanStreamUrl(raw, baseUrl) {
  let u = decodeBasicEntities(raw).trim().replace(/\\\//g, "/").replace(/^function\/\d+\//i, "");
  if (!u || u === "#" || /^javascript:/i.test(u) || /^data:/i.test(u)) return "";
  if (HTTP_ORIGIN_RE.test(u)) return u;
  if (u.startsWith("//")) return "https:" + u;
  if (u.startsWith("/")) return baseUrl.replace(/\/+$/, "") + u;
  return "";
}
function isAbortError(err, signal) {
  if (signal && signal.aborted) return true;
  if (!err) return false;
  return err.name === "AbortError" || err.code === "ERR_CANCELED";
}
function isDdosChallengeHtml(html) {
  if (!html) return false;
  const head = html.slice(0, 1200);
  if (/flashvars|video_url|item\s+thumb|data-video-card-id/i.test(html)) return false;
  return /ddos-guard|access denied\.|checking your browser/i.test(head);
}
function getHostname(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch (e) {
    return "";
  }
}
function buildRelayUrl(targetUrl, refererOrigin) {
  if (!targetUrl || !HTTP_ORIGIN_RE.test(targetUrl)) return "";
  return RELAY_BASE + "/api/proxy?referer=" + encodeURIComponent(refererOrigin + "/") + "&origin=" + encodeURIComponent(refererOrigin) + "&url=" + encodeURIComponent(targetUrl);
}
async function getBase(kvStore) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string") {
        const cleanCustom = custom.trim().replace(/\/+$/, "");
        if (cleanCustom && HTTP_ORIGIN_RE.test(cleanCustom) && cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {
    }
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
    } catch (e) {
    }
    try {
      const learned = await kvStore.get("rule34video_learnedDomain");
      if (learned && typeof learned === "string" && /^https:\/\//i.test(learned.trim()) && learned.indexOf("vega-tv.vercel.app") === -1) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {
    }
  }
  return DEFAULT_BASE_URL;
}
function classifyQuality(lbl, urlStr, fallbackIndex) {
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
    shortLabel: "HD"
  };
}
function resolveLocation(loc, baseUrl) {
  try {
    const abs = new URL(loc, baseUrl).toString();
    return HTTP_ORIGIN_RE.test(abs) ? abs : "";
  } catch (e) {
    return HTTP_ORIGIN_RE.test(loc) ? loc : "";
  }
}
async function fetchWithTimeout(url, options, timeoutMs, parentSignal) {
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
      signal: controller ? controller.signal : void 0
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (parentSignal && typeof parentSignal.removeEventListener === "function") {
      parentSignal.removeEventListener("abort", onParentAbort);
    }
  }
}
function extractAxiosFinalUrl(res, origUrl) {
  const loc = res && res.headers && res.headers.location;
  if (loc) {
    const resolved = resolveLocation(String(loc), origUrl);
    if (resolved && resolved !== origUrl) return resolved;
  }
  const finalUrl = res && res.request && (res.request.responseURL || res.request.res && res.request.res.responseUrl);
  if (finalUrl && typeof finalUrl === "string" && HTTP_ORIGIN_RE.test(finalUrl) && finalUrl !== origUrl) {
    return finalUrl;
  }
  return "";
}
async function resolveDirectUrl(url, axios, reqHeaders, signal) {
  if (signal && signal.aborted) return { url, resolved: false };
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
        if (res.url && HTTP_ORIGIN_RE.test(res.url) && res.url !== url && res.status >= 200 && res.status < 400) {
          return { url: res.url, resolved: true };
        }
      }
    } catch (e) {
    }
  }
  if (signal && signal.aborted) return { url, resolved: false };
  if (axios && typeof axios.head === "function") {
    try {
      const aRes = await axios.head(url, {
        headers: reqHeaders,
        maxRedirects: 0,
        validateStatus: (status) => status >= 200 && status < 400,
        timeout: 3500,
        signal
      });
      const resolved = extractAxiosFinalUrl(aRes, url);
      if (resolved) return { url: resolved, resolved: true };
    } catch (e) {
      const resolved = extractAxiosFinalUrl(e && e.response, url);
      if (resolved) return { url: resolved, resolved: true };
    }
  }
  if (signal && signal.aborted) return { url, resolved: false };
  if (typeof fetch === "function") {
    try {
      const res = await fetchWithTimeout(
        url,
        {
          method: "GET",
          redirect: "manual",
          headers: { ...reqHeaders, Range: "bytes=0-0" }
        },
        3500,
        signal
      );
      if (res) {
        try {
          if (res.body && typeof res.body.cancel === "function") {
            res.body.cancel().catch(() => {
            });
          }
        } catch (e) {
        }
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
    } catch (e) {
    }
  }
  return { url, resolved: false };
}
var getStream = async function(params) {
  const { link, signal, providerContext } = params || {};
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || {};
  if (!axios || !cheerio || !link) return [];
  if (signal && signal.aborted) return [];
  const baseUrl = await getBase(kvStore);
  const baseHost = getHostname(baseUrl);
  const videoPageUrl = cleanStreamUrl(link, baseUrl);
  if (!videoPageUrl) return [];
  const pageHeaders = {
    ...commonHeaders || {},
    "User-Agent": CHROME_UA,
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Upgrade-Insecure-Requests": "1",
    Referer: baseUrl + "/"
  };
  try {
    const res = await axios.get(videoPageUrl, {
      headers: pageHeaders,
      signal,
      timeout: 12e3,
      maxRedirects: 5
    });
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html || isDdosChallengeHtml(html)) return [];
    const rawCookies = res.headers && res.headers["set-cookie"];
    const cookieArr = Array.isArray(rawCookies) ? rawCookies : typeof rawCookies === "string" ? [rawCookies] : [];
    const pageCookies = cookieArr.map((c) => String(c || "").split(";")[0].trim()).filter(Boolean).join("; ");
    const addedUrls = /* @__PURE__ */ new Set();
    const seenQualities = /* @__PURE__ */ new Set();
    const rawVariants = [];
    const flashVarUrlMap = [];
    for (const m of html.matchAll(/\b(video_(?:alt_)?url\d*)\s*:\s*['"]([^'"]+)['"]/g)) {
      const cleaned = cleanStreamUrl(m[2], baseUrl);
      if (cleaned) flashVarUrlMap.push({ key: m[1], url: cleaned });
    }
    const flashVarLabelMap = {};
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
        rank: q.rank
      });
    }
    const $ = cheerio.load(html);
    $("a.tag_item_download, a[href*='download=true']").each((_, el) => {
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
        rank: q.rank
      });
    });
    if (rawVariants.length === 0) return [];
    rawVariants.sort((a, b) => b.rank - a.rank);
    const resolveHeaders = {
      "User-Agent": CHROME_UA,
      Referer: videoPageUrl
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
        } catch (e) {
        }
      })
    );
    if (signal && signal.aborted) return [];
    const cdnHeaders = {
      Referer: baseUrl + "/",
      "User-Agent": CHROME_UA
    };
    const originHeaders = {
      Referer: baseUrl + "/",
      Origin: baseUrl,
      "User-Agent": CHROME_UA
    };
    if (pageCookies) {
      originHeaders.Cookie = pageCookies;
    }
    const streams = [];
    const emittedUrls = /* @__PURE__ */ new Set();
    for (const v of rawVariants) {
      if (!v.url || emittedUrls.has(v.url)) continue;
      emittedUrls.add(v.url);
      const isHls = /\.m3u8(\?|$)/i.test(v.url);
      const streamType = isHls ? "m3u8" : "mp4";
      const fmtLabel = isHls ? "HLS" : "MP4";
      const targetHost = getHostname(v.url);
      const isOffsiteCdn = v.resolved && !!targetHost && targetHost !== baseHost;
      streams.push({
        server: isOffsiteCdn ? `Direct ${v.shortLabel} ${fmtLabel}` : `${v.shortLabel} ${fmtLabel} (Origin)`,
        link: v.url,
        type: streamType,
        quality: v.quality,
        headers: isOffsiteCdn ? cdnHeaders : originHeaders
      });
      if (isOffsiteCdn) {
        const relayed = buildRelayUrl(v.url, baseUrl);
        if (relayed && !emittedUrls.has(relayed)) {
          emittedUrls.add(relayed);
          streams.push({
            server: `Relay ${v.shortLabel} ${fmtLabel} (Alt Route)`,
            link: relayed,
            type: streamType,
            quality: v.quality
          });
        }
      }
    }
    return streams;
  } catch (err) {
    if (isAbortError(err, signal)) return [];
    console.error("Rule34Video stream extraction error:", err?.message || err);
    return [];
  }
};
