// @vega-provider pornhub
// @vega-version 2.4.17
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

// providers/pornhub/stream.ts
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

// providers/pornhub/stream.ts
var DEFAULT_BASE_URL = "https://www.pornhub.org";
var BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";
var DDOS_KEYS_CACHE_KEY = "pornhub_ddosKeysV1";
var PORNHUB_HOST_RE = /(?:^|\.)pornhub\.(?:org|com|net)$/i;
var RELAY_BASE = "https://vega-tv.vercel.app";
function relayUrl(url, effectiveOrigin) {
  if (!url || !/^https?:\/\//i.test(url)) return "";
  const origin = effectiveOrigin || DEFAULT_BASE_URL;
  return RELAY_BASE + "/api/proxy?referer=" + encodeURIComponent(origin + "/") + "&origin=" + encodeURIComponent(origin) + "&url=" + encodeURIComponent(url);
}
var memoryCache = { data: null, expiresAt: 0 };
var ddosKeysMemory = null;
async function getBase(kvStore) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      const validCustom = normalizeValidOrigin(custom);
      if (validCustom) {
        return { baseUrl: validCustom, hasOverride: true };
      }
    } catch (e) {
    }
  }
  const now = Date.now();
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learned = await kvStore.get("pornhub_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: PORNHUB_HOST_RE });
      if (validLearned) {
        return { baseUrl: validLearned, hasOverride: false };
      }
    } catch (e) {
    }
  }
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["pornhub"];
    const validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: PORNHUB_HOST_RE
    });
    if (validMem) {
      return { baseUrl: validMem, hasOverride: false };
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validCached = normalizeValidOrigin(String(cached.url), {
            allowedHostRe: PORNHUB_HOST_RE
          });
          if (validCached) {
            return { baseUrl: validCached, hasOverride: false };
          }
        }
      }
    } catch (e) {
    }
  }
  return { baseUrl: DEFAULT_BASE_URL, hasOverride: false };
}
function getDistinctMirrors(baseUrl) {
  const list = [baseUrl, DEFAULT_BASE_URL, "https://rt.pornhub.com"];
  const out = [];
  for (const item of list) {
    const valid = normalizeValidOrigin(item, { allowedHostRe: PORNHUB_HOST_RE }) || normalizeValidOrigin(item);
    if (valid && out.indexOf(valid) === -1) out.push(valid);
  }
  return out.slice(0, 3);
}
function leastFactor(n) {
  if (isNaN(n) || !isFinite(n)) return NaN;
  if (n === 0) return 0;
  if (n % 1 || n * n < 2) return 1;
  if (n % 2 === 0) return 2;
  if (n % 3 === 0) return 3;
  if (n % 5 === 0) return 5;
  const m = Math.sqrt(n);
  for (let i = 7; i <= m; i += 30) {
    if (n % i === 0) return i;
    if (n % (i + 4) === 0) return i + 4;
    if (n % (i + 6) === 0) return i + 6;
    if (n % (i + 10) === 0) return i + 10;
    if (n % (i + 12) === 0) return i + 12;
    if (n % (i + 16) === 0) return i + 16;
    if (n % (i + 22) === 0) return i + 22;
    if (n % (i + 24) === 0) return i + 24;
  }
  return n;
}
function solveDdosChallenge(html) {
  if (typeof html !== "string" || html.indexOf("leastFactor") === -1) return "";
  if (html.indexOf('document.cookie="KEY=') === -1 && html.indexOf("document.cookie='KEY=") === -1) return "";
  const pM = html.match(/var\s+p\s*=\s*(\d+)\s*;\s*var\s+s\s*=\s*(\d+)\s*;/);
  if (!pM) return "";
  let p = Number(pM[1]);
  const s = Number(pM[2]);
  if (!isFinite(p) || !isFinite(s)) return "";
  const clean = html.replace(/<!--|-->/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
  const cleanPM = clean.match(/var\s+p\s*=\s*(\d+)\s*;\s*var\s+s\s*=\s*(\d+)\s*;/);
  if (!cleanPM || cleanPM.index === void 0) return "";
  const startPos = cleanPM.index + cleanPM[0].length;
  let endPos = clean.length;
  const cookieIdx = clean.indexOf("document.cookie", startPos);
  const lfIdx = clean.indexOf("function leastFactor", startPos);
  const varNRel = clean.slice(startPos).search(/\bvar\s+n\s*=/);
  if (cookieIdx !== -1 && cookieIdx < endPos) endPos = cookieIdx;
  if (lfIdx !== -1 && lfIdx < endPos) endPos = lfIdx;
  if (varNRel !== -1 && startPos + varNRel < endPos) endPos = startPos + varNRel;
  const mutSection = clean.slice(startPos, endPos);
  const condRe = /if\s*\(\s*\(\s*s\s*>>\s*(\d+)\s*\)\s*&\s*1\s*\)\s*p\s*(\+=|-=)\s*(\d+)(?:\s*\*\s*(\d+))?\s*;\s*else\s*p\s*(\+=|-=)\s*(\d+)(?:\s*\*\s*(\d+))?\s*;/g;
  let m;
  while (m = condRe.exec(mutSection)) {
    const shift = Number(m[1]);
    const valIf = Number(m[3]) * (m[4] ? Number(m[4]) : 1);
    const valElse = Number(m[6]) * (m[7] ? Number(m[7]) : 1);
    if (s >> shift & 1) p += m[2] === "+=" ? valIf : -valIf;
    else p += m[5] === "+=" ? valElse : -valElse;
  }
  condRe.lastIndex = 0;
  const rest = mutSection.replace(condRe, " ");
  if (/\bif\s*\(/i.test(rest) || /\belse\b/i.test(rest)) {
    return "";
  }
  const unRe = /p\s*(\+=|-=)\s*(\d+)(?:\s*\*\s*(\d+))?\s*;/g;
  while (m = unRe.exec(rest)) {
    const val = Number(m[2]) * (m[3] ? Number(m[3]) : 1);
    p += m[1] === "+=" ? val : -val;
  }
  const saltM = clean.match(
    /document\.cookie\s*=\s*["']KEY=["']\s*\+\s*n\s*\+\s*["']\*["']\s*\+\s*p\s*\/\s*n\s*\+\s*["']:["']\s*\+\s*s\s*\+\s*["']:(\d+):1;path=\/;["']/
  );
  if (!saltM) return "";
  const n = leastFactor(p);
  if (!n || !isFinite(n) || p % n !== 0) return "";
  return n + "*" + p / n + ":" + s + ":" + saltM[1] + ":1";
}
function originOf(url) {
  try {
    return new URL(url).origin.replace(/\/+$/, "");
  } catch (e) {
    return String(url || "").trim().replace(/\/+$/, "");
  }
}
async function readDdosKeys(kvStore) {
  if (ddosKeysMemory) return ddosKeysMemory;
  const map = {};
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const raw = await kvStore.get(DDOS_KEYS_CACHE_KEY);
      if (raw) {
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
        if (parsed && typeof parsed === "object") {
          for (const k of Object.keys(parsed)) {
            if (typeof parsed[k] === "string" && parsed[k]) map[k] = parsed[k];
          }
        }
      }
    } catch (e) {
    }
  }
  ddosKeysMemory = map;
  return map;
}
async function saveDdosKey(kvStore, origin, key) {
  if (!origin || !key) return;
  if (!ddosKeysMemory) ddosKeysMemory = {};
  ddosKeysMemory[origin] = key;
  if (kvStore && typeof kvStore.set === "function") {
    try {
      await Promise.resolve(
        kvStore.set(DDOS_KEYS_CACHE_KEY, JSON.stringify(ddosKeysMemory))
      ).catch(() => {
      });
    } catch (e) {
    }
  }
}
function extractMediaDefinitions(html) {
  if (typeof html !== "string" || !html) return [];
  const marker = '"mediaDefinitions":';
  const startIdx = html.indexOf(marker);
  if (startIdx === -1) return [];
  let bracketStart = startIdx + marker.length;
  while (bracketStart < html.length && /\s/.test(html[bracketStart])) {
    bracketStart++;
  }
  if (bracketStart >= html.length || html[bracketStart] !== "[") {
    return [];
  }
  let depth = 0;
  let inString = false;
  let escape = false;
  let endIdx = -1;
  for (let i = bracketStart; i < html.length; i++) {
    const ch = html[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === "[") depth++;
      else if (ch === "]") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
  }
  if (endIdx !== -1) {
    const jsonStr = html.substring(bracketStart, endIdx + 1);
    try {
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
    }
  }
  return [];
}
function normalizeQuality(rawQuality, rawHeight, fallback) {
  if (Array.isArray(rawQuality)) {
    if (rawQuality.length > 1) {
      return { quality: "auto", height: 0 };
    }
    rawQuality = rawQuality[0];
  }
  const hNum = parseInt(String(rawHeight || ""), 10) || parseInt(String(rawQuality || ""), 10) || 0;
  const qStr = rawQuality != null && String(rawQuality).trim() !== "" && !String(rawQuality).includes(",") ? String(rawQuality).replace(/p$/i, "").trim() : hNum > 0 ? String(hNum) : fallback;
  return { quality: qStr, height: hNum };
}
function cleanMediaUrl(raw, baseUrl) {
  if (!raw) return "";
  const u = decodeHtmlEntities(String(raw).trim().replace(/\\\//g, "/"));
  if (!u || /^javascript:/i.test(u)) return "";
  return normalizeSafeHttpUrl(u, baseUrl);
}
async function buildCookieHeader(providerContext, url, cachedKey) {
  let jarCookies = null;
  if (providerContext && typeof providerContext.getCookies === "function") {
    try {
      const got = await providerContext.getCookies(url);
      if (got && typeof got === "object") jarCookies = got;
    } catch (e) {
    }
  }
  const extras = [];
  if (!jarCookies || !jarCookies.platform) extras.push("platform=pc");
  if (!jarCookies || !jarCookies.bs) extras.push("bs=0");
  if (cachedKey) extras.push(`KEY=${cachedKey}`);
  return mergeCookieHeader(jarCookies, extras);
}
async function resolveGetMediaUrls(defs, effectiveOrigin, axios, commonHeaders, providerContext, cachedKey, signal) {
  const mp4s = [];
  const hls = [];
  const getMediaUrls = defs.filter((d) => d && d.videoUrl && String(d.videoUrl).includes("/video/get_media")).map((d) => cleanMediaUrl(d.videoUrl, effectiveOrigin)).filter(Boolean);
  const uniqueUrls = Array.from(new Set(getMediaUrls)).slice(0, 2);
  for (const gmUrl of uniqueUrls) {
    if (signal && signal.aborted) break;
    try {
      const cookieHeader = await buildCookieHeader(providerContext, gmUrl, cachedKey);
      const res = await raceWithTimeout(
        axios.get(gmUrl, {
          headers: buildDesktopHeaders(commonHeaders, {
            Accept: "application/json, */*",
            Referer: `${effectiveOrigin}/`,
            Origin: effectiveOrigin,
            ...cookieHeader ? { Cookie: cookieHeader } : {}
          }),
          signal,
          timeout: 5e3,
          maxRedirects: 5
        }),
        5e3,
        signal
      );
      let data = res && res.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch (e) {
          data = null;
        }
      }
      const list = Array.isArray(data) ? data : data && Array.isArray(data.mediaDefinitions) ? data.mediaDefinitions : [];
      for (const item of list) {
        if (!item || !item.videoUrl) continue;
        if (String(item.videoUrl).includes("/video/get_media")) continue;
        const clean = cleanMediaUrl(item.videoUrl, effectiveOrigin);
        if (!clean) continue;
        const fmt = String(item.format || "").toLowerCase();
        const q = normalizeQuality(item.quality, item.height, fmt === "hls" ? "auto" : "720");
        if (fmt === "mp4" || /\.mp4(?:\?|$)/i.test(clean)) {
          mp4s.push({ quality: q.quality, height: q.height, url: clean });
        } else if (fmt === "hls" || /\.m3u8(?:\?|$)/i.test(clean)) {
          hls.push({ quality: q.quality, height: q.height, url: clean });
        }
      }
      if (mp4s.length > 0) break;
    } catch (e) {
      if (isAbortError(e, signal)) break;
    }
  }
  return { mp4s, hls };
}
var getStream = async function(params) {
  const { link, signal, providerContext, isDownload } = params || {};
  const { axios, commonHeaders, kvStore } = providerContext || {};
  if (!axios || !link) return [];
  if (signal && signal.aborted) return [];
  const { baseUrl, hasOverride } = await getBase(kvStore);
  let pathPart = String(link).trim();
  if (/^https?:\/\//i.test(pathPart) || pathPart.startsWith("//")) {
    try {
      const parsedUrl = new URL(pathPart.startsWith("//") ? "https:" + pathPart : pathPart);
      pathPart = parsedUrl.pathname + parsedUrl.search;
    } catch (e) {
    }
  }
  if (!pathPart.startsWith("/")) {
    pathPart = "/" + pathPart;
  }
  const candidateBases = getDistinctMirrors(baseUrl);
  const ddosKeys = await readDdosKeys(kvStore);
  let defs = [];
  let effectiveOrigin = baseUrl;
  for (const curBase of candidateBases) {
    if (signal && signal.aborted) return [];
    const targetUrl = `${curBase}${pathPart}`;
    const curOrigin = originOf(curBase);
    let gotNotFound = false;
    let challengeRetries = 0;
    let sameKeyRetries = 0;
    let networkRetries = 0;
    for (; ; ) {
      if (signal && signal.aborted) return [];
      const cachedKey = ddosKeys[curOrigin];
      const cookieHeader = await buildCookieHeader(providerContext, targetUrl, cachedKey);
      try {
        const res = await raceWithTimeout(
          axios.get(targetUrl, {
            headers: buildDesktopHeaders(commonHeaders, {
              Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
              "Accept-Language": "en-US,en;q=0.9",
              Referer: `${curBase}/`,
              ...cookieHeader ? { Cookie: cookieHeader } : {}
            }),
            signal,
            timeout: 6e3,
            maxRedirects: 5
          }),
          6e3,
          signal
        );
        effectiveOrigin = curBase;
        const finalUrl = extractFinalUrl(res, targetUrl);
        if (finalUrl) {
          const validOrigin = normalizeValidOrigin(finalUrl, { allowedHostRe: PORNHUB_HOST_RE });
          if (validOrigin) {
            effectiveOrigin = validOrigin;
            if (!hasOverride && kvStore && typeof kvStore.set === "function") {
              await Promise.resolve(kvStore.set("pornhub_learnedDomain", validOrigin)).catch(() => {
              });
            }
          }
        }
        const html = res && typeof res.data === "string" ? res.data : "";
        const challengeKey = solveDdosChallenge(html);
        if (challengeKey) {
          if (cachedKey && sameKeyRetries < 1) {
            sameKeyRetries++;
            continue;
          }
          if (challengeRetries < 2) {
            const responseOrigin = originOf(effectiveOrigin);
            await saveDdosKey(kvStore, responseOrigin, challengeKey);
            ddosKeys[responseOrigin] = challengeKey;
            if (curOrigin !== responseOrigin) {
              await saveDdosKey(kvStore, curOrigin, challengeKey);
              ddosKeys[curOrigin] = challengeKey;
            }
            challengeRetries++;
            sameKeyRetries = 0;
            continue;
          }
          break;
        }
        const found = extractMediaDefinitions(html);
        if (found.length > 0) {
          defs = found;
          break;
        }
        break;
      } catch (err) {
        if (isAbortError(err, signal)) return [];
        const status = err && err.response && err.response.status;
        if (status === 404 || status === 410) {
          gotNotFound = true;
          break;
        }
        if ((!status || status >= 500 || status === 429) && networkRetries < 1) {
          networkRetries++;
          await new Promise((r) => setTimeout(r, status === 429 ? 500 : 250));
          continue;
        }
        break;
      }
    }
    if (defs.length > 0 || gotNotFound) break;
  }
  if (defs.length === 0) return [];
  const streamHeaders = buildMediaHeaders({
    referer: `${effectiveOrigin}/`,
    origin: effectiveOrigin
  });
  const hlsDefs = defs.filter((d) => d && d.format === "hls" && d.videoUrl && !String(d.videoUrl).includes("/video/get_media")).map((d) => {
    const q = normalizeQuality(d.quality, d.height, "auto");
    return { quality: q.quality, height: q.height, url: cleanMediaUrl(d.videoUrl, effectiveOrigin) };
  }).filter((v) => !!v.url);
  const mp4Defs = defs.filter((d) => d && d.format === "mp4" && d.videoUrl && !String(d.videoUrl).includes("/video/get_media")).map((d) => {
    const q = normalizeQuality(d.quality, d.height, "720");
    return { quality: q.quality, height: q.height, url: cleanMediaUrl(d.videoUrl, effectiveOrigin) };
  }).filter((v) => !!v.url);
  if (isDownload || mp4Defs.length === 0) {
    const resolved = await resolveGetMediaUrls(
      defs,
      effectiveOrigin,
      axios,
      commonHeaders,
      providerContext,
      ddosKeys[originOf(effectiveOrigin)],
      signal
    );
    mp4Defs.push(...resolved.mp4s);
    hlsDefs.push(...resolved.hls);
  }
  hlsDefs.sort((a, b) => b.height - a.height);
  mp4Defs.sort((a, b) => b.height - a.height);
  const streams = [];
  const seen = /* @__PURE__ */ new Set();
  const formatQualityLabel = (q) => q === "auto" ? "Auto" : `${q}p`;
  const pushStream = (server, url, streamType, q) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    streams.push({
      server,
      link: url,
      type: streamType,
      quality: q,
      headers: streamHeaders
    });
  };
  if (isDownload) {
    mp4Defs.forEach((v) => pushStream(`Direct MP4 ${formatQualityLabel(v.quality)}`, v.url, "mp4", v.quality));
    hlsDefs.forEach((v) => pushStream(`HLS ${formatQualityLabel(v.quality)}`, v.url, "m3u8", v.quality));
  } else {
    hlsDefs.forEach((v) => pushStream(`HLS ${formatQualityLabel(v.quality)}`, v.url, "m3u8", v.quality));
    mp4Defs.forEach((v) => pushStream(`Direct MP4 ${formatQualityLabel(v.quality)}`, v.url, "mp4", v.quality));
    hlsDefs.forEach((v) => {
      const relayed = relayUrl(v.url, effectiveOrigin);
      if (relayed) {
        pushStream(`Relay HLS ${formatQualityLabel(v.quality)} (Alt Route)`, relayed, "m3u8", v.quality);
      }
    });
  }
  return streams;
};
