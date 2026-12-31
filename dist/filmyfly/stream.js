// @vega-provider filmyfly
// @vega-version 1.0.5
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

// providers/filmyfly/stream.ts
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

// providers/filmyfly/stream.ts
var MAX_RECURSION_DEPTH = 3;
function extractQuality(str) {
  if (/\b(?:2160p?|4k|uhd)\b/i.test(str)) return "2160";
  if (/\b(?:1080p?|fhd)\b/i.test(str)) return "1080";
  if (/\b(?:720p?)\b/i.test(str)) return "720";
  if (/\b(?:480p?|sd)\b/i.test(str)) return "480";
  if (/\bhd\b/i.test(str)) return "720";
  return "auto";
}
function qualityLabel(q) {
  return q && q !== "auto" ? `${q}p` : "HD";
}
function qualityRank(q) {
  if (q === "2160") return 4;
  if (q === "1080") return 3;
  if (q === "720") return 2;
  if (q === "480") return 1;
  return 0;
}
function detectStreamType(url) {
  const clean = String(url || "").split("#")[0].split("?")[0].toLowerCase();
  if (clean.endsWith(".m3u8") || /\.m3u8(?:\b|[/?&#])/i.test(url)) return "m3u8";
  if (clean.endsWith(".mkv") || /\.mkv(?:\b|[/?&#])/i.test(url)) return "mkv";
  return "mp4";
}
function isFilesdlHost(rawUrl) {
  try {
    return new URL(rawUrl).hostname.toLowerCase().includes("filesdl");
  } catch {
    return false;
  }
}
function isLinkmakeHost(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === "linkmake.in" || host.endsWith(".linkmake.in");
  } catch {
    return false;
  }
}
function isCloudOrDrivePath(rawUrl) {
  try {
    const path = new URL(rawUrl).pathname;
    return /(?:^|\/)(?:cloud|drive)\/[A-Za-z0-9_-]+/.test(path);
  } catch {
    return false;
  }
}
function normalizeFilesdlDriveUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.toLowerCase().includes("filesdl") && parsed.pathname.includes("/drive/")) {
      parsed.pathname = parsed.pathname.replace("/drive/", "/cloud/");
      return parsed.href;
    }
  } catch {
  }
  return rawUrl;
}
function isExcludedLink(href, text = "") {
  const lowHref = href.toLowerCase();
  const lowText = text.toLowerCase();
  return lowHref.includes("/tg/") || lowHref.includes("t.me/") || lowHref.includes("t.me?") || lowText.includes("telegram");
}
function sortStreams(streams, isDownload) {
  streams.sort((a, b) => {
    if (isDownload) {
      const aDirect = a.type === "mp4" || a.type === "mkv" ? 1 : 0;
      const bDirect = b.type === "mp4" || b.type === "mkv" ? 1 : 0;
      if (aDirect !== bDirect) return bDirect - aDirect;
    }
    return qualityRank(b.quality) - qualityRank(a.quality);
  });
  return streams;
}
async function mapInBatches(items, batchSize, fn) {
  const results = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchRes = await Promise.all(batch.map((item) => fn(item)));
    results.push(...batchRes);
  }
  return results;
}
async function extractFromFilesdl(filesdlUrl, axios, cheerio, commonHeaders, signal) {
  const streams = [];
  const seen = /* @__PURE__ */ new Set();
  const targetUrl = normalizeFilesdlDriveUrl(filesdlUrl);
  try {
    const res = await raceWithTimeout(
      axios.get(targetUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: "https://linkmake.in/"
        }),
        signal
      }),
      8e3,
      signal
    );
    if (!res || typeof res.data !== "string") return streams;
    const html = res.data;
    const $ = cheerio.load(html);
    const titleText = decodeHtmlEntities($(".title").first().text().trim() || "");
    const q = extractQuality(titleText);
    const qLabel = qualityLabel(q);
    const directCandidates = [];
    const seenCandidates = /* @__PURE__ */ new Set();
    $(
      "a.download-link, a#autoDlBtn, a[href*='reesdesh.shop'], a[href*='zdownload.php'], a[href*='fffast']"
    ).each((_, el) => {
      const rawHref = decodeHtmlEntities($(el).attr("href") || "");
      const href = normalizeSafeHttpUrl(rawHref, targetUrl);
      const text = decodeHtmlEntities($(el).text().trim() || "");
      if (!href || isExcludedLink(href, text) || seenCandidates.has(href)) return;
      seenCandidates.add(href);
      directCandidates.push({ href, text });
    });
    for (const cand of directCandidates) {
      const isRedirector = /zdownload\.php|fffast/i.test(cand.href);
      const itemQ = extractQuality(cand.text) !== "auto" ? extractQuality(cand.text) : q;
      const itemQLabel = qualityLabel(itemQ);
      if (isRedirector) {
        try {
          const redRes = await raceWithTimeout(
            axios.get(cand.href, {
              headers: buildDesktopHeaders(commonHeaders, {
                Referer: targetUrl
              }),
              maxRedirects: 0,
              validateStatus: (s) => s >= 200 && s < 400,
              signal
            }),
            4e3,
            signal
          );
          const rawLocation = redRes && redRes.headers ? redRes.headers.location ?? redRes.headers.Location : void 0;
          const locStr = Array.isArray(rawLocation) ? rawLocation[0] : rawLocation;
          const safeLocation = normalizeSafeHttpUrl(locStr, cand.href);
          if (safeLocation && !seen.has(safeLocation)) {
            seen.add(safeLocation);
            streams.push({
              server: `Google Direct Fast Stream (10Gbps) [${itemQLabel}]`,
              link: safeLocation,
              type: detectStreamType(safeLocation),
              quality: itemQ,
              headers: buildMediaHeaders()
            });
            continue;
          }
        } catch {
        }
        if (!seen.has(cand.href)) {
          seen.add(cand.href);
          streams.push({
            server: `Fast Direct Stream (10Gbps) [${itemQLabel}]`,
            link: cand.href,
            type: detectStreamType(cand.href),
            quality: itemQ,
            headers: buildMediaHeaders({ referer: targetUrl })
          });
        }
      } else if (!seen.has(cand.href)) {
        seen.add(cand.href);
        streams.push({
          server: `Cloud Direct Fast Stream [${itemQLabel}]`,
          link: cand.href,
          type: detectStreamType(cand.href),
          quality: itemQ,
          headers: buildMediaHeaders({ referer: targetUrl })
        });
      }
    }
    $("a[href*='.r2.dev']").each((_, el) => {
      const rawHref = decodeHtmlEntities($(el).attr("href") || "");
      const href = normalizeSafeHttpUrl(rawHref, targetUrl);
      const text = decodeHtmlEntities($(el).text().trim() || titleText);
      if (!href || isExcludedLink(href, text)) return;
      if (!seen.has(href)) {
        seen.add(href);
        const itemQ = extractQuality(text) !== "auto" ? extractQuality(text) : q;
        streams.push({
          server: `Cloud Direct (High Speed) [${qualityLabel(itemQ)}]`,
          link: href,
          type: detectStreamType(href),
          quality: itemQ,
          headers: buildMediaHeaders({ referer: targetUrl })
        });
      }
    });
    $(
      "a[href*='pixeldrain.com/u/'], a[href*='pixeldrain.dev/u/'], a[href*='iwebp.store/u/'], a[href*='iwebp.top/u/']"
    ).each((_, el) => {
      const rawHref = decodeHtmlEntities($(el).attr("href") || "");
      const href = normalizeSafeHttpUrl(rawHref, targetUrl);
      if (!href) return;
      const match = href.match(/\/u\/([a-zA-Z0-9]+)/);
      if (match) {
        const pid = match[1];
        if (pid.toLowerCase() === "bigxxx") return;
        const streamUrl = `https://pixeldrain.com/api/file/${pid}`;
        if (!seen.has(streamUrl)) {
          seen.add(streamUrl);
          streams.push({
            server: `Pixeldrain Fast Stream [${qLabel}]`,
            link: streamUrl,
            type: "mp4",
            quality: q,
            headers: buildMediaHeaders()
          });
        }
      }
    });
    if (streams.length === 0) {
      const mediaRe = /https?:\/\/[^"'\s<>);,\\]+\.(?:mp4|mkv|m3u8)(?!\.(?:jpe?g|png|webp|gif|html?|svg|ico)\b)(?:\?[^"'\s<>);,\\]*)?/gi;
      let m;
      while ((m = mediaRe.exec(html)) !== null) {
        const raw = decodeHtmlEntities(m[0]);
        const u = normalizeSafeHttpUrl(raw, targetUrl);
        if (!u || seen.has(u)) continue;
        seen.add(u);
        const sType = detectStreamType(u);
        const itemQ = extractQuality(u) !== "auto" ? extractQuality(u) : q;
        streams.push({
          server: sType === "m3u8" ? `Direct HLS Stream [${qualityLabel(itemQ)}]` : `Direct Video Stream [${qualityLabel(itemQ)}]`,
          link: u,
          type: sType,
          quality: itemQ,
          headers: buildMediaHeaders({ referer: targetUrl })
        });
      }
    }
  } catch (err) {
    console.error("FilesDL parse error:", err?.message || err);
  }
  return streams;
}
async function resolveStream(link, type, signal, providerContext, isDownload, depth, visited) {
  const { axios, cheerio, commonHeaders } = providerContext || {};
  if (!axios || !cheerio || !link) return [];
  if (depth > MAX_RECURSION_DEPTH) return [];
  const safeLink = normalizeSafeHttpUrl(link);
  if (!safeLink || isExcludedLink(safeLink)) return [];
  const cleanLink = normalizeFilesdlDriveUrl(safeLink);
  if (visited.has(cleanLink)) return [];
  visited.add(cleanLink);
  if (/\.(m3u8|mp4|mkv)(\?|$)/i.test(cleanLink)) {
    return [
      {
        server: "Direct Stream",
        link: cleanLink,
        type: detectStreamType(cleanLink),
        quality: extractQuality(cleanLink),
        headers: buildMediaHeaders()
      }
    ];
  }
  if (isFilesdlHost(cleanLink) || isCloudOrDrivePath(cleanLink)) {
    const streams = await extractFromFilesdl(cleanLink, axios, cheerio, commonHeaders, signal);
    return sortStreams(streams, isDownload);
  }
  if (isLinkmakeHost(cleanLink)) {
    try {
      const res = await raceWithTimeout(
        axios.get(cleanLink, {
          headers: buildDesktopHeaders(commonHeaders),
          signal
        }),
        8e3,
        signal
      );
      if (!res || typeof res.data !== "string") return [];
      const $ = cheerio.load(res.data);
      const filesdlEntries = [];
      const seenFurls = /* @__PURE__ */ new Set();
      $(".dlink a, a[href*='filesdl']").each((_, a) => {
        const rawHref = decodeHtmlEntities($(a).attr("href") || "");
        let href = normalizeSafeHttpUrl(rawHref, cleanLink);
        const text = decodeHtmlEntities($(a).text().trim() || "");
        if (!href || isExcludedLink(href, text)) return;
        href = normalizeFilesdlDriveUrl(href);
        if (!seenFurls.has(href)) {
          seenFurls.add(href);
          const q = extractQuality(`${text} ${href}`);
          filesdlEntries.push({ url: href, rank: qualityRank(q) });
        }
      });
      filesdlEntries.sort((a, b) => b.rank - a.rank);
      const topUrls = filesdlEntries.slice(0, 10).map((e) => e.url);
      const batchResults = await mapInBatches(
        topUrls,
        2,
        (furl) => extractFromFilesdl(furl, axios, cheerio, commonHeaders, signal).catch(() => [])
      );
      const allStreams = [];
      const seenLinks = /* @__PURE__ */ new Set();
      for (const list of batchResults) {
        for (const s of list) {
          if (s.link && !seenLinks.has(s.link)) {
            seenLinks.add(s.link);
            allStreams.push(s);
          }
        }
      }
      return sortStreams(allStreams, isDownload);
    } catch {
      return [];
    }
  }
  try {
    const res = await raceWithTimeout(
      axios.get(cleanLink, {
        headers: buildDesktopHeaders(commonHeaders),
        signal
      }),
      8e3,
      signal
    );
    if (!res || typeof res.data !== "string") return [];
    const $ = cheerio.load(res.data);
    let nextHref = "";
    $(".dlbtn a, a.bg2, a[href*='linkmake'], a[href*='filesdl']").each((_, el) => {
      if (nextHref) return;
      const rawHref = decodeHtmlEntities($(el).attr("href") || "");
      const text = decodeHtmlEntities($(el).text().trim() || "");
      const candidate = normalizeSafeHttpUrl(rawHref, cleanLink);
      if (!candidate || isExcludedLink(candidate, text)) return;
      const normalized = normalizeFilesdlDriveUrl(candidate);
      if (normalized !== cleanLink && !visited.has(normalized)) {
        nextHref = normalized;
      }
    });
    if (nextHref) {
      return resolveStream(
        nextHref,
        type,
        signal,
        providerContext,
        isDownload,
        depth + 1,
        visited
      );
    }
  } catch {
  }
  return [];
}
var getStream = async function({
  link,
  type,
  signal,
  providerContext,
  isDownload
}) {
  return resolveStream(
    link,
    type,
    signal,
    providerContext,
    Boolean(isDownload),
    0,
    /* @__PURE__ */ new Set()
  );
};
