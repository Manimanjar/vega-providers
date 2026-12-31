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

// providers/filmyfly/posts.ts
var posts_exports = {};
__export(posts_exports, {
  getPosts: () => getPosts,
  getSearchPosts: () => getSearchPosts,
  upgradeImageUrl: () => upgradeImageUrl
});
module.exports = __toCommonJS(posts_exports);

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
var SEARCH_API_ENDPOINT = "https://webfind.filmyflydla.space";
function extractYearOrQuality(title) {
  if (!title) return "";
  const yearMatch = title.match(/\b(20[0-2]\d|19[89]\d)\b/);
  const qualMatch = title.match(/\b(2160p|1080p|720p|480p|4K|HD|HEVC|WEB-DL|BluRay|HQCam)\b/i);
  if (yearMatch && qualMatch) return `${yearMatch[1]} \u2022 ${qualMatch[1].toUpperCase()}`;
  if (yearMatch) return yearMatch[1];
  if (qualMatch) return qualMatch[1].toUpperCase();
  return "";
}
function slug(title) {
  const s = String(title || "").replace(/[()]/g, "").replace(/[^A-Za-z0-9 ]/g, "").replace(/\s+/g, "-").replace(/^-+|-+$/g, "");
  return s !== "" ? s : "item";
}
function upgradeImageUrl(url, baseUrl) {
  if (typeof url !== "string" || !url.trim()) return "";
  let clean = normalizeSafeHttpUrl(url, baseUrl);
  if (!clean) return "";
  clean = clean.replace(/\/webp\/\d+-\d+-[12]x-/, "/webp/280-380-3x-");
  return clean;
}
function pickImageAttr(imgEl) {
  const candidates = [
    imgEl.attr("data-src"),
    imgEl.attr("data-lazy-src"),
    imgEl.attr("src")
  ];
  for (const c of candidates) {
    if (typeof c === "string") {
      const trimmed = c.trim();
      if (trimmed && !trimmed.toLowerCase().startsWith("data:")) {
        return trimmed;
      }
    }
  }
  return "";
}
function parseCards($, containerSelectorOrEl, baseUrl, seen = /* @__PURE__ */ new Set()) {
  const posts = [];
  $(containerSelectorOrEl).each((_, el) => {
    const $el = $(el);
    const linkEl = $el.find("a.row-thumb-link").first();
    const titleLinkEl = $el.find("a[href*='/movie/']").last();
    const rawLink = linkEl.attr("href") || titleLinkEl.attr("href") || "";
    const link = normalizeSafeHttpUrl(rawLink, baseUrl);
    if (!link) return;
    if (seen.has(link)) return;
    seen.add(link);
    const imgEl = $el.find("img.row-thumb, img").first();
    const image = upgradeImageUrl(pickImageAttr(imgEl), baseUrl);
    const rawTitle = $el.find(".row-title").first().text().trim() || imgEl.attr("alt") || titleLinkEl.text().trim() || "Untitled";
    const title = decodeHtmlEntities(rawTitle).replace(/\s+/g, " ").trim() || "Untitled";
    const rawTag = $el.find(".row-badge").first().text().trim();
    const tag = rawTag ? decodeHtmlEntities(rawTag).trim() : void 0;
    const cornerTag = extractYearOrQuality(title) || void 0;
    posts.push({
      title,
      link,
      image,
      tag,
      cornerTag
    });
  });
  return posts;
}
var getPosts = async function({
  filter,
  page,
  signal,
  providerContext
}) {
  if (!providerContext || !providerContext.axios || !providerContext.cheerio) {
    return [];
  }
  const { axios, cheerio, commonHeaders, kvStore } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const curPage = Math.max(1, Math.floor(Number(page)) || 1);
  if (filter && filter.startsWith("genre:")) {
    const genre = filter.replace("genre:", "").trim();
    return getSearchPosts({
      searchQuery: genre,
      page: curPage,
      signal,
      providerContext
    });
  }
  let targetUrl = `${baseUrl}/`;
  const isTrending = filter === "trending";
  if (isTrending) {
    if (curPage > 1) return [];
    targetUrl = `${baseUrl}/`;
  } else if (!filter || filter === "latest") {
    targetUrl = curPage > 1 ? `${baseUrl}/?page=${curPage}` : `${baseUrl}/`;
  } else if (filter.startsWith("/")) {
    const sep = filter.includes("?") ? "&" : "?";
    targetUrl = curPage > 1 ? `${baseUrl}${filter}${sep}page=${curPage}` : `${baseUrl}${filter}`;
  } else {
    const sep = filter.includes("?") ? "&" : "?";
    targetUrl = curPage > 1 ? `${baseUrl}/${filter}${sep}page=${curPage}` : `${baseUrl}/${filter}`;
  }
  try {
    const res = await raceWithTimeout(
      axios.get(targetUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: `${baseUrl}/`
        }),
        signal
      }),
      8e3,
      signal
    );
    recordRedirect(res, baseUrl, kvStore);
    if (!res || typeof res.data !== "string") return [];
    const $ = cheerio.load(res.data);
    if (isTrending) {
      const trendingCards = [];
      const seen = /* @__PURE__ */ new Set();
      let inTrending = false;
      $("main > *").each((_, el) => {
        const text = $(el).text();
        if (text.includes("Trending Movies & Web Series")) {
          inTrending = true;
          return;
        }
        if (text.includes("Latest Movies") || text.includes("Select Category")) {
          inTrending = false;
          return;
        }
        if (inTrending && $(el).hasClass("A10")) {
          const parsed = parseCards($, el, baseUrl, seen);
          if (parsed.length > 0) trendingCards.push(...parsed);
        }
      });
      if (trendingCards.length > 0) return trendingCards;
    }
    return parseCards($, ".A10", baseUrl);
  } catch (err) {
    console.error("FilmyFly getPosts error:", err?.message || err);
    return [];
  }
};
var getSearchPosts = async function({
  searchQuery,
  page,
  signal,
  providerContext
}) {
  if (!providerContext || !providerContext.axios || !providerContext.cheerio) {
    return [];
  }
  const { axios, cheerio, commonHeaders, kvStore } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const curPage = Math.max(1, Math.floor(Number(page)) || 1);
  const query = String(searchQuery || "").trim();
  if (!query) return [];
  try {
    const apiUrl = `${SEARCH_API_ENDPOINT}/search?q=${encodeURIComponent(
      query
    )}&page=${curPage}&per_page=20`;
    const res = await raceWithTimeout(
      axios.get(apiUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Accept: "application/json",
          Referer: `${baseUrl}/`
        }),
        signal
      }),
      8e3,
      signal
    );
    if (res && res.data && Array.isArray(res.data.results)) {
      const posts = [];
      const seen = /* @__PURE__ */ new Set();
      for (const item of res.data.results) {
        if (!item || typeof item.filmyfly !== "string" && typeof item.filmyfly !== "number") {
          continue;
        }
        const idPart = String(item.filmyfly).trim();
        if (!idPart) continue;
        const title = decodeHtmlEntities(item.title || "Untitled").replace(/\s+/g, " ").trim() || "Untitled";
        const itemSlug = slug(title);
        const rawLink = `${baseUrl}/movie/${encodeURIComponent(idPart)}/${encodeURIComponent(itemSlug)}.html`;
        const link = normalizeSafeHttpUrl(rawLink, baseUrl);
        if (!link || seen.has(link)) continue;
        seen.add(link);
        const image = upgradeImageUrl(item.poster, baseUrl);
        posts.push({
          title,
          link,
          image,
          tag: item.foldern ? decodeHtmlEntities(String(item.foldern)).trim() : void 0,
          cornerTag: extractYearOrQuality(title) || void 0
        });
      }
      return posts;
    }
  } catch (apiErr) {
  }
  try {
    const searchUrl = `${baseUrl}/search.html?search=${encodeURIComponent(
      query
    )}&page=${curPage}`;
    const res = await raceWithTimeout(
      axios.get(searchUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: `${baseUrl}/`
        }),
        signal
      }),
      8e3,
      signal
    );
    recordRedirect(res, baseUrl, kvStore);
    if (!res || typeof res.data !== "string") return [];
    const $ = cheerio.load(res.data);
    return parseCards($, ".A10", baseUrl);
  } catch (err) {
    console.error("FilmyFly search fallback error:", err?.message || err);
    return [];
  }
};
