// @vega-provider rule34video
// @vega-version 2.4.13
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
function isAbortError(err, signal) {
  if (signal && signal.aborted) return true;
  if (!err) return false;
  return err.name === "AbortError" || err.code === "ERR_CANCELED";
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
function extractSetCookies(headers) {
  if (!headers || typeof headers !== "object") return [];
  const raw = headers["set-cookie"] ?? headers["Set-Cookie"] ?? headers["x-set-cookie"] ?? headers["X-Set-Cookie"];
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  const pairs = [];
  for (const entry of arr) {
    if (typeof entry !== "string") continue;
    for (const part of entry.split(/,(?=\s*[^;,\s]+=)/)) {
      const pair = part.split(";")[0].trim();
      if (pair && pair.includes("=")) pairs.push(pair);
    }
  }
  return pairs;
}
function mergeCookieHeader(baseMap, extraPairs) {
  const map = {};
  if (baseMap && typeof baseMap === "object") {
    for (const [k, v] of Object.entries(baseMap)) {
      if (k && v != null) map[k] = String(v);
    }
  }
  if (Array.isArray(extraPairs)) {
    for (const pair of extraPairs) {
      const eq = pair.indexOf("=");
      if (eq > 0) {
        map[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
      }
    }
  }
  return Object.entries(map).map(([k, v]) => `${k}=${v}`).join("; ");
}

// providers/rule34video/stream.ts
var DEFAULT_BASE_URL = "https://rule34video.com";
var RELAY_BASE = "https://vega-tv.vercel.app";
var HTTP_ORIGIN_RE = /^https?:\/\//i;
var R34_HOST_RE = /(?:^|\.)rule34video\./i;
var memoryCache = { data: null, expiresAt: 0 };
function cleanStreamUrl(raw, baseUrl) {
  const u = decodeHtmlEntities(raw).trim().replace(/\\\//g, "/").replace(/^function\/\d+\//i, "");
  if (!u || u === "#") return "";
  return normalizeSafeHttpUrl(u, baseUrl);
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
function getOrigin(url, fallback) {
  try {
    return new URL(url).origin.replace(/\/+$/, "");
  } catch (e) {
    return fallback;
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
        const cleanCustom = normalizeValidOrigin(custom);
        if (cleanCustom && cleanCustom.indexOf("vega-tv.vercel.app") === -1) {
          return cleanCustom;
        }
      }
    } catch (e) {
    }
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
    } catch (e) {
    }
    try {
      const learned = await kvStore.get("rule34video_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: R34_HOST_RE });
      if (validLearned && validLearned.indexOf("vega-tv.vercel.app") === -1) {
        return validLearned;
      }
    } catch (e) {
    }
  }
  return DEFAULT_BASE_URL;
}
async function updateLearnedDomain(res, baseUrl, kvStore) {
  try {
    const body = res && typeof res.data === "string" ? res.data : "";
    if (!body || !/item\s+thumb|data-video-card-id|flashvars/i.test(body)) return;
    const finalUrl = extractFinalUrl(res, "");
    if (!finalUrl) return;
    const origin = normalizeValidOrigin(finalUrl, { allowedHostRe: R34_HOST_RE });
    if (origin && origin !== baseUrl && origin.indexOf("vega-tv.vercel.app") === -1 && kvStore && typeof kvStore.set === "function") {
      await Promise.resolve(kvStore.set("rule34video_learnedDomain", origin)).catch(() => {
      });
    }
  } catch (e) {
  }
}
function matchQualityToken(text) {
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
function classifyQuality(lbl, urlStr, fallbackIndex) {
  const fromLabel = matchQualityToken(String(lbl || "").toLowerCase());
  if (fromLabel) return fromLabel;
  let pathname = "";
  try {
    pathname = new URL(urlStr).pathname.toLowerCase();
  } catch (e) {
    pathname = String(urlStr || "").split("?")[0].split("#")[0].toLowerCase();
  }
  const sanitizedPath = pathname.replace(/\/\d{5,}(?=\/|$)/g, "/");
  const fromPath = matchQualityToken(sanitizedPath);
  if (fromPath) return fromPath;
  return {
    qual: fallbackIndex === 0 ? "auto" : "auto_" + fallbackIndex,
    rank: 100 - fallbackIndex,
    shortLabel: fallbackIndex === 0 ? "HD" : "HD " + (fallbackIndex + 1)
  };
}
function resolveLocation(loc, baseUrl) {
  return normalizeSafeHttpUrl(loc, baseUrl);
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
    return await raceWithTimeout(
      fetch(url, {
        ...options,
        signal: controller ? controller.signal : void 0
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
function extractLocationHeader(headers) {
  if (!headers || typeof headers !== "object") return "";
  let raw = headers.location ?? headers.Location;
  if (raw === void 0) {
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
function extractAxiosFinalUrl(res, origUrl) {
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
async function resolveDirectUrlInner(url, axios, reqHeaders, signal) {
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
          const safe = normalizeSafeHttpUrl(res.url, url);
          if (safe && safe !== url) return { url: safe, resolved: true };
        }
      }
    } catch (e) {
    }
  }
  if (signal && signal.aborted) return { url, resolved: false };
  if (axios && typeof axios.head === "function") {
    try {
      const aRes = await raceWithTimeout(
        axios.head(url, {
          headers: reqHeaders,
          maxRedirects: 0,
          validateStatus: (status) => status >= 200 && status < 400,
          timeout: 3500,
          signal
        }),
        3500,
        signal
      );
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
        const contentLengthRaw = res.headers && res.headers.get ? res.headers.get("content-length") : null;
        const contentLength = contentLengthRaw ? parseInt(contentLengthRaw, 10) : 0;
        if (res.status >= 300 && res.status < 400) {
          try {
            if (res.body && typeof res.body.cancel === "function") {
              res.body.cancel().catch(() => {
              });
            }
          } catch (e) {
          }
          const loc = res.headers && res.headers.get ? res.headers.get("location") : null;
          if (loc) {
            const resolved = resolveLocation(loc, url);
            if (resolved && resolved !== url) return { url: resolved, resolved: true };
          }
        } else {
          try {
            if ((contentLength > 1024 || res.status === 200 || res.status === 206) && res.body && typeof res.body.cancel === "function") {
              res.body.cancel().catch(() => {
              });
            }
          } catch (e) {
          }
        }
        if (res.url && HTTP_ORIGIN_RE.test(res.url) && res.url !== url && res.status >= 200 && res.status < 400) {
          const safe = normalizeSafeHttpUrl(res.url, url);
          if (safe && safe !== url) return { url: safe, resolved: true };
        }
      }
    } catch (e) {
    }
  }
  return { url, resolved: false };
}
async function resolveDirectUrl(url, axios, reqHeaders, signal) {
  if (signal && signal.aborted) return { url, resolved: false };
  try {
    return await raceWithTimeout(resolveDirectUrlInner(url, axios, reqHeaders, signal), 3500, signal);
  } catch (e) {
    return { url, resolved: false };
  }
}
var getStream = async function(params) {
  const { link, signal, providerContext, isDownload } = params || {};
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || {};
  if (!axios || !cheerio || !link) return [];
  if (signal && signal.aborted) return [];
  const baseUrl = await getBase(kvStore);
  const videoPageUrl = cleanStreamUrl(link, baseUrl);
  if (!videoPageUrl) return [];
  const pageOrigin = getOrigin(videoPageUrl, baseUrl);
  const pageHost = getHostname(videoPageUrl) || getHostname(baseUrl);
  const pageHeaders = buildDesktopHeaders(commonHeaders, {
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Upgrade-Insecure-Requests": "1",
    Referer: pageOrigin + "/"
  });
  try {
    const res = await raceWithTimeout(
      axios.get(videoPageUrl, {
        headers: pageHeaders,
        signal,
        timeout: 12e3,
        maxRedirects: 5
      }),
      1e4,
      signal
    );
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html || isDdosChallengeHtml(html)) return [];
    await updateLearnedDomain(res, pageOrigin, kvStore);
    let jarCookies = null;
    if (providerContext && typeof providerContext.getCookies === "function") {
      try {
        jarCookies = await providerContext.getCookies(videoPageUrl);
      } catch (e) {
        jarCookies = null;
      }
    }
    const resSetCookies = extractSetCookies(res && res.headers);
    const pageCookies = mergeCookieHeader(jarCookies, resSetCookies);
    const addedUrls = /* @__PURE__ */ new Set();
    const seenQualities = /* @__PURE__ */ new Set();
    const rawVariants = [];
    const flashVarUrlMap = [];
    for (const m of html.matchAll(/["']?\b(video_(?:alt_)?url\d*)\b["']?\s*:\s*['"]([^'"]+)['"]/g)) {
      const cleaned = cleanStreamUrl(m[2], pageOrigin);
      if (cleaned) flashVarUrlMap.push({ key: m[1], url: cleaned });
    }
    const flashVarLabelMap = {};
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
        rank: q.rank
      });
    }
    const $ = cheerio.load(html);
    $("a.tag_item_download, a[href*='download=true']").each((_, el) => {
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
        rank: q.rank
      });
    });
    if (rawVariants.length === 0) return [];
    rawVariants.sort((a, b) => b.rank - a.rank);
    const resolveHeaders = {
      "User-Agent": DESKTOP_CHROME_UA,
      Referer: videoPageUrl
    };
    for (let i = 0; i < rawVariants.length; i += 2) {
      if (signal && signal.aborted) return [];
      const batch = rawVariants.slice(i, i + 2);
      await Promise.all(
        batch.map(async (item) => {
          const itemHost = getHostname(item.url);
          const alreadyOffsite = !!itemHost && !!pageHost && itemHost !== pageHost && !itemHost.endsWith("." + pageHost);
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
          } catch (e) {
          }
        })
      );
    }
    if (signal && signal.aborted) return [];
    const cdnHeaders = buildMediaHeaders();
    const originHeaders = buildMediaHeaders({
      referer: pageOrigin + "/",
      origin: pageOrigin
    });
    if (pageCookies) {
      originHeaders.Cookie = pageCookies;
    }
    const directStreams = [];
    const relayStreams = [];
    const emittedUrls = /* @__PURE__ */ new Set();
    for (const v of rawVariants) {
      if (!v.url || emittedUrls.has(v.url)) continue;
      emittedUrls.add(v.url);
      const isHls = /\.m3u8(?:\?|#|$)/i.test(v.url);
      const streamType = isHls ? "m3u8" : "mp4";
      const fmtLabel = isHls ? "HLS" : "MP4";
      const targetHost = getHostname(v.url);
      const isOffsiteCdn = !!targetHost && !!pageHost && targetHost !== pageHost && !targetHost.endsWith("." + pageHost);
      directStreams.push({
        server: isOffsiteCdn ? `Direct ${v.shortLabel} ${fmtLabel}` : `${v.shortLabel} ${fmtLabel} (Origin)`,
        link: v.url,
        type: streamType,
        quality: v.quality,
        headers: isOffsiteCdn ? cdnHeaders : originHeaders
      });
      if (!isDownload && isOffsiteCdn && v.resolved && !/\/get_file\//i.test(v.url)) {
        const relayed = buildRelayUrl(v.url, pageOrigin);
        if (relayed && !emittedUrls.has(relayed)) {
          emittedUrls.add(relayed);
          relayStreams.push({
            server: `Relay ${v.shortLabel} ${fmtLabel} (Alt Route)`,
            link: relayed,
            type: streamType,
            quality: v.quality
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
  } catch (err) {
    if (isAbortError(err, signal)) return [];
    console.error("Rule34Video stream extraction error:", err?.message || err);
    return [];
  }
};
