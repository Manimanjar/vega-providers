// @vega-provider pornhub
// @vega-version 2.4.12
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
var DEFAULT_BASE_URL = "https://www.pornhub.org";
var BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";
var HTTP_ORIGIN_RE = /^https?:\/\//i;
var memoryCache = { data: null, expiresAt: 0 };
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
    const cachedEntry = memoryCache.data["pornhub"];
    if (cachedEntry && cachedEntry.url && HTTP_ORIGIN_RE.test(String(cachedEntry.url))) {
      return String(cachedEntry.url).trim().replace(/\/+$/, "");
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && HTTP_ORIGIN_RE.test(String(cached.url)) && cached.expiresAt > now) {
          return String(cached.url).trim().replace(/\/+$/, "");
        }
      }
    } catch (e) {
    }
    try {
      const learned = await kvStore.get("pornhub_learnedDomain");
      if (learned && typeof learned === "string" && HTTP_ORIGIN_RE.test(learned.trim())) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {
    }
  }
  return DEFAULT_BASE_URL;
}
function getDistinctMirrors(baseUrl) {
  const list = [baseUrl, DEFAULT_BASE_URL, "https://de.pornhub.com"];
  const out = [];
  for (const item of list) {
    const b = String(item || "").trim().replace(/\/+$/, "");
    if (b && HTTP_ORIGIN_RE.test(b) && out.indexOf(b) === -1) out.push(b);
  }
  return out.slice(0, 2);
}
function extractMediaDefinitions(html) {
  if (typeof html !== "string" || !html) return [];
  const marker = '"mediaDefinitions":';
  const startIdx = html.indexOf(marker);
  if (startIdx === -1) return [];
  const bracketStart = html.indexOf("[", startIdx);
  if (bracketStart === -1) return [];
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
  const qVal = Array.isArray(rawQuality) ? rawQuality[0] : rawQuality;
  const hNum = parseInt(String(rawHeight || ""), 10) || parseInt(String(qVal || ""), 10) || 0;
  const qStr = qVal != null && String(qVal).trim() !== "" && !String(qVal).includes(",") ? String(qVal).replace(/p$/i, "").trim() : hNum > 0 ? String(hNum) : fallback;
  return { quality: qStr, height: hNum };
}
function cleanMediaUrl(raw) {
  const u = String(raw || "").trim().replace(/\\\//g, "/").replace(/&amp;/g, "&");
  if (!u || /^javascript:/i.test(u)) return "";
  if (u.startsWith("//")) return "https:" + u;
  return HTTP_ORIGIN_RE.test(u) ? u : "";
}
var getStream = async function(params) {
  const { link, signal, providerContext, isDownload } = params || {};
  const { axios, commonHeaders, kvStore } = providerContext || {};
  if (!axios || !link) return [];
  if (signal && signal.aborted) return [];
  let hasOverride = false;
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const ov = await kvStore.get("baseUrlOverride");
      if (ov && typeof ov === "string" && HTTP_ORIGIN_RE.test(ov.trim()) && ov.trim().replace(/\/+$/, "") !== DEFAULT_BASE_URL) {
        hasOverride = true;
      }
    } catch (e) {
    }
  }
  const baseUrl = await getBase(kvStore);
  let pathPart = String(link).trim();
  if (HTTP_ORIGIN_RE.test(pathPart) || pathPart.startsWith("//")) {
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
  let defs = [];
  let effectiveOrigin = baseUrl;
  for (const curBase of candidateBases) {
    if (signal && signal.aborted) return [];
    const targetUrl = `${curBase}${pathPart}`;
    let gotNotFound = false;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal && signal.aborted) return [];
      try {
        const res = await axios.get(targetUrl, {
          headers: {
            ...commonHeaders || {},
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            "Sec-CH-UA": '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
            "Sec-CH-UA-Mobile": "?0",
            "Sec-CH-UA-Platform": '"Windows"',
            Referer: `${curBase}/`,
            Cookie: "platform=pc; bs=0"
          },
          signal,
          timeout: 6e3,
          maxRedirects: 5
        });
        effectiveOrigin = curBase;
        if (res && res.request && res.request.responseURL) {
          try {
            const origin = new URL(res.request.responseURL).origin.replace(/\/+$/, "");
            if (origin && HTTP_ORIGIN_RE.test(origin)) {
              effectiveOrigin = origin;
              if (!hasOverride && kvStore && typeof kvStore.set === "function") {
                Promise.resolve(kvStore.set("pornhub_learnedDomain", origin)).catch(() => {
                });
              }
            }
          } catch (e) {
          }
        }
        const html = res && typeof res.data === "string" ? res.data : "";
        const found = extractMediaDefinitions(html);
        if (found.length > 0) {
          defs = found;
          break;
        }
        break;
      } catch (err) {
        if (signal && signal.aborted) return [];
        const status = err && err.response && err.response.status;
        if (status === 404 || status === 410) {
          gotNotFound = true;
          break;
        }
        if ((!status || status >= 500 || status === 429) && attempt === 0) {
          await new Promise((r) => setTimeout(r, status === 429 ? 500 : 250));
          continue;
        }
        break;
      }
    }
    if (defs.length > 0 || gotNotFound) break;
  }
  if (defs.length === 0) return [];
  const streamHeaders = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Referer: `${effectiveOrigin}/`,
    Origin: effectiveOrigin
  };
  const streams = [];
  const seen = /* @__PURE__ */ new Set();
  const hlsDefs = defs.filter((d) => d && d.format === "hls" && d.videoUrl).map((d) => {
    const q = normalizeQuality(d.quality, d.height, "1080");
    return { quality: q.quality, height: q.height, url: cleanMediaUrl(d.videoUrl) };
  }).filter((v) => !!v.url).sort((a, b) => b.height - a.height);
  const mp4Defs = defs.filter((d) => d && d.format === "mp4" && d.videoUrl && !String(d.videoUrl).includes("/video/get_media")).map((d) => {
    const q = normalizeQuality(d.quality, d.height, "720");
    return { quality: q.quality, height: q.height, url: cleanMediaUrl(d.videoUrl) };
  }).filter((v) => !!v.url).sort((a, b) => b.height - a.height);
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
    mp4Defs.forEach((v) => pushStream(`Direct MP4 ${v.quality}p`, v.url, "mp4", v.quality));
    hlsDefs.forEach((v) => pushStream(`HLS ${v.quality}p`, v.url, "m3u8", v.quality));
  } else {
    hlsDefs.forEach((v) => pushStream(`HLS ${v.quality}p`, v.url, "m3u8", v.quality));
    mp4Defs.forEach((v) => pushStream(`Direct MP4 ${v.quality}p`, v.url, "mp4", v.quality));
  }
  return streams;
};
