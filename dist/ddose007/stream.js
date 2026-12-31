// @vega-provider ddose007
// @vega-version 1.0.9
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

// providers/ddose007/stream.ts
var stream_exports = {};
__export(stream_exports, {
  getStream: () => getStream
});
module.exports = __toCommonJS(stream_exports);

// providers/http.ts
var DESKTOP_CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var DESKTOP_SEC_CH_UA = '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"';
var CLIENT_HINT_KEYS = /* @__PURE__ */ new Set([
  "user-agent",
  "sec-ch-ua",
  "sec-ch-ua-mobile",
  "sec-ch-ua-platform",
  "sec-ch-ua-full-version-list"
]);
function stripKeysCaseInsensitive(source, blocked) {
  const out = {};
  if (!source || typeof source !== "object") return out;
  for (const [key, value] of Object.entries(source)) {
    if (value == null) continue;
    if (blocked.has(key.toLowerCase())) continue;
    out[key] = String(value);
  }
  return out;
}
function buildDesktopHeaders(commonHeaders, extra) {
  const base = stripKeysCaseInsensitive(commonHeaders, CLIENT_HINT_KEYS);
  const out = {
    ...base,
    "sec-ch-ua": DESKTOP_SEC_CH_UA,
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
    "User-Agent": DESKTOP_CHROME_UA
  };
  if (extra && typeof extra === "object") {
    for (const [key, value] of Object.entries(extra)) {
      if (value == null) continue;
      if (CLIENT_HINT_KEYS.has(key.toLowerCase())) {
        for (const existing of Object.keys(out)) {
          if (existing.toLowerCase() === key.toLowerCase()) delete out[existing];
        }
      }
      out[key] = String(value);
    }
  }
  return out;
}
function buildMediaHeaders(opts) {
  const out = {
    "User-Agent": opts && opts.userAgent || DESKTOP_CHROME_UA
  };
  if (opts && opts.referer) out.Referer = opts.referer;
  if (opts && opts.origin) out.Origin = opts.origin;
  return out;
}
function raceWithTimeout(promise, timeoutMs, signal) {
  if (signal && signal.aborted) {
    const err = new Error("Aborted");
    err.name = "AbortError";
    err.code = "ERR_CANCELED";
    return Promise.reject(err);
  }
  if (!timeoutMs || timeoutMs <= 0) {
    return promise;
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const onAbort = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const err = new Error("Aborted");
      err.name = "AbortError";
      err.code = "ERR_CANCELED";
      reject(err);
    };
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (signal && typeof signal.removeEventListener === "function") {
        signal.removeEventListener("abort", onAbort);
      }
      const err = new Error(`Request timed out after ${timeoutMs}ms`);
      err.name = "TimeoutError";
      err.code = "ETIMEDOUT";
      reject(err);
    }, timeoutMs);
    if (signal && typeof signal.addEventListener === "function") {
      signal.addEventListener("abort", onAbort, { once: true });
    }
    Promise.resolve(promise).then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (signal && typeof signal.removeEventListener === "function") {
          signal.removeEventListener("abort", onAbort);
        }
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (signal && typeof signal.removeEventListener === "function") {
          signal.removeEventListener("abort", onAbort);
        }
        reject(err);
      }
    );
  });
}
function isPrivateIpv4Parts(parts) {
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}
function isPrivateOrLocalHostname(rawHost) {
  let host = String(rawHost || "").trim().toLowerCase();
  if (!host) return true;
  if (host.startsWith("[") && host.endsWith("]")) {
    host = host.slice(1, -1);
  }
  const zoneIdx = host.indexOf("%");
  if (zoneIdx >= 0) host = host.slice(0, zoneIdx);
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".lan") || host.endsWith(".home") || host.endsWith(".internal") || host.endsWith(".intranet") || host.endsWith(".arpa")) {
    return true;
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const parts = host.split(".").map((p) => Number(p));
    if (parts.every((p) => Number.isInteger(p) && p >= 0 && p <= 255)) {
      return isPrivateIpv4Parts(parts);
    }
    return true;
  }
  if (host.includes(":")) {
    return host === "::" || host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe8") || host.startsWith("fe9") || host.startsWith("fea") || host.startsWith("feb") || host.startsWith("::ffff:127.") || host.startsWith("::ffff:10.") || host.startsWith("::ffff:192.168.") || host.startsWith("::ffff:169.254.");
  }
  if (!host.includes(".")) return true;
  return false;
}
function normalizeValidOrigin(rawUrl, opts) {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "";
  }
  const requireHttps = opts && opts.requireHttps !== void 0 ? opts.requireHttps : true;
  if (requireHttps ? parsed.protocol !== "https:" : parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "";
  }
  if (parsed.username || parsed.password) return "";
  if (isPrivateOrLocalHostname(parsed.hostname)) return "";
  if (opts && opts.allowedHostRe && !opts.allowedHostRe.test(parsed.hostname.toLowerCase())) {
    return "";
  }
  return parsed.origin.replace(/\/+$/, "");
}
function normalizeSafeHttpUrl(rawUrl, baseUrl) {
  if (typeof rawUrl !== "string") return "";
  let trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("//")) {
    trimmed = "https:" + trimmed;
  } else if (/^(?:javascript|data|mailto|tel|vbscript|blob|file|intent):/i.test(trimmed)) {
    return "";
  }
  let parsed;
  try {
    parsed = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed);
  } catch {
    return "";
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
  if (parsed.username || parsed.password) return "";
  if (isPrivateOrLocalHostname(parsed.hostname)) return "";
  return parsed.href;
}
function extractFinalUrl(res, fallback = "") {
  const candidates = [
    res && res.url,
    res && res.request && res.request.responseURL,
    res && res.request && res.request.res && res.request.res.responseUrl
  ];
  for (const c of candidates) {
    if (typeof c === "string" && /^https?:\/\//i.test(c)) {
      return c;
    }
  }
  return fallback;
}
var NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "-",
  mdash: "-",
  hellip: "...",
  lsquo: "'",
  rsquo: "'",
  ldquo: '"',
  rdquo: '"'
};
function decodeHtmlEntities(input) {
  if (input == null) return "";
  const str = String(input);
  if (str.indexOf("&") === -1) return str;
  return str.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (full, ent) => {
    if (ent[0] === "#") {
      const code = ent[1] === "x" || ent[1] === "X" ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code <= 1114111) {
        try {
          return String.fromCodePoint(code);
        } catch {
          return full;
        }
      }
      return full;
    }
    const mapped = NAMED_ENTITIES[ent.toLowerCase()];
    return mapped !== void 0 ? mapped : full;
  });
}

// providers/ddose007/domain.ts
var URLS_ENDPOINT = "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://ddose007.co";
var BASE_CACHE_KEY = "ddose007_baseUrlCacheV4";
var LEARNED_KEY = "ddose007_learnedDomainV2";
var CACHE_TTL_MS = 18e5;
var FALLBACK_TTL_MS = 3e5;
var LEARNED_TTL_MS = 864e5;
var CANDIDATE_MIRRORS = [
  "https://ddose007.co",
  "https://ddose007.cc"
];
var ALLOWED_DDOSE_HOST_RE = /(?:^|\.)ddose007\.(?:co|cc)$/i;
var memoryCache = { url: "", expiresAt: 0 };
function validateDdoseOrigin(rawUrl) {
  const origin = normalizeValidOrigin(rawUrl, {
    allowedHostRe: ALLOWED_DDOSE_HOST_RE,
    requireHttps: true
  });
  if (!origin || origin.toLowerCase().includes("instavipclub")) return "";
  return origin;
}
async function saveCache(kvStore, origin, now, ttl = CACHE_TTL_MS) {
  if (!kvStore || typeof kvStore.set !== "function") return;
  try {
    await kvStore.set(
      BASE_CACHE_KEY,
      JSON.stringify({ url: origin, expiresAt: now + ttl })
    );
  } catch {
  }
  try {
    await kvStore.set(
      LEARNED_KEY,
      JSON.stringify({ url: origin, expiresAt: now + LEARNED_TTL_MS })
    );
  } catch {
  }
}
async function isHealthyMirror(axios, mirror) {
  const validMirror = validateDdoseOrigin(mirror);
  if (!axios || !validMirror) return false;
  try {
    const res = await raceWithTimeout(
      axios.get(validMirror, {
        headers: buildDesktopHeaders(null),
        maxRedirects: 3
      }),
      4e3
    );
    if (res && res.status >= 200 && res.status < 400) {
      const dataStr = typeof res.data === "string" ? res.data : "";
      const finalOrigin = validateDdoseOrigin(extractFinalUrl(res, validMirror));
      const hasMarker = dataStr.includes("video-block") || /ddose007/i.test(dataStr);
      if (finalOrigin && hasMarker && !dataStr.includes("Just a moment...") && !dataStr.includes("cf-mitigated") && !res.headers?.["cf-mitigated"]) {
        return true;
      }
    }
  } catch {
  }
  return false;
}
async function probeMirrors(axios, mirrors) {
  if (!axios || !mirrors || mirrors.length === 0) return null;
  for (const mirror of mirrors) {
    const valid = validateDdoseOrigin(mirror);
    if (!valid) continue;
    const ok = await isHealthyMirror(axios, valid);
    if (ok) return valid;
  }
  return null;
}
async function getBaseUrl(kvStore, axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const validOverride = validateDdoseOrigin(custom);
        if (validOverride) return validOverride;
      }
    } catch {
    }
  }
  const now = Date.now();
  if (memoryCache.url && now < memoryCache.expiresAt) {
    return memoryCache.url;
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validCached = validateDdoseOrigin(cached.url);
          if (validCached) {
            memoryCache.url = validCached;
            memoryCache.expiresAt = cached.expiresAt;
            return validCached;
          }
        }
      }
    } catch {
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learnedRaw = await kvStore.get(LEARNED_KEY);
      if (learnedRaw) {
        const learned = typeof learnedRaw === "string" && learnedRaw.trim().startsWith("{") ? JSON.parse(learnedRaw) : learnedRaw;
        if (learned && typeof learned === "object" && learned.url && learned.expiresAt > now) {
          const validLearned = validateDdoseOrigin(learned.url);
          if (validLearned) {
            memoryCache.url = validLearned;
            memoryCache.expiresAt = now + FALLBACK_TTL_MS;
            return validLearned;
          }
        }
      }
    } catch {
    }
  }
  if (axios) {
    try {
      const res = await raceWithTimeout(axios.get(URLS_ENDPOINT), 3e3);
      const entry = res && res.data && res.data.ddose007;
      if (entry) {
        const candidates = [];
        const primary = validateDdoseOrigin(entry.url);
        if (primary) candidates.push(primary);
        if (Array.isArray(entry.mirrors)) {
          for (const m of entry.mirrors) {
            const vm = validateDdoseOrigin(m);
            if (vm && !candidates.includes(vm)) candidates.push(vm);
          }
        }
        const healthy = await probeMirrors(
          axios,
          candidates.length > 0 ? candidates : CANDIDATE_MIRRORS
        );
        if (healthy) {
          memoryCache.url = healthy;
          memoryCache.expiresAt = now + CACHE_TTL_MS;
          await saveCache(kvStore, healthy, now, CACHE_TTL_MS);
          return healthy;
        }
      }
    } catch {
    }
  }
  memoryCache.url = DEFAULT_BASE_URL;
  memoryCache.expiresAt = now + FALLBACK_TTL_MS;
  if (kvStore && typeof kvStore.set === "function") {
    try {
      await kvStore.set(
        BASE_CACHE_KEY,
        JSON.stringify({ url: DEFAULT_BASE_URL, expiresAt: memoryCache.expiresAt })
      );
    } catch {
    }
  }
  return DEFAULT_BASE_URL;
}
function recordRedirect(res, currentBase, kvStore) {
  const finalUrl = extractFinalUrl(res, "");
  if (!finalUrl) return;
  const origin = validateDdoseOrigin(finalUrl);
  if (origin && origin !== currentBase) {
    const now = Date.now();
    memoryCache.url = origin;
    memoryCache.expiresAt = now + CACHE_TTL_MS;
    Promise.resolve(saveCache(kvStore, origin, now, CACHE_TTL_MS)).catch(() => {
    });
  }
}

// providers/ddose007/stream.ts
function detectStreamType(url) {
  const clean = String(url || "").split("#")[0].split("?")[0].toLowerCase();
  if (clean.endsWith(".m3u8") || /\.m3u8(?:\b|[/?&#])/i.test(url)) return "m3u8";
  if (clean.endsWith(".mkv") || /\.mkv(?:\b|[/?&#])/i.test(url)) return "mkv";
  return "mp4";
}
function detectQuality(hint, url) {
  const text = `${hint || ""} ${url || ""}`;
  if (/\b(?:2160p?|4k|uhd)\b/i.test(text)) return "2160";
  if (/\b(?:1080p?|fhd)\b/i.test(text)) return "1080";
  if (/\b(?:720p?)\b/i.test(text)) return "720";
  if (/\b(?:480p?|sd)\b/i.test(text)) return "480";
  if (/\b(?:360p?)\b/i.test(text)) return "360";
  return "auto";
}
function qualityLabel(q) {
  return q && q !== "auto" ? `${q}p` : "HD";
}
function qualityRank(q) {
  if (q === "2160") return 5;
  if (q === "1080") return 4;
  if (q === "720") return 3;
  if (q === "480") return 2;
  if (q === "360") return 1;
  return 0;
}
async function getStream(linkOrOptions, typeArg, signalArg, providerContextArg, isDownloadArg) {
  let link = "";
  let signal = null;
  let providerContext = null;
  let isDownload = false;
  if (linkOrOptions && typeof linkOrOptions === "object" && ("providerContext" in linkOrOptions || "link" in linkOrOptions)) {
    link = linkOrOptions.link || "";
    signal = linkOrOptions.signal || null;
    providerContext = linkOrOptions.providerContext || null;
    isDownload = Boolean(linkOrOptions.isDownload);
  } else {
    link = linkOrOptions || "";
    signal = signalArg || null;
    providerContext = providerContextArg || null;
    isDownload = Boolean(isDownloadArg);
  }
  const kvStore = providerContext?.kvStore;
  const axios = providerContext?.axios;
  const cheerio = providerContext?.cheerio;
  if (!axios || !cheerio || !link) return [];
  const baseUrl = await getBaseUrl(kvStore, axios);
  const safeLink = normalizeSafeHttpUrl(link, baseUrl);
  if (!safeLink) return [];
  try {
    const pageRes = await raceWithTimeout(
      axios.get(safeLink, {
        signal,
        headers: buildDesktopHeaders(providerContext?.commonHeaders, {
          Referer: `${baseUrl}/`
        })
      }),
      8e3,
      signal
    );
    recordRedirect(pageRes, baseUrl, kvStore);
    if (!pageRes || typeof pageRes.data !== "string") return [];
    const pageHtml = pageRes.data;
    const finalUrl = extractFinalUrl(pageRes, safeLink);
    let effectiveOrigin = baseUrl;
    try {
      effectiveOrigin = new URL(finalUrl).origin.replace(/\/+$/, "");
    } catch {
    }
    const $ = cheerio.load(pageHtml);
    const streams = [];
    const seen = /* @__PURE__ */ new Set();
    const mediaHeaders = buildMediaHeaders({ referer: `${effectiveOrigin}/` });
    const pushStream = (rawUrl, qualityHint = "") => {
      const decoded = decodeHtmlEntities(rawUrl);
      const safeUrl = normalizeSafeHttpUrl(decoded, finalUrl);
      if (!safeUrl || seen.has(safeUrl)) return;
      if (/\.(?:mp4|mkv|m3u8)\.(?:jpe?g|png|webp|gif|html?|svg|ico)(?:[?#]|$)/i.test(safeUrl)) {
        return;
      }
      seen.add(safeUrl);
      const sType = detectStreamType(safeUrl);
      const q = detectQuality(qualityHint, safeUrl);
      streams.push({
        server: `Ddose Direct (${qualityLabel(q)})`,
        link: safeUrl,
        type: sType,
        quality: q,
        headers: mediaHeaders
      });
    };
    const contentUrl = $('meta[itemprop="contentURL"]').attr("content") || "";
    if (contentUrl) pushStream(contentUrl);
    $("source").each((_, el) => {
      const $el = $(el);
      const src = $el.attr("src") || "";
      if (!src || !/\.(?:mp4|mkv|m3u8)(?:[?#]|$)/i.test(src)) return;
      const hint = [
        $el.attr("label"),
        $el.attr("res"),
        $el.attr("data-res"),
        $el.attr("title")
      ].filter(Boolean).join(" ");
      pushStream(src, hint);
    });
    if (streams.length === 0) {
      const pvtRe = /https?:\/\/[a-zA-Z0-9_.-]*(?:pvtcdn\.com|ddose007\.[a-z]{2,15})[^\s"'<>);,\\]*\.(?:mp4|mkv|m3u8)(?!\.(?:jpe?g|png|webp|gif|html?|svg|ico)\b)(?:\?[^\s"'<>);,\\]*)?/gi;
      let m;
      while ((m = pvtRe.exec(pageHtml)) !== null) {
        pushStream(m[0]);
      }
    }
    if (streams.length === 0) {
      const anyMediaRe = /https?:\/\/[^\s"'<>);,\\]+\.(?:mp4|mkv|m3u8)(?!\.(?:jpe?g|png|webp|gif|html?|svg|ico)\b)(?:\?[^\s"'<>);,\\]*)?/gi;
      let m;
      while ((m = anyMediaRe.exec(pageHtml)) !== null) {
        pushStream(m[0]);
      }
    }
    streams.sort((a, b) => {
      if (isDownload) {
        const aDirect = a.type === "mp4" || a.type === "mkv" ? 1 : 0;
        const bDirect = b.type === "mp4" || b.type === "mkv" ? 1 : 0;
        if (aDirect !== bDirect) return bDirect - aDirect;
      }
      return qualityRank(b.quality) - qualityRank(a.quality);
    });
    return streams;
  } catch (e) {
    return [];
  }
}
