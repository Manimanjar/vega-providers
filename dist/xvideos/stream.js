// @vega-provider xvideos
// @vega-version 2.4.24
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

// providers/xvideos/stream.ts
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

// providers/xvideos/stream.ts
var DEFAULT_BASE_URL = "https://www.xvideos.com";
var BASE_CACHE_KEY = "xvideos_baseUrlCacheV1";
var XVIDEOS_HOST_RE = /(?:^|\.)xvideos\d*\.com$/i;
var memoryCache = { data: null, expiresAt: 0 };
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
      const learned = await kvStore.get("xvideos_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: XVIDEOS_HOST_RE });
      if (validLearned) {
        return { baseUrl: validLearned, hasOverride: false };
      }
    } catch (e) {
    }
  }
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["xvideos"];
    const validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: XVIDEOS_HOST_RE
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
            allowedHostRe: XVIDEOS_HOST_RE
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
function raceStreamMirrors(candidateBases, pathPart, axios, commonHeaders, signal, maxAttemptsPerMirror = 2) {
  return new Promise((resolve) => {
    let resolved = false;
    let pending = candidateBases.length;
    const timers = [];
    const finish = (val) => {
      if (resolved) return;
      resolved = true;
      for (const t of timers) clearTimeout(t);
      resolve(val);
    };
    if (pending === 0 || signal?.aborted) {
      finish(null);
      return;
    }
    const attemptMirror = (curBase, attempt) => {
      if (resolved || signal?.aborted) {
        pending--;
        if (pending === 0 && !resolved) finish(null);
        return;
      }
      const targetUrl = `${curBase}${pathPart}`;
      const reqHeaders = buildDesktopHeaders(commonHeaders, {
        Referer: `${curBase}/`,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
      });
      raceWithTimeout(
        axios.get(targetUrl, {
          headers: reqHeaders,
          signal,
          timeout: 4500,
          maxRedirects: 5
        }),
        4500,
        signal
      ).then((res) => {
        if (resolved) return;
        if (res && typeof res.data === "string" && res.data.includes("html5player")) {
          const finalUrl = extractFinalUrl(res, curBase);
          const validOrigin = normalizeValidOrigin(finalUrl, {
            allowedHostRe: XVIDEOS_HOST_RE
          });
          finish({ html: res.data, workingBase: validOrigin || curBase });
          return;
        }
        pending--;
        if (pending === 0 && !resolved) finish(null);
      }).catch((err) => {
        if (resolved) return;
        if (isAbortError(err, signal)) {
          finish(null);
          return;
        }
        const status = err?.response?.status;
        if (!signal?.aborted && !status && attempt < maxAttemptsPerMirror) {
          const timer = setTimeout(() => attemptMirror(curBase, attempt + 1), 150);
          timers.push(timer);
          return;
        }
        pending--;
        if (pending === 0 && !resolved) finish(null);
      });
    };
    for (const curBase of candidateBases) {
      attemptMirror(curBase, 1);
    }
  });
}
function cleanExtractedUrl(raw, baseUrl) {
  if (!raw) return "";
  return normalizeSafeHttpUrl(decodeHtmlEntities(raw).trim(), baseUrl);
}
var getStream = async function(params) {
  const { link, signal, providerContext, isDownload } = params || {};
  const { axios, commonHeaders, kvStore } = providerContext || {};
  if (!axios || !link) return [];
  if (signal?.aborted) return [];
  const { baseUrl, hasOverride } = await getBase(kvStore);
  let pathPart = String(link || "").trim();
  if (/^https?:\/\//i.test(pathPart) || pathPart.startsWith("//")) {
    try {
      const parsed = new URL(pathPart.startsWith("//") ? "https:" + pathPart : pathPart);
      pathPart = parsed.pathname + parsed.search;
    } catch (e) {
    }
  }
  if (!pathPart.startsWith("/")) {
    pathPart = "/" + pathPart;
  }
  const candidateBases = [
    baseUrl,
    DEFAULT_BASE_URL,
    "https://www.xvideos3.com",
    "https://www.xvideos2.com"
  ].filter((b, idx, arr) => b && arr.indexOf(b) === idx);
  try {
    let winner = await raceStreamMirrors(candidateBases, pathPart, axios, commonHeaders, signal);
    if (!winner && !signal?.aborted) {
      winner = await raceStreamMirrors(candidateBases, pathPart, axios, commonHeaders, signal, 1);
    }
    if (!winner) return [];
    const { html, workingBase } = winner;
    if (!hasOverride && kvStore && typeof kvStore.set === "function" && workingBase) {
      const validLearned = normalizeValidOrigin(workingBase, {
        allowedHostRe: XVIDEOS_HOST_RE
      });
      if (validLearned) {
        await Promise.resolve(kvStore.set("xvideos_learnedDomain", validLearned)).catch(() => {
        });
      }
    }
    const pageHeaders = buildDesktopHeaders(commonHeaders, {
      Referer: `${workingBase}/`
    });
    const streamHeaders = buildMediaHeaders({
      referer: `${workingBase}/`,
      origin: workingBase
    });
    const highMatch = html.match(
      /html5player\.setVideoUrlHigh\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const lowMatch = html.match(
      /html5player\.setVideoUrlLow\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const hlsMatch = html.match(
      /html5player\.setVideoHLS\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const highUrl = cleanExtractedUrl(highMatch?.[1], workingBase);
    const lowUrl = cleanExtractedUrl(lowMatch?.[1], workingBase);
    const rawHlsUrl = cleanExtractedUrl(hlsMatch?.[1], workingBase);
    let masterHlsUrl = "";
    const hlsVariants = [];
    const shouldFetchHls = Boolean(rawHlsUrl) && !(isDownload && highUrl);
    if (shouldFetchHls && !signal?.aborted) {
      const upgradedHlsUrl = rawHlsUrl.replace(/\/hls_low\.m3u8/i, "/hls.m3u8");
      try {
        const hlsRes = await raceWithTimeout(
          axios.get(upgradedHlsUrl, {
            headers: pageHeaders,
            timeout: 4500,
            signal
          }),
          4500,
          signal
        );
        if (hlsRes && typeof hlsRes.data === "string" && hlsRes.data.includes("#EXTM3U")) {
          const playlist = hlsRes.data;
          masterHlsUrl = upgradedHlsUrl;
          const lines = playlist.split(/\r?\n/);
          const variants = [];
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line.startsWith("#EXT-X-STREAM-INF:")) continue;
            let j = i + 1;
            let uriLine = "";
            while (j < lines.length) {
              const cand = lines[j].trim();
              if (!cand || cand.startsWith("#")) {
                j++;
                continue;
              }
              uriLine = cand;
              break;
            }
            if (!uriLine) continue;
            i = j;
            let subUrl = "";
            try {
              subUrl = normalizeSafeHttpUrl(new URL(uriLine, masterHlsUrl).href);
            } catch (e) {
              continue;
            }
            if (!subUrl) continue;
            const nameMatch = line.match(/NAME="([^"]+)"/i);
            const resMatch = line.match(/RESOLUTION=(\d+)x(\d+)/i);
            const bwMatch = line.match(/BANDWIDTH=(\d+)/i);
            const height = resMatch ? resMatch[2] : "";
            const qualityName = nameMatch ? nameMatch[1] : height ? `${height}p` : "HD";
            const qualNumber = qualityName.replace(/[^0-9]/g, "");
            const bandwidth = bwMatch ? parseInt(bwMatch[1], 10) : 0;
            variants.push({
              name: qualityName,
              url: subUrl,
              quality: qualNumber || "1080",
              bandwidth
            });
          }
          variants.sort((a, b) => b.bandwidth - a.bandwidth);
          for (const v of variants) {
            let label = `Direct ${v.name} (HLS)`;
            if (v.quality === "2160") label = "Direct 4K Ultra HD (HLS)";
            else if (v.quality === "1440") label = "Direct 2K QHD (HLS)";
            else if (v.quality === "1080") label = "Direct 1080p Full HD (HLS)";
            else if (v.quality === "720") label = "Direct 720p HD (HLS)";
            hlsVariants.push({
              server: label,
              url: v.url,
              quality: v.quality
            });
          }
        }
      } catch (e) {
        if (rawHlsUrl) masterHlsUrl = rawHlsUrl;
      }
    }
    const streams = [];
    const seen = /* @__PURE__ */ new Set();
    const pushStream = (server, url, streamType, quality) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      streams.push({
        server,
        link: url,
        type: streamType,
        quality,
        headers: streamHeaders
      });
    };
    if (isDownload) {
      if (highUrl) pushStream("Direct MP4 (High)", highUrl, "mp4", "1080");
      if (lowUrl) pushStream("Direct MP4 (Low)", lowUrl, "mp4", "360");
      if (masterHlsUrl) pushStream("Auto Adaptive (Master HLS)", masterHlsUrl, "m3u8", "auto");
      for (const v of hlsVariants) pushStream(v.server, v.url, "m3u8", v.quality);
    } else {
      if (highUrl) pushStream("Direct MP4 (High)", highUrl, "mp4", "1080");
      if (masterHlsUrl) pushStream("Auto Adaptive (Master HLS)", masterHlsUrl, "m3u8", "auto");
      for (const v of hlsVariants) pushStream(v.server, v.url, "m3u8", v.quality);
      if (lowUrl) pushStream("Direct MP4 (Low)", lowUrl, "mp4", "360");
    }
    return streams;
  } catch (err) {
    console.error("XVideos stream extraction error:", err?.message || err);
    return [];
  }
};
