// @vega-provider xvideos
// @vega-version 2.4.19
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
var DEFAULT_BASE_URL = "https://www.xvideos.com";
var BASE_CACHE_KEY = "xvideos_baseUrlCacheV1";
var memoryCache = { data: null, expiresAt: 0 };
async function getBase(kvStore, axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const cleanCustom = custom.trim().replace(/\/+$/, "");
        if (/^https?:\/\//i.test(cleanCustom) && cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {
    }
  }
  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["xvideos"];
    if (cachedEntry && cachedEntry.url) {
      return cachedEntry.url.replace(/\/+$/, "");
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          return String(cached.url).replace(/\/+$/, "");
        }
      }
    } catch (e) {
    }
    try {
      const learned = await kvStore.get("xvideos_learnedDomain");
      if (learned && typeof learned === "string" && learned.startsWith("http")) {
        return learned.replace(/\/+$/, "");
      }
    } catch (e) {
    }
  }
  return DEFAULT_BASE_URL;
}
function raceStreamMirrors(candidateBases, pathPart, axios, commonHeaders, ua, signal, maxAttemptsPerMirror = 2) {
  return new Promise((resolve) => {
    let resolved = false;
    let pending = candidateBases.length;
    if (pending === 0) {
      resolve(null);
      return;
    }
    const attemptMirror = (curBase, attempt) => {
      if (resolved || signal?.aborted) {
        pending--;
        if (pending === 0 && !resolved) resolve(null);
        return;
      }
      const targetUrl = `${curBase}${pathPart}`;
      axios.get(targetUrl, {
        headers: {
          ...commonHeaders,
          Referer: `${curBase}/`,
          "User-Agent": ua
        },
        signal,
        timeout: 4500,
        maxRedirects: 5
      }).then((res) => {
        if (resolved) return;
        if (typeof res.data === "string" && res.data.includes("html5player.setVideo")) {
          resolved = true;
          const finalUrl = res.request?.responseURL || res.request?.res?.responseUrl || targetUrl;
          const hostMatch = String(finalUrl).match(/^https?:\/\/[^\/]+/);
          resolve({ html: res.data, workingBase: hostMatch ? hostMatch[0] : curBase });
          return;
        }
        pending--;
        if (pending === 0 && !resolved) resolve(null);
      }).catch((err) => {
        if (resolved) return;
        const status = err?.response?.status;
        if (!signal?.aborted && !status && attempt < maxAttemptsPerMirror) {
          setTimeout(() => attemptMirror(curBase, attempt + 1), 100);
          return;
        }
        pending--;
        if (pending === 0 && !resolved) resolve(null);
      });
    };
    for (const curBase of candidateBases) {
      attemptMirror(curBase, 1);
    }
  });
}
var getStream = async function(params) {
  const { link, signal, providerContext, isDownload } = params || {};
  const { axios, commonHeaders, kvStore } = providerContext || {};
  if (!axios || !link) return [];
  const baseUrl = await getBase(kvStore, axios);
  let pathPart = link || "";
  if (pathPart.startsWith("http")) {
    try {
      const parsed = new URL(pathPart);
      pathPart = parsed.pathname + parsed.search;
    } catch (e) {
    }
  }
  if (!pathPart.startsWith("/")) {
    pathPart = "/" + pathPart;
  }
  pathPart = pathPart.replace(/\/THUMBNUM\//gi, "/0/");
  const candidateBases = [
    baseUrl,
    "https://www.xvideos.com",
    "https://www.xvideos3.com",
    "https://www.xvideos2.com"
  ].filter((b, idx, arr) => b && arr.indexOf(b) === idx);
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
  const streamHeaders = {
    "User-Agent": ua
  };
  try {
    let winner = await raceStreamMirrors(candidateBases, pathPart, axios, commonHeaders, ua, signal);
    if (!winner) {
      winner = await raceStreamMirrors(candidateBases, pathPart, axios, commonHeaders, ua, signal);
    }
    if (!winner) return [];
    const { html, workingBase } = winner;
    if (kvStore && typeof kvStore.set === "function" && workingBase) {
      try {
        Promise.resolve(kvStore.set("xvideos_learnedDomain", workingBase)).catch(() => {
        });
      } catch (e) {
      }
    }
    const pageHeaders = {
      ...commonHeaders,
      Referer: `${workingBase}/`,
      "User-Agent": ua
    };
    const streams = [];
    const highMatch = html.match(
      /html5player\.setVideoUrlHigh\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const lowMatch = html.match(
      /html5player\.setVideoUrlLow\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const hlsMatch = html.match(
      /html5player\.setVideoHLS\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    let masterHlsUrl = "";
    const hlsVariants = [];
    if (hlsMatch && hlsMatch[1]) {
      const rawHlsUrl = hlsMatch[1];
      const upgradedHlsUrl = rawHlsUrl.replace(/\/hls_low\.m3u8/i, "/hls.m3u8");
      let playlist = null;
      for (const tryUrl of [upgradedHlsUrl, rawHlsUrl].filter((u, i, a) => u && a.indexOf(u) === i)) {
        if (signal?.aborted) break;
        try {
          const hlsRes = await axios.get(tryUrl, {
            headers: pageHeaders,
            timeout: 5e3,
            signal
          });
          if (typeof hlsRes.data === "string" && hlsRes.data.includes("#EXTM3U")) {
            playlist = hlsRes.data;
            masterHlsUrl = tryUrl;
            break;
          }
        } catch (e) {
        }
      }
      if (playlist) {
        const baseUrlDir = masterHlsUrl.substring(
          0,
          masterHlsUrl.lastIndexOf("/") + 1
        );
        const lines = playlist.split(/\r?\n/);
        const variants = [];
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (line.startsWith("#EXT-X-STREAM-INF:")) {
            let nextIdx = i + 1;
            while (nextIdx < lines.length && !lines[nextIdx].trim()) nextIdx++;
            const nextLine = lines[nextIdx]?.trim();
            if (nextLine && !nextLine.startsWith("#")) {
              const subUrl = nextLine.startsWith("http") ? nextLine : `${baseUrlDir}${nextLine}`;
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
          }
        }
        variants.sort((a, b) => b.bandwidth - a.bandwidth);
        for (const v of variants) {
          let label = `Direct ${v.name} (HLS Full Bitrate)`;
          if (v.quality === "2160") label = "Direct 4K Ultra HD (HLS)";
          else if (v.quality === "1440") label = "Direct 2K QHD (HLS)";
          else if (v.quality === "1080") label = "Direct 1080p Full HD (HLS)";
          else if (v.quality === "720") label = "Direct 720p HD (HLS)";
          hlsVariants.push({
            server: label,
            link: v.url,
            type: "m3u8",
            quality: v.quality,
            headers: streamHeaders
          });
        }
      }
    }
    const cleanHighUrl = highMatch && highMatch[1] ? highMatch[1].replace(/&amp;/g, "&") : "";
    const cleanLowUrl = lowMatch && lowMatch[1] ? lowMatch[1].replace(/&amp;/g, "&") : "";
    const highQual = hlsVariants[0] && hlsVariants[0].quality || (cleanHighUrl.match(/(\d{3,4})p/i) || [])[1] || "720";
    const highLabel = `Direct MP4 (${highQual}p High)`;
    if (isDownload) {
      if (cleanHighUrl) {
        streams.push({
          server: highLabel,
          link: cleanHighUrl,
          type: "mp4",
          quality: highQual,
          headers: streamHeaders
        });
      }
      if (cleanLowUrl) {
        streams.push({
          server: "Direct MP4 (Low)",
          link: cleanLowUrl,
          type: "mp4",
          quality: "360",
          headers: streamHeaders
        });
      }
      if (masterHlsUrl) {
        streams.push({
          server: "Auto Adaptive (Master HLS - High Speed)",
          link: masterHlsUrl,
          type: "m3u8",
          quality: "auto",
          headers: streamHeaders
        });
      }
      streams.push(...hlsVariants);
    } else {
      if (masterHlsUrl) {
        streams.push({
          server: "Auto Adaptive (Master HLS - High Speed)",
          link: masterHlsUrl,
          type: "m3u8",
          quality: "auto",
          headers: streamHeaders
        });
      }
      if (cleanHighUrl) {
        streams.push({
          server: highLabel,
          link: cleanHighUrl,
          type: "mp4",
          quality: highQual,
          headers: streamHeaders
        });
      }
      streams.push(...hlsVariants);
      if (cleanLowUrl) {
        streams.push({
          server: "Direct MP4 (Low)",
          link: cleanLowUrl,
          type: "mp4",
          quality: "360",
          headers: streamHeaders
        });
      }
    }
    return streams;
  } catch (err) {
    console.error("XVideos stream extraction error:", err?.message || err);
    return [];
  }
};
