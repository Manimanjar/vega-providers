// @vega-provider faphouse
// @vega-version 1.0.8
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

// providers/faphouse/stream.ts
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

// providers/faphouse/domain.ts
var DEFAULT_BASE_URL = "https://faphouse2.com";
var BASE_CACHE_KEY = "faphouse_baseUrlCacheV1";
var LEARNED_KEY = "faphouse_learnedDomain";
var ALLOWED_FH_HOST_RE = /(?:^|\.)faphouse\d*\.com$/i;
var BASE_CACHE_TTL_MS = 18e5;
var LEARNED_TTL_MS = 864e5;
var DEFAULT_FALLBACK_TTL_MS = 3e5;
var memoryCache = { url: "", expiresAt: 0 };
function validateFaphouseOrigin(rawUrl) {
  return normalizeValidOrigin(rawUrl, {
    allowedHostRe: ALLOWED_FH_HOST_RE,
    requireHttps: true
  });
}
function isSameOrigin(targetUrl, baseUrl) {
  try {
    return new URL(targetUrl).origin === new URL(baseUrl).origin;
  } catch {
    return false;
  }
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
    if (!ALLOWED_FH_HOST_RE.test(u.hostname.toLowerCase())) {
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
async function getBaseUrl(kvStore, _axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const validated = validateFaphouseOrigin(custom);
        if (validated) return validated;
      }
    } catch {
    }
  }
  const now = Date.now();
  if (memoryCache.url && now < memoryCache.expiresAt) {
    const validated = validateFaphouseOrigin(memoryCache.url);
    if (validated) return validated;
    memoryCache = { url: "", expiresAt: 0 };
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validated = validateFaphouseOrigin(cached.url);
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
          learnedUrl = validateFaphouseOrigin(learnedRaw.url);
        }
      } else if (typeof learnedRaw === "string") {
        const trimmed = learnedRaw.trim();
        if (trimmed.startsWith("{")) {
          const parsed = JSON.parse(trimmed);
          const ts = Number(parsed && parsed.ts) || 0;
          if (ts > 0 && now - ts < LEARNED_TTL_MS) {
            learnedUrl = validateFaphouseOrigin(parsed && parsed.url);
          }
        } else {
          learnedUrl = validateFaphouseOrigin(trimmed);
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
async function recordRedirect(kvStore, requestedUrl, finalUrl) {
  if (!requestedUrl || !finalUrl || requestedUrl === finalUrl) return;
  try {
    const origOrigin = validateFaphouseOrigin(requestedUrl);
    const finalOrigin = validateFaphouseOrigin(finalUrl);
    if (!finalOrigin) return;
    if (origOrigin !== finalOrigin) {
      const now = Date.now();
      memoryCache = { url: finalOrigin, expiresAt: now + BASE_CACHE_TTL_MS };
      if (kvStore && typeof kvStore.set === "function") {
        try {
          await kvStore.set(
            LEARNED_KEY,
            JSON.stringify({ url: finalOrigin, ts: now })
          );
        } catch {
        }
        try {
          await kvStore.set(BASE_CACHE_KEY, JSON.stringify(memoryCache));
        } catch {
        }
      }
    }
  } catch {
  }
}

// providers/faphouse/stream.ts
function normalizeCookie(raw) {
  return String(raw || "").replace(/^cookie\s*:\s*/i, "").replace(/[\r\n\t]+/g, " ").trim();
}
function buildCookieHeader(sessionCookie) {
  const parts = [];
  if (!/(?:^|;\s*)siteMode=/i.test(sessionCookie)) parts.push("siteMode=desktop");
  if (!/(?:^|;\s*)locale=/i.test(sessionCookie)) parts.push("locale=en");
  if (sessionCookie) parts.push(sessionCookie);
  return parts.join("; ");
}
function unescapeJsonUrls(html) {
  return html.replace(/\\\//g, "/").replace(/\\u002f/gi, "/").replace(/\\u0026/gi, "&");
}
function isPreviewThumbUrl(url) {
  return /thumb-[a-z0-9-]*\.fhcdnmedia\.online|\/heat-preview\/|\/preview\/big-|fh_heatmap_preview/i.test(
    url
  );
}
function cleanUrl(raw) {
  if (!raw || typeof raw !== "string") return "";
  const cut = raw.trim().split(/&quot;|&apos;|&#0*34;|&#0*39;|&#x0*22;|&#x0*27;|["'<>\\\]\s]/i)[0];
  const decoded = decodeHtmlEntities(cut).split(/["'<>\\\]\s,]/)[0];
  return normalizeSafeHttpUrl(decoded);
}
function collectMediaUrls(html, ext) {
  const unescaped = unescapeJsonUrls(html);
  const re = ext === "m3u8" ? /https?:\/\/[^\\"'<>\s]+?\.m3u8(?:[^\\"'<>\s]*)/gi : /https?:\/\/[^\\"'<>\s]+?\.mp4(?:[^\\"'<>\s]*)/gi;
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  let match;
  while ((match = re.exec(unescaped)) !== null) {
    const cleaned = cleanUrl(match[0]);
    if (!cleaned || isPreviewThumbUrl(cleaned) || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
  }
  return out;
}
function extractVideoObjUrls(video) {
  const hls = [];
  const mp4 = [];
  if (!video || typeof video !== "object") return { hls, mp4 };
  const inspect = (val) => {
    if (typeof val === "string") {
      const url = cleanUrl(val);
      if (!url) return;
      if (/\.m3u8(?:$|\?)/i.test(url) && !hls.includes(url)) hls.push(url);
      else if (/\.mp4(?:$|\?)/i.test(url) && !mp4.includes(url)) mp4.push(url);
    } else if (Array.isArray(val)) {
      for (const item of val) inspect(item);
    } else if (val && typeof val === "object") {
      for (const key of Object.keys(val)) {
        if (/url|src|source|hls|stream|video|file/i.test(key)) {
          inspect(val[key]);
        }
      }
    }
  };
  inspect(video);
  return { hls, mp4 };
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
    const sameOrigin = isSameOrigin(targetUrl, baseUrl);
    let sessionCookie = "";
    if (sameOrigin && kvStore && typeof kvStore.get === "function") {
      try {
        sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
      } catch {
      }
    }
    const pageHeaders = buildDesktopHeaders(commonHeaders, {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      Referer: `${baseUrl}/`,
      ...sameOrigin ? { Cookie: buildCookieHeader(sessionCookie) } : {}
    });
    const res = await raceWithTimeout(
      axios.get(targetUrl, {
        headers: pageHeaders,
        signal,
        timeout: 1e4,
        maxRedirects: 3
      }),
      1e4,
      signal
    );
    const finalUrl = extractFinalUrl(res, targetUrl);
    if (finalUrl) {
      await recordRedirect(kvStore, targetUrl, finalUrl);
    }
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html) return [];
    const $ = cheerio.load(html);
    const mediaHeaders = buildMediaHeaders({
      referer: `${baseUrl}/`
    });
    let isFullAccess = false;
    let vsHlsUrls = [];
    let vsMp4Urls = [];
    const vsMatch = html.match(
      /<script\b[^>]*\bid=(["'])view-state-data\1[^>]*>([\s\S]*?)<\/script>/i
    );
    if (vsMatch && vsMatch[2]) {
      try {
        const vs = JSON.parse(vsMatch[2]);
        if (vs && typeof vs === "object" && vs.video && typeof vs.video === "object") {
          if (vs.video.videoViewAllowed === true) {
            isFullAccess = true;
          }
          const extracted = extractVideoObjUrls(vs.video);
          vsHlsUrls = extracted.hls;
          vsMp4Urls = extracted.mp4;
        }
      } catch {
      }
    }
    const htmlHlsUrls = collectMediaUrls(html, "m3u8");
    const allHls = Array.from(/* @__PURE__ */ new Set([...vsHlsUrls, ...htmlHlsUrls]));
    const fullHls = allHls.filter((u) => !/\/trailer\//i.test(u));
    const chosenHls = fullHls.length > 0 ? fullHls : [];
    const hlsStreams = [];
    if (chosenHls.length > 0) {
      hlsStreams.push({
        server: isFullAccess ? "FapHouse HLS Full Stream" : "FapHouse HLS Stream",
        link: chosenHls[0],
        type: "m3u8",
        quality: "Auto",
        headers: mediaHeaders
      });
    }
    const tagCandidates = [
      $("video#video-trailer source").first().attr("src") || "",
      $("video#video-trailer").attr("data-fallback") || "",
      $("video source").first().attr("src") || "",
      $("link[as='fetch'][href*='.mp4']").first().attr("href") || ""
    ].map(cleanUrl).filter(Boolean);
    const htmlMp4Urls = collectMediaUrls(html, "mp4");
    const allMp4 = Array.from(/* @__PURE__ */ new Set([...vsMp4Urls, ...tagCandidates, ...htmlMp4Urls])).filter(
      (u) => !isPreviewThumbUrl(u)
    );
    const fullMp4 = allMp4.filter((u) => !/\/trailer\//i.test(u));
    const videoCdnMp4 = allMp4.filter((u) => /video-[a-z0-9-]*\.fhcdnmedia\.online/i.test(u));
    const rawSource = fullMp4.length > 0 ? fullMp4[0] : videoCdnMp4[0] || allMp4[0] || "";
    const mp4Streams = [];
    const addedMp4Urls = /* @__PURE__ */ new Set();
    const addMp4 = (server, url, quality) => {
      if (!url || addedMp4Urls.has(url)) return;
      addedMp4Urls.add(url);
      mp4Streams.push({
        server,
        link: url,
        type: "mp4",
        quality,
        headers: mediaHeaders
      });
    };
    if (rawSource) {
      const qualMatch = rawSource.match(/\/trailer\/(\d+)\.mp4/i);
      const isTrailerPattern = Boolean(qualMatch);
      const detectedQual = qualMatch ? qualMatch[1] : "";
      const isFullMp4 = !/\/trailer\//i.test(rawSource);
      const labelPrefix = isFullAccess || isFullMp4 ? "FapHouse Direct CDN" : "FapHouse Preview (Free Trailer)";
      if (isTrailerPattern) {
        const candidateQualities = ["2160", "1080", "720", "480"];
        const toProbe = [];
        for (const q of candidateQualities) {
          const qUrl = rawSource.replace(/\/trailer\/\d+\.mp4/i, `/trailer/${q}.mp4`);
          if (qUrl !== rawSource) {
            toProbe.push({ q, url: qUrl });
          }
        }
        for (let i = 0; i < toProbe.length; i += 2) {
          if (signal && signal.aborted) break;
          const batch = toProbe.slice(i, i + 2);
          const results = await Promise.all(
            batch.map(async ({ q, url }) => {
              try {
                const headRes = await raceWithTimeout(
                  axios.head(url, {
                    headers: mediaHeaders,
                    timeout: 3e3,
                    signal,
                    validateStatus: (s) => s >= 200 && s < 400
                  }),
                  3e3,
                  signal
                );
                if (headRes && headRes.status >= 200 && headRes.status < 400) {
                  return { q, url, ok: true };
                }
              } catch {
              }
              return { q, url, ok: false };
            })
          );
          for (const r of results) {
            if (r.ok) {
              addMp4(`${labelPrefix} (${r.q}p)`, r.url, `${r.q}p`);
            }
          }
        }
      }
      const fallbackQual = detectedQual ? `${detectedQual}p` : "Auto";
      const fallbackServer = detectedQual ? `${labelPrefix} (${detectedQual}p)` : labelPrefix;
      addMp4(fallbackServer, rawSource, fallbackQual);
    }
    return isDownload ? [...mp4Streams, ...hlsStreams] : [...hlsStreams, ...mp4Streams];
  } catch (err) {
    if (isAbortError(err, signal)) return [];
    return [];
  }
};
