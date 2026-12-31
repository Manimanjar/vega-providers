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

// providers/xhamster/meta.ts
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

// providers/xhamster/domain.ts
var DEFAULT_BASE_URL = "https://xhamster.com";
var BASE_CACHE_KEY = "xhamster_baseUrlCacheV1";
var LEARNED_KEY = "xhamster_learnedDomain";
var ALLOWED_XH_HOST_RE = /(?:^|\.)xhamster\d*\.(?:com|desi)$/i;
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
async function recordRedirect(kvStore, requestedUrl, finalUrl) {
  if (!requestedUrl || !finalUrl || requestedUrl === finalUrl) return;
  try {
    const origOrigin = validateXHamsterDesktopOrigin(requestedUrl);
    const finalOrigin = validateXHamsterDesktopOrigin(finalUrl);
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

// providers/xhamster/meta.ts
var MAX_META_ATTEMPTS = 2;
var META_TIMEOUT_MS = 8e3;
function normalizeCookie(raw) {
  return String(raw || "").replace(/^cookie\s*:\s*/i, "").replace(/[\r\n\t]+/g, " ").trim();
}
function parseViews(raw) {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, Math.floor(raw));
  }
  if (typeof raw === "string") {
    const cleaned = raw.replace(/,/g, "").trim();
    const n = parseInt(cleaned, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }
  return 0;
}
function parseInitials(html) {
  if (!html) return null;
  const m = html.match(/window\.initials\s*=\s*\{/);
  if (!m || m.index === void 0) return null;
  const start = m.index + m[0].length - 1;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(start, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}
function isNonRetryableStatus(err) {
  const status = err && err.response && err.response.status;
  return status === 403 || status === 404 || status === 429;
}
function abortableSleep(ms, signal) {
  if (signal && signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      if (signal && typeof signal.removeEventListener === "function") {
        signal.removeEventListener("abort", onAbort);
      }
      resolve();
    }, ms);
    if (signal && typeof signal.addEventListener === "function") {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
}
var getMeta = async function({
  link,
  signal,
  providerContext
}) {
  const { axios, cheerio, kvStore, commonHeaders } = providerContext || {};
  if (!axios || !cheerio || !link) {
    return { title: "XHamster Video", type: "movie", linkList: [] };
  }
  let safeWebUrl = link || "";
  try {
    if (signal && signal.aborted) {
      return { title: "XHamster Video", type: "movie", linkList: [] };
    }
    const baseUrl = await getBaseUrl(kvStore, axios);
    let targetUrl = link;
    if (!targetUrl.startsWith("http")) {
      targetUrl = `${baseUrl}${targetUrl.startsWith("/") ? "" : "/"}${targetUrl}`;
    } else {
      targetUrl = rewriteToBase(targetUrl, baseUrl);
    }
    safeWebUrl = targetUrl;
    const sameOrigin = isSameOrigin(targetUrl, baseUrl);
    let sessionCookie = "";
    if (sameOrigin && kvStore && typeof kvStore.get === "function") {
      try {
        sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
      } catch {
      }
    }
    const headers = buildDesktopHeaders(commonHeaders, {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      Referer: `${baseUrl}/`,
      ...sameOrigin && sessionCookie ? { Cookie: sessionCookie } : {}
    });
    let html = "";
    let lastErr = null;
    for (let attempt = 1; attempt <= MAX_META_ATTEMPTS; attempt++) {
      if (signal && signal.aborted) {
        return { title: "XHamster Video", type: "movie", linkList: [] };
      }
      try {
        const res = await raceWithTimeout(
          axios.get(targetUrl, {
            headers,
            signal,
            timeout: META_TIMEOUT_MS,
            maxRedirects: 3
          }),
          META_TIMEOUT_MS,
          signal
        );
        const finalUrl = extractFinalUrl(res, targetUrl);
        if (finalUrl) {
          await recordRedirect(kvStore, targetUrl, finalUrl);
        }
        const body = res && typeof res.data === "string" ? res.data : "";
        html = body;
        if (body && body.includes("window.initials")) {
          break;
        }
      } catch (err) {
        lastErr = err;
        if (isAbortError(err, signal) || isNonRetryableStatus(err)) {
          throw err;
        }
      }
      if (attempt < MAX_META_ATTEMPTS && !(signal && signal.aborted)) {
        await abortableSleep(500, signal);
      }
    }
    if (!html) {
      throw lastErr || new Error("Empty HTML response");
    }
    const $ = cheerio.load(html);
    const initials = parseInitials(html);
    const vm = initials && initials.videoModel || {};
    let title = String(vm.title || "").trim() || $("meta[property='og:title']").attr("content") || $("title").text().trim() || "XHamster Video";
    title = decodeHtmlEntities(title).replace(/\s*\|\s*XHamster.*$/i, "").trim();
    const rawPoster = String(vm.imageURL || vm.thumbURL || "").trim() || $("meta[property='og:image']").attr("content") || "";
    const poster = normalizeSafeHttpUrl(rawPoster);
    let synopsis = String(vm.description || "").trim() || $("meta[property='og:description']").attr("content") || "";
    synopsis = decodeHtmlEntities(synopsis).trim();
    if (!synopsis) {
      synopsis = `Watch ${title} on XHamster.`;
    }
    const tags = [];
    const cast = [];
    const tagList = initials && initials.videoTagsComponent && initials.videoTagsComponent.tags || [];
    if (Array.isArray(tagList)) {
      for (const t of tagList) {
        if (!t || typeof t !== "object") continue;
        const name = String(t.name || "").trim();
        if (!name) continue;
        if (t.isPornstar) {
          if (!cast.includes(name)) cast.push(name);
        } else if (t.isCategory || t.isTag) {
          if (!tags.includes(name) && tags.length < 15) tags.push(name);
        }
      }
    }
    const landingName = vm.landing && vm.landing.name ? String(vm.landing.name).trim() : "";
    if (landingName && !cast.includes(landingName)) cast.push(landingName);
    const authorName = vm.author && vm.author.name ? String(vm.author.name).trim() : "";
    if (authorName && !cast.includes(authorName)) cast.push(authorName);
    const views = parseViews(vm.views);
    const duration = typeof vm.duration === "number" ? vm.duration : parseInt(String(vm.duration || "").replace(/,/g, ""), 10) || 0;
    let rating = "";
    const ratingVal = vm.rating && typeof vm.rating.value === "number" ? vm.rating.value : null;
    if (ratingVal !== null && ratingVal > 0) {
      rating = `${(ratingVal / 10).toFixed(1)}/10`;
    }
    return {
      title,
      synopsis,
      image: poster,
      poster,
      imdbId: "",
      type: "movie",
      tags: tags.length > 0 ? tags : ["HD", "Adult"],
      cast,
      rating: rating || "8.0/10",
      views,
      duration,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: title || "Watch Video",
              link: safeWebUrl,
              type: "movie"
            }
          ]
        }
      ]
    };
  } catch (err) {
    if (isAbortError(err, signal)) {
      return { title: "XHamster Video", type: "movie", linkList: [] };
    }
    const fallbackTitle = "XHamster Video";
    return {
      title: fallbackTitle,
      synopsis: `Watch ${fallbackTitle} on XHamster.`,
      image: "https://xhamster.com/favicon.ico",
      poster: "https://xhamster.com/favicon.ico",
      imdbId: "",
      type: "movie",
      tags: ["HD", "Adult"],
      cast: [],
      rating: "8.0/10",
      views: 0,
      duration: 0,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: fallbackTitle,
              link: safeWebUrl,
              type: "movie"
            }
          ]
        }
      ]
    };
  }
};
