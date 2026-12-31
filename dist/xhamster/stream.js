// @vega-provider xhamster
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

// providers/xhamster/stream.ts
var stream_exports = {};
__export(stream_exports, {
  getStream: () => getStream
});
module.exports = __toCommonJS(stream_exports);

// providers/http.ts
var ANDROID_CHROME_UA = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
var DESKTOP_CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var ANDROID_SEC_CH_UA = '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"';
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
function buildMobileHeaders(commonHeaders, extra) {
  const base = stripKeysCaseInsensitive(commonHeaders, CLIENT_HINT_KEYS);
  const out = {
    ...base,
    "sec-ch-ua": ANDROID_SEC_CH_UA,
    "sec-ch-ua-mobile": "?1",
    "sec-ch-ua-platform": '"Android"',
    "User-Agent": ANDROID_CHROME_UA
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

// providers/xhamster/domain.ts
var DEFAULT_BASE_URL = "https://xhamster.com";
var BASE_CACHE_KEY = "xhamster_baseUrlCacheV1";
var LEARNED_KEY = "xhamster_learnedDomain";
var ALLOWED_XH_HOST_RE = /(?:^|\.)xhamster\d*\.(?:com|desi)$/i;
var CANDIDATE_MIRRORS = ["https://xhamster.com"];
var BASE_CACHE_TTL_MS = 18e5;
var LEARNED_TTL_MS = 864e5;
var DEFAULT_FALLBACK_TTL_MS = 3e5;
var memoryCache = { url: "", expiresAt: 0 };
function validateXHamsterDesktopOrigin(rawUrl) {
  const origin = normalizeValidOrigin(rawUrl, {
    allowedHostRe: ALLOWED_XH_HOST_RE,
    requireHttps: true
  });
  if (!origin) return "";
  try {
    const host = new URL(origin).hostname.toLowerCase();
    if (host.startsWith("m.")) return "";
    if (host === "xhamster.one" || host.endsWith(".xhamster.one")) return "";
    return origin;
  } catch {
    return "";
  }
}
function isSameOrigin(targetUrl, baseUrl) {
  try {
    return new URL(targetUrl).origin === new URL(baseUrl).origin;
  } catch {
    return false;
  }
}
async function getBaseUrl(kvStore, _axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const validated = validateXHamsterDesktopOrigin(custom);
        if (validated) return validated;
      }
    } catch {
    }
  }
  const now = Date.now();
  if (memoryCache.url && now < memoryCache.expiresAt) {
    const validated = validateXHamsterDesktopOrigin(memoryCache.url);
    if (validated) return validated;
    memoryCache = { url: "", expiresAt: 0 };
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validated = validateXHamsterDesktopOrigin(cached.url);
          if (validated) {
            memoryCache = { url: validated, expiresAt: cached.expiresAt };
            return validated;
          }
        }
      }
    } catch {
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learnedRaw = await kvStore.get(LEARNED_KEY);
      let learnedUrl = "";
      if (learnedRaw && typeof learnedRaw === "object") {
        const ts = Number(learnedRaw.ts) || 0;
        if (ts > 0 && now - ts < LEARNED_TTL_MS) {
          learnedUrl = validateXHamsterDesktopOrigin(learnedRaw.url);
        }
      } else if (typeof learnedRaw === "string") {
        const trimmed = learnedRaw.trim();
        if (trimmed.startsWith("{")) {
          const parsed = JSON.parse(trimmed);
          const ts = Number(parsed && parsed.ts) || 0;
          if (ts > 0 && now - ts < LEARNED_TTL_MS) {
            learnedUrl = validateXHamsterDesktopOrigin(parsed && parsed.url);
          }
        } else {
          learnedUrl = validateXHamsterDesktopOrigin(trimmed);
        }
      }
      if (learnedUrl) {
        memoryCache = { url: learnedUrl, expiresAt: now + BASE_CACHE_TTL_MS };
        return learnedUrl;
      }
    } catch {
    }
  }
  memoryCache = { url: DEFAULT_BASE_URL, expiresAt: now + DEFAULT_FALLBACK_TTL_MS };
  return DEFAULT_BASE_URL;
}
function rewriteToBase(link, baseUrl) {
  if (!link || !baseUrl) return link;
  try {
    const base = new URL(baseUrl);
    const trimmed = link.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      return new URL(trimmed, base.origin).toString();
    }
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();
    if (!ALLOWED_XH_HOST_RE.test(host) && !/(?:^|\.)xhamster\./i.test(host)) {
      return trimmed;
    }
    if (u.origin !== base.origin) {
      u.protocol = base.protocol;
      u.host = base.host;
      return u.toString();
    }
    return trimmed;
  } catch {
    return link;
  }
}

// providers/xhamster/stream.ts
var MAX_STREAM_ATTEMPTS = 2;
var STREAM_TIMEOUT_MS = 8e3;
function normalizeCookie(raw) {
  return String(raw || "").replace(/^cookie\s*:\s*/i, "").replace(/[\r\n\t]+/g, " ").trim();
}
function unescapeJsonUrls(html) {
  return html.replace(/\\\//g, "/").replace(/\\u002f/gi, "/").replace(/\\u0026/gi, "&");
}
function cleanUrl(raw) {
  if (!raw || typeof raw !== "string") return "";
  return normalizeSafeHttpUrl(decodeHtmlEntities(raw.trim()));
}
function isPreferredHlsHost(urlStr) {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return host === "xhmediacdn.com" || host.endsWith(".xhmediacdn.com") || host === "xhcdn.com" || host.endsWith(".xhcdn.com");
  } catch {
    return false;
  }
}
function toMobileUrl(desktopUrl) {
  try {
    const u = new URL(desktopUrl);
    const bareHost = u.hostname.toLowerCase().replace(/^www\./, "");
    u.hostname = bareHost.startsWith("m.") ? bareHost : `m.${bareHost}`;
    return u.toString();
  } catch {
    return desktopUrl;
  }
}
function isMobileForBase(mobileUrl, baseUrl) {
  if (isSameOrigin(mobileUrl, baseUrl)) return true;
  try {
    const mHost = new URL(mobileUrl).hostname.toLowerCase();
    const bHost = new URL(baseUrl).hostname.toLowerCase().replace(/^www\./, "");
    return mHost === `m.${bHost}`;
  } catch {
    return false;
  }
}
function buildMobileCandidates(targetUrl) {
  const candidates = [];
  const add = (u) => {
    if (u && !candidates.includes(u)) candidates.push(u);
  };
  add(toMobileUrl(targetUrl));
  for (const mirror of CANDIDATE_MIRRORS) {
    try {
      const mirrorHost = new URL(mirror).host;
      const u = new URL(targetUrl);
      u.host = mirrorHost;
      add(toMobileUrl(u.toString()));
    } catch {
    }
  }
  try {
    const u = new URL(targetUrl);
    u.host = new URL("https://xhamster.com").host;
    add(toMobileUrl(u.toString()));
  } catch {
  }
  return candidates;
}
function pickBestMp4(candidates) {
  if (candidates.length === 0) return "";
  const scored = candidates.map((url) => {
    let score = 0;
    if (/\.h264\.mp4/i.test(url)) score += 1e4;
    const qMatch = url.match(/\/(\d{3,4})p(?:\.h264)?\.mp4/i);
    if (qMatch) score += parseInt(qMatch[1], 10);
    if (/\/(?:trailer|preview)\//i.test(url) || /_preview/i.test(url)) score -= 5e3;
    return { url, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].url;
}
function isNonRetryableStatus(err) {
  const status = err && err.response && err.response.status;
  return status === 403 || status === 404 || status === 429;
}
var getStream = async function({
  link,
  type,
  signal,
  isDownload,
  providerContext
}) {
  const { axios, cheerio, kvStore, commonHeaders } = providerContext || {};
  if (!axios || !cheerio || !link) return [];
  if (signal && signal.aborted) return [];
  try {
    const baseUrl = await getBaseUrl(kvStore, axios);
    let targetUrl = link;
    if (!targetUrl.startsWith("http")) {
      targetUrl = `${baseUrl}${targetUrl.startsWith("/") ? "" : "/"}${targetUrl}`;
    } else {
      targetUrl = rewriteToBase(targetUrl, baseUrl);
    }
    const mobileCandidates = buildMobileCandidates(targetUrl);
    let sessionCookie = "";
    if (kvStore && typeof kvStore.get === "function") {
      try {
        sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
      } catch {
      }
    }
    const mediaHeaders = buildMediaHeaders({
      referer: `${baseUrl}/`,
      userAgent: ANDROID_CHROME_UA
    });
    const parseStreamHtml = (html) => {
      const $ = cheerio.load(html);
      const unescaped = unescapeJsonUrls(html);
      const hlsCandidates = [];
      const addHls = (raw) => {
        const u = cleanUrl(raw);
        if (u && !hlsCandidates.includes(u)) hlsCandidates.push(u);
      };
      const preload = $("link[rel='preload'][as='fetch'][href*='.m3u8']").first().attr("href");
      if (preload) addHls(preload);
      const m3u8Re = /https?:\/\/[^\\"'<>\s]+?\.m3u8(?:[^\\"'<>\s]*)/gi;
      let m3u8Match;
      while ((m3u8Match = m3u8Re.exec(unescaped)) !== null) {
        addHls(m3u8Match[0]);
      }
      const preferredHls = hlsCandidates.find(isPreferredHlsHost);
      const httpsHls = hlsCandidates.find((u) => u.startsWith("https://"));
      const foundHls = preferredHls || httpsHls || hlsCandidates[0] || "";
      const mp4Candidates = [];
      const addMp4 = (raw) => {
        const u = cleanUrl(raw);
        if (u && !/\.m3u8(?:$|\?)/i.test(u) && !mp4Candidates.includes(u)) {
          mp4Candidates.push(u);
        }
      };
      $("noscript").each((_, el) => {
        const inner = $(el).html() || $(el).text() || "";
        if (!inner) return;
        const innerRe = /<(?:video|source)\b[^>]*\bsrc=(["'])([^"']+\.mp4[^"']*)\1/gi;
        let m;
        while ((m = innerRe.exec(inner)) !== null) {
          addMp4(m[2]);
        }
      });
      const directVideoSrc = $("video source[src*='.mp4']").first().attr("src") || $("video[src*='.mp4']").first().attr("src") || "";
      if (directVideoSrc) addMp4(directVideoSrc);
      const mp4Re = /https?:\/\/[^\\"'<>\s]+?\.mp4(?:[^\\"'<>\s]*)/gi;
      let mp4Match;
      while ((mp4Match = mp4Re.exec(unescaped)) !== null) {
        addMp4(mp4Match[0]);
      }
      const foundMp4 = pickBestMp4(mp4Candidates);
      return { hls: foundHls, mp4: foundMp4 };
    };
    const raceMirrors = mobileCandidates.slice(0, 4);
    const raceResult = await new Promise(
      (resolve) => {
        let resolved = false;
        let pending = raceMirrors.length;
        const timers = [];
        let bestHls = "";
        let bestMp4 = "";
        const finish = (result) => {
          if (resolved) return;
          resolved = true;
          for (const t of timers) clearTimeout(t);
          if (signal && typeof signal.removeEventListener === "function") {
            signal.removeEventListener("abort", onAbort);
          }
          resolve(result);
        };
        const onAbort = () => {
          finish(bestHls || bestMp4 ? { hls: bestHls, mp4: bestMp4 } : null);
        };
        if (pending === 0) {
          resolve(null);
          return;
        }
        if (signal && typeof signal.addEventListener === "function") {
          signal.addEventListener("abort", onAbort, { once: true });
        }
        const attemptMirror = (mobileUrl, attempt) => {
          if (resolved || signal && signal.aborted) {
            pending--;
            if (pending === 0) {
              finish(bestHls || bestMp4 ? { hls: bestHls, mp4: bestMp4 } : null);
            }
            return;
          }
          const sendCookie = Boolean(
            sessionCookie && isMobileForBase(mobileUrl, baseUrl)
          );
          const mobileHeaders = buildMobileHeaders(commonHeaders, {
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            Referer: `${baseUrl}/`,
            ...sendCookie ? { Cookie: sessionCookie } : {}
          });
          raceWithTimeout(
            axios.get(mobileUrl, {
              headers: mobileHeaders,
              signal,
              timeout: STREAM_TIMEOUT_MS,
              maxRedirects: 3
            }),
            STREAM_TIMEOUT_MS,
            signal
          ).then((res) => {
            if (resolved) return;
            const html = res && typeof res.data === "string" ? res.data : "";
            if (html) {
              const parsed = parseStreamHtml(html);
              if (parsed.hls && !bestHls) bestHls = parsed.hls;
              if (parsed.mp4 && !bestMp4) bestMp4 = parsed.mp4;
              if (bestHls && bestMp4) {
                finish({ hls: bestHls, mp4: bestMp4 });
                return;
              }
              if (bestHls && attempt >= MAX_STREAM_ATTEMPTS) {
                finish({ hls: bestHls, mp4: bestMp4 });
                return;
              }
            }
            if (attempt < MAX_STREAM_ATTEMPTS && !(signal && signal.aborted)) {
              timers.push(
                setTimeout(() => attemptMirror(mobileUrl, attempt + 1), 300)
              );
              return;
            }
            pending--;
            if (pending === 0) {
              finish(bestHls || bestMp4 ? { hls: bestHls, mp4: bestMp4 } : null);
            }
          }).catch((err) => {
            if (resolved) return;
            if (!isAbortError(err, signal) && !isNonRetryableStatus(err) && attempt < MAX_STREAM_ATTEMPTS && !(signal && signal.aborted)) {
              timers.push(
                setTimeout(() => attemptMirror(mobileUrl, attempt + 1), 300)
              );
              return;
            }
            pending--;
            if (pending === 0) {
              finish(bestHls || bestMp4 ? { hls: bestHls, mp4: bestMp4 } : null);
            }
          });
        };
        for (const mobileUrl of raceMirrors) {
          attemptMirror(mobileUrl, 1);
        }
      }
    );
    const hlsUrl = raceResult?.hls || "";
    const mp4Url = raceResult?.mp4 || "";
    const streams = [];
    const hlsStream = hlsUrl ? {
      server: "XHamster HLS",
      link: hlsUrl,
      type: "m3u8",
      quality: "Auto",
      headers: mediaHeaders
    } : null;
    let mp4Stream = null;
    if (mp4Url) {
      const qualMatch = mp4Url.match(/\/(\d{3,4})p(?:\.h264)?\.mp4/i);
      const qual = qualMatch ? `${qualMatch[1]}p` : "Auto";
      mp4Stream = {
        server: `XHamster Direct (${qual})`,
        link: mp4Url,
        type: "mp4",
        quality: qual,
        headers: mediaHeaders
      };
    }
    if (isDownload) {
      if (mp4Stream) streams.push(mp4Stream);
      if (hlsStream) streams.push(hlsStream);
    } else {
      if (hlsStream) streams.push(hlsStream);
      if (mp4Stream) streams.push(mp4Stream);
    }
    return streams;
  } catch (err) {
    if (isAbortError(err, signal)) return [];
    return [];
  }
};
