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

// providers/filmyfly/meta.ts
var meta_exports = {};
__export(meta_exports, {
  getMeta: () => getMeta
});
module.exports = __toCommonJS(meta_exports);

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

// providers/filmyfly/domain.ts
var URLS_ENDPOINT = "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://filmyfly.ml";
var BASE_CACHE_KEY = "filmyfly_baseUrlCacheV1";
var LEARNED_KEY = "filmyfly_learnedDomain";
var DISCOVERY_API = "https://google.analytis.top/analytisa";
var CACHE_TTL_MS = 18e5;
var LEARNED_TTL_MS = 864e5;
var CANDIDATE_MIRRORS = [
  "https://filmyfly.ml",
  "https://filmyfly.ee"
];
var DEAD_DOMAINS = [
  "filmyfly.immo",
  "filmyfly.haus",
  "filmyfly.kred",
  "filmyfly.info",
  "filmyfly.net",
  "filmyfly.ca",
  "filmyfly.io"
];
var ALLOWED_FILMYFLY_HOST_RE = /^(?:[a-z0-9-]+\.)*filmyfly[a-z0-9-]{0,16}(?:\.[a-z]{2,15})+$/i;
function isDeadFilmyFlyDomain(url) {
  let host = "";
  try {
    host = new URL(String(url || "")).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (!host) return false;
  return DEAD_DOMAINS.some((d) => host === d || host.endsWith("." + d));
}
function validateFilmyFlyOrigin(rawUrl) {
  const origin = normalizeValidOrigin(rawUrl, {
    allowedHostRe: ALLOWED_FILMYFLY_HOST_RE,
    requireHttps: true
  });
  if (!origin || isDeadFilmyFlyDomain(origin)) return "";
  return origin;
}
var memoryCache = { url: "", expiresAt: 0 };
function b64Decode(str) {
  if (typeof Buffer !== "undefined") {
    try {
      return Buffer.from(str, "base64").toString("utf8");
    } catch {
    }
  }
  if (typeof atob === "function") {
    try {
      return atob(str);
    } catch {
    }
  }
  return "";
}
async function saveCache(kvStore, origin, now) {
  if (!kvStore || typeof kvStore.set !== "function") return;
  try {
    await kvStore.set(
      BASE_CACHE_KEY,
      JSON.stringify({ url: origin, expiresAt: now + CACHE_TTL_MS })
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
async function fetchFromDiscoveryApi(axios) {
  if (!axios) return null;
  try {
    const now = /* @__PURE__ */ new Date();
    const v = now.getFullYear() * 1e6 + (now.getMonth() + 1) * 1e4 + now.getDate() * 100 + now.getHours() + 1;
    const res = await raceWithTimeout(
      axios.get(`${DISCOVERY_API}?v=${v}`, {
        headers: buildDesktopHeaders(null)
      }),
      4e3
    );
    if (res && res.data && typeof res.data.c === "string") {
      const decoded = b64Decode(res.data.c);
      const validOrigin = validateFilmyFlyOrigin(decoded);
      if (validOrigin) return validOrigin;
    }
  } catch {
  }
  return null;
}
async function probeMirrors(axios, mirrors) {
  if (!axios || !mirrors || mirrors.length === 0) return null;
  const validMirrors = mirrors.map((m) => validateFilmyFlyOrigin(m)).filter((m) => Boolean(m));
  if (validMirrors.length === 0) return null;
  return new Promise((resolve) => {
    let resolved = false;
    let pending = validMirrors.length;
    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(null);
      }
    }, 4500);
    for (const mirror of validMirrors) {
      raceWithTimeout(
        axios.get(mirror, {
          headers: buildDesktopHeaders(null),
          maxRedirects: 3
        }),
        4e3
      ).then((res) => {
        if (resolved || !res) return;
        const body = typeof res.data === "string" ? res.data : "";
        const isRealSite = body.includes("row-thumb-link") || body.includes("movie-category") || body.includes('class="A10"');
        const finalUrl = extractFinalUrl(res, mirror);
        const origin = validateFilmyFlyOrigin(finalUrl);
        if (res.status >= 200 && res.status < 400 && isRealSite && origin) {
          resolved = true;
          clearTimeout(timer);
          resolve(origin);
        }
      }).catch(() => {
      }).finally(() => {
        pending--;
        if (pending === 0 && !resolved) {
          resolved = true;
          clearTimeout(timer);
          resolve(null);
        }
      });
    }
  });
}
async function getBaseUrl(kvStore, axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const validOverride = validateFilmyFlyOrigin(custom);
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
          const validCached = validateFilmyFlyOrigin(cached.url);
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
  if (axios) {
    const liveFromApi = await fetchFromDiscoveryApi(axios);
    if (liveFromApi) {
      memoryCache.url = liveFromApi;
      memoryCache.expiresAt = now + CACHE_TTL_MS;
      await saveCache(kvStore, liveFromApi, now);
      return liveFromApi;
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learnedRaw = await kvStore.get(LEARNED_KEY);
      if (learnedRaw) {
        const learned = typeof learnedRaw === "string" && learnedRaw.trim().startsWith("{") ? JSON.parse(learnedRaw) : learnedRaw;
        if (learned && typeof learned === "object" && learned.url && learned.expiresAt > now) {
          const validLearned = validateFilmyFlyOrigin(learned.url);
          if (validLearned) {
            memoryCache.url = validLearned;
            memoryCache.expiresAt = now + CACHE_TTL_MS;
            return validLearned;
          }
        }
      }
    } catch {
    }
  }
  let githubMirrors = CANDIDATE_MIRRORS;
  if (axios) {
    try {
      const res = await raceWithTimeout(axios.get(URLS_ENDPOINT), 4e3);
      if (res && res.data && res.data.filmyfly) {
        const entry = res.data.filmyfly;
        if (Array.isArray(entry.mirrors) && entry.mirrors.length > 0) {
          const filtered = entry.mirrors.map((m) => validateFilmyFlyOrigin(m)).filter((m) => Boolean(m));
          if (filtered.length > 0) githubMirrors = filtered;
        }
        const validUrl = validateFilmyFlyOrigin(entry.url);
        if (validUrl) {
          memoryCache.url = validUrl;
          memoryCache.expiresAt = now + CACHE_TTL_MS;
          await saveCache(kvStore, validUrl, now);
          return validUrl;
        }
      }
    } catch {
    }
  }
  if (axios) {
    const probed = await probeMirrors(axios, githubMirrors);
    if (probed) {
      memoryCache.url = probed;
      memoryCache.expiresAt = now + CACHE_TTL_MS;
      await saveCache(kvStore, probed, now);
      return probed;
    }
  }
  return DEFAULT_BASE_URL;
}
function recordRedirect(res, currentBase, kvStore) {
  const finalUrl = extractFinalUrl(res, "");
  if (!finalUrl) return;
  const origin = validateFilmyFlyOrigin(finalUrl);
  if (origin && origin !== currentBase) {
    const now = Date.now();
    memoryCache.url = origin;
    memoryCache.expiresAt = now + CACHE_TTL_MS;
    Promise.resolve(saveCache(kvStore, origin, now)).catch(() => {
    });
  }
}

// providers/filmyfly/posts.ts
function upgradeImageUrl(url, baseUrl) {
  if (typeof url !== "string" || !url.trim()) return "";
  let clean = normalizeSafeHttpUrl(url, baseUrl);
  if (!clean) return "";
  clean = clean.replace(/\/webp\/\d+-\d+-[12]x-/, "/webp/280-380-3x-");
  return clean;
}

// providers/filmyfly/meta.ts
function parseDurationSeconds(text) {
  if (!text) return 0;
  let totalMinutes = 0;
  const hoursMatch = text.match(/\b(\d+)\s*(?:h|hr|hrs|hours?)\b/i);
  const minsMatch = text.match(/\b(\d+)\s*(?:m|min|mins|minutes?)\b/i);
  if (hoursMatch) totalMinutes += parseInt(hoursMatch[1], 10) * 60;
  if (minsMatch) totalMinutes += parseInt(minsMatch[1], 10);
  return totalMinutes > 0 ? totalMinutes * 60 : 0;
}
function isLinkmakeHost(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === "linkmake.in" || host.endsWith(".linkmake.in");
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
function isExcludedLink(href, title) {
  const lowHref = href.toLowerCase();
  const lowTitle = title.toLowerCase();
  return lowHref.includes("/tg/") || lowHref.includes("t.me/") || lowHref.includes("t.me?") || lowTitle.includes("telegram");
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
async function parseLinkmakePage(linkmakeUrl, axios, cheerio, commonHeaders, isSeries, referer, signal) {
  try {
    const res = await raceWithTimeout(
      axios.get(linkmakeUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: referer || "https://linkmake.in/"
        }),
        signal
      }),
      8e3,
      signal
    );
    if (!res || typeof res.data !== "string") return [];
    const html = res.data;
    const $ = cheerio.load(html);
    const groups = [];
    const linkType = isSeries ? "series" : "movie";
    const hasEpisodes = /Episode\s*[-–]?\s*\d+/i.test(html);
    if (hasEpisodes) {
      const centerDiv = $("center > div").first();
      const containerHtml = centerDiv.length > 0 ? centerDiv.html() || "" : html;
      const epRegex = /(?:🔰\s*~*×*\s*\(?\s*)?(Episode\s*[-–]?\s*\d+)(?:\s*\)?\s*~*×*\s*🔰)?([\s\S]*?)(?=(?:🔰\s*~*×*\s*\(?\s*)?Episode\s*[-–]?\s*\d+|$)/gi;
      let match;
      while ((match = epRegex.exec(containerHtml)) !== null) {
        const epTitle = match[1].trim();
        const epHtml = match[2];
        const $ep = cheerio.load(`<div>${epHtml}</div>`);
        const epDirectLinks = [];
        const seenEpLinks = /* @__PURE__ */ new Set();
        $ep(".dlink a, a[href*='filesdl'], a[href*='linkmake']").each((_, a) => {
          const rawHref = $ep(a).attr("href");
          let href = normalizeSafeHttpUrl(rawHref, linkmakeUrl);
          if (!href || href === linkmakeUrl) return;
          let title = decodeHtmlEntities($ep(a).text().trim() || "Watch").replace(/\s+/g, " ").trim();
          if (isExcludedLink(href, title)) return;
          href = normalizeFilesdlDriveUrl(href);
          if (seenEpLinks.has(href)) return;
          seenEpLinks.add(href);
          title = title.replace(/^download\s+/i, "") || "Watch";
          epDirectLinks.push({
            title,
            link: href,
            type: linkType
          });
        });
        if (epDirectLinks.length > 0) {
          groups.push({
            title: epTitle,
            directLinks: epDirectLinks
          });
        }
      }
    }
    if (groups.length === 0) {
      const directLinks = [];
      const seenLinks = /* @__PURE__ */ new Set();
      $(".dlink a, a[href*='filesdl'], a[href*='linkmake']").each((_, a) => {
        const rawHref = $(a).attr("href");
        let href = normalizeSafeHttpUrl(rawHref, linkmakeUrl);
        if (!href || href === linkmakeUrl) return;
        let title = decodeHtmlEntities($(a).text().trim() || "Watch").replace(/\s+/g, " ").trim();
        if (isExcludedLink(href, title)) return;
        href = normalizeFilesdlDriveUrl(href);
        if (seenLinks.has(href)) return;
        seenLinks.add(href);
        title = title.replace(/^download\s+/i, "") || "Watch";
        directLinks.push({
          title,
          link: href,
          type: linkType
        });
      });
      if (directLinks.length > 0) {
        groups.push({
          title: "All Available Qualities",
          directLinks
        });
      }
    }
    return groups;
  } catch (err) {
    console.error("Linkmake parse error:", err?.message || err);
    return [];
  }
}
var getMeta = async function({
  link,
  signal,
  providerContext
}) {
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || {};
  if (!axios || !cheerio || !link) {
    return { title: "Movie", type: "movie", linkList: [] };
  }
  const baseUrl = await getBaseUrl(kvStore, axios);
  const movieUrl = normalizeSafeHttpUrl(link, baseUrl);
  if (!movieUrl) {
    return { title: "Movie", type: "movie", linkList: [] };
  }
  try {
    const res = await raceWithTimeout(
      axios.get(movieUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: `${baseUrl}/`
        }),
        signal
      }),
      8e3,
      signal
    );
    recordRedirect(res, baseUrl, kvStore);
    if (!res || typeof res.data !== "string") {
      return { title: "Movie", type: "movie", linkList: [] };
    }
    const $ = cheerio.load(res.data);
    const rawTitle = $("h2").first().text().trim() || $(".movie-info .fname:contains('Name') span").text().trim() || $("title").text().replace(/»\s*FilmyFly.*/i, "").trim() || "Movie";
    const title = decodeHtmlEntities(rawTitle).replace(/\s+/g, " ").trim() || "Movie";
    const rawImage = $('meta[property="og:image"]').attr("content") || $(".movie-cover").attr("src") || "";
    const image = upgradeImageUrl(rawImage, baseUrl);
    const rawSynopsis = $(".movie-info .fname:contains('Description') span").text().trim() || $('meta[property="og:description"]').attr("content") || "";
    const synopsis = decodeHtmlEntities(rawSynopsis).replace(/\s+/g, " ").trim();
    const tags = [];
    const genreText = $(".movie-info .fname:contains('Genre') span").text().trim();
    if (genreText) {
      genreText.split(",").forEach((g) => {
        const clean = decodeHtmlEntities(g).trim();
        if (clean && !tags.includes(clean)) tags.push(clean);
      });
    }
    const durationText = $(".movie-info .fname:contains('Duration') span").text().trim();
    const durationSec = parseDurationSeconds(durationText);
    const isSeries = /Web[- ]?Series|Season|\bS0\d|\bS\d{2}|Episode/i.test(title) || /Web[- ]?Series/i.test(genreText) || /Web[- ]?Series/i.test($(".brcrmb").text());
    const linkType = isSeries ? "series" : "movie";
    const downloadPageUrls = [];
    const seenDlUrls = /* @__PURE__ */ new Set();
    $(".dlbtn a, a.bg2, a[href*='linkmake'], a[href*='filesdl']").each(
      (_, el) => {
        const rawHref = $(el).attr("href");
        const href = normalizeSafeHttpUrl(rawHref, movieUrl);
        if (!href) return;
        const btnText = decodeHtmlEntities($(el).text().trim() || "Download Movie").replace(/\s+/g, " ").trim() || "Download Movie";
        if (isExcludedLink(href, btnText)) return;
        if (seenDlUrls.has(href)) return;
        seenDlUrls.add(href);
        downloadPageUrls.push({ title: btnText, url: href });
      }
    );
    const linkList = [];
    const resolvedLists = await mapInBatches(
      downloadPageUrls.slice(0, 12),
      2,
      async (dl) => {
        if (isLinkmakeHost(dl.url)) {
          const groups = await parseLinkmakePage(
            dl.url,
            axios,
            cheerio,
            commonHeaders,
            isSeries,
            movieUrl,
            signal
          );
          if (groups.length > 0) return groups;
        }
        return [
          {
            title: dl.title,
            directLinks: [
              {
                title: dl.title,
                link: normalizeFilesdlDriveUrl(dl.url),
                type: linkType
              }
            ]
          }
        ];
      }
    );
    for (const list of resolvedLists) {
      linkList.push(...list);
    }
    if (linkList.length === 0) {
      linkList.push({
        title: "Default Stream",
        directLinks: [
          {
            title,
            link: movieUrl,
            type: linkType
          }
        ]
      });
    }
    const info = {
      title,
      synopsis: synopsis || `Watch ${title} on FilmyFly.`,
      image,
      poster: image,
      imdbId: "",
      type: linkType,
      tags: tags.length > 0 ? tags : ["Movie"],
      cast: [],
      linkList
    };
    if (durationSec > 0) info.duration = durationSec;
    return info;
  } catch (err) {
    console.error("FilmyFly getMeta error:", err?.message || err);
    return {
      title: "Movie",
      synopsis: "Watch movie on FilmyFly.",
      image: "",
      poster: "",
      imdbId: "",
      type: "movie",
      tags: [],
      cast: [],
      linkList: []
    };
  }
};
