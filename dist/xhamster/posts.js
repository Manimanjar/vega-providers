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

// providers/xhamster/posts.ts
var posts_exports = {};
__export(posts_exports, {
  getPosts: () => getPosts,
  getSearchPosts: () => getSearchPosts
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
function fnv1aHex(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
function safeKvKey(prefix, suffix, maxLen = 210) {
  const cleanSuffix = String(suffix || "");
  const full = prefix + cleanSuffix;
  if (full.length <= maxLen) return full;
  const hash = fnv1aHex(cleanSuffix);
  const avail = Math.max(0, maxLen - prefix.length - 10);
  return prefix + cleanSuffix.slice(0, avail) + "_" + hash;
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

// providers/categories.config.json
var categories_config_default = {
  categories: [
    {
      filter: "homepage",
      mode: "random_feed",
      rule34Tags: [],
      title: "Homepage",
      xvideosQueries: []
    },
    {
      filter: "family",
      mode: "keep_existing",
      rule34Tags: [
        "family",
        "stepfamily",
        "step_family"
      ],
      title: "Family",
      xvideosQueries: [
        "family",
        "stepfamily",
        "step+family"
      ]
    },
    {
      filter: "incest",
      mode: "multi_query",
      rule34Tags: [
        "incest",
        "family",
        "taboo"
      ],
      title: "Incest",
      xvideosQueries: [
        "taboo",
        "stepfamily",
        "taboo+family"
      ]
    },
    {
      filter: "rel_sister",
      mode: "multi_query",
      rule34Tags: [
        "sister",
        "stepsister",
        "cousin",
        "sis",
        "stepsis",
        "older_sister",
        "younger_sister",
        "twin_sister",
        "cousin_sister",
        "cousin_sis",
        "step_sister",
        "sisters",
        "stepsisters",
        "cousins",
        "sister-in-law",
        "step_sister_in_law"
      ],
      title: "Sister",
      xvideosQueries: [
        "sister",
        "stepsister",
        "cousin",
        "stepsis",
        "sis",
        "big+sister",
        "little+sister",
        "twin+sister",
        "cousin+sis",
        "cousin+sister",
        "cousin+stepsis",
        "cousin+step+sister",
        "step+sister",
        "sisters",
        "stepsisters",
        "cousins",
        "sister+in+law",
        "step+sister+in+law"
      ]
    },
    {
      filter: "rel_brother",
      mode: "multi_query",
      rule34Tags: [
        "brother",
        "stepbrother",
        "cousin_brother",
        "bro",
        "stepbro",
        "older_brother",
        "younger_brother",
        "cousin_bro",
        "step_brother",
        "brother-in-law",
        "brothers",
        "stepbrothers"
      ],
      title: "Brother",
      xvideosQueries: [
        "brother",
        "stepbrother",
        "cousin+brother",
        "stepbro",
        "bro",
        "big+brother",
        "younger+brother",
        "cousin+bro",
        "cousin+stepbrother",
        "step+brother",
        "brother+in+law",
        "brothers",
        "stepbrothers"
      ]
    },
    {
      filter: "rel_mom",
      mode: "multi_query",
      rule34Tags: [
        "mother",
        "mom",
        "stepmother",
        "stepmom",
        "mommy",
        "mother_and_son",
        "cousin_mom",
        "cousin_mother",
        "step_mother",
        "step_mom",
        "mother-in-law",
        "moms",
        "mothers",
        "stepmoms",
        "stepmothers"
      ],
      title: "Mom",
      xvideosQueries: [
        "mom",
        "mother",
        "stepmom",
        "stepmother",
        "mommy",
        "mama",
        "cousin+mom",
        "cousin+mother",
        "step+mother",
        "step+mom",
        "mother+in+law",
        "moms",
        "mothers",
        "stepmoms",
        "stepmothers",
        "maa"
      ]
    },
    {
      filter: "rel_daughter",
      mode: "multi_query",
      rule34Tags: [
        "daughter",
        "stepdaughter",
        "father_and_daughter",
        "mother_and_daughter",
        "cousin_daughter",
        "step_daughter",
        "daughter-in-law",
        "in_laws",
        "in_law",
        "daughters",
        "stepdaughters",
        "granddaughter",
        "granddaughters"
      ],
      title: "Daughter",
      xvideosQueries: [
        "daughter",
        "stepdaughter",
        "daddy+daughter",
        "cousin+daughter",
        "step+daughter",
        "daughter+in+law",
        "in+laws",
        "in+law",
        "daughters",
        "stepdaughters",
        "granddaughter",
        "granddaughters"
      ]
    },
    {
      filter: "rel_father",
      mode: "multi_query",
      rule34Tags: [
        "father",
        "dad",
        "stepfather",
        "stepdad",
        "daddy",
        "cousin_dad",
        "cousin_father",
        "step_father",
        "father-in-law",
        "fathers",
        "stepfathers",
        "papa"
      ],
      title: "Father",
      xvideosQueries: [
        "father",
        "dad",
        "stepdad",
        "stepfather",
        "daddy",
        "cousin+dad",
        "cousin+father",
        "step+father",
        "father+in+law",
        "fathers",
        "stepfathers",
        "papa",
        "paa"
      ]
    },
    {
      filter: "rel_aunt",
      mode: "multi_query",
      rule34Tags: [
        "aunt",
        "auntie",
        "aunty",
        "stepaunt",
        "aunt_and_nephew",
        "cousin_aunt",
        "cousin_auntie",
        "step_aunt",
        "aunts"
      ],
      title: "Aunt",
      xvideosQueries: [
        "aunt",
        "auntie",
        "aunty",
        "stepaunt",
        "cousin+aunt",
        "cousin+auntie",
        "step+aunt",
        "aunts",
        "stepaunts"
      ]
    },
    {
      filter: "rel_grandma",
      mode: "multi_query",
      rule34Tags: [
        "grandma",
        "grandmother",
        "granny",
        "grand_mother",
        "grannies",
        "grandmothers",
        "grandmas",
        "step_grandma"
      ],
      title: "Grandma",
      xvideosQueries: [
        "grandma",
        "grandmother",
        "granny",
        "grand+mother",
        "grannies",
        "grandmama",
        "grandmothers",
        "grandmas",
        "step+grandma"
      ]
    },
    {
      filter: "rel_grandpa",
      mode: "multi_query",
      rule34Tags: [
        "grandpa",
        "grandfather",
        "grand_father",
        "grandpas",
        "grandfathers",
        "step_grandpa"
      ],
      title: "Grandpa",
      xvideosQueries: [
        "grandpa",
        "grandfather",
        "grand+father",
        "grandad",
        "grandpapa",
        "grandpas",
        "grandfathers",
        "step+grandpa"
      ]
    },
    {
      filter: "rel_son",
      mode: "multi_query",
      rule34Tags: [
        "son",
        "stepson",
        "step_son",
        "sons",
        "stepsons",
        "grandson",
        "grandsons"
      ],
      title: "Son",
      xvideosQueries: [
        "son",
        "stepson",
        "step+son",
        "sons",
        "stepsons",
        "grandson",
        "grandsons"
      ]
    },
    {
      filter: "rel_other",
      mode: "multi_query",
      rule34Tags: [
        "uncle",
        "niece",
        "nephew",
        "uncles",
        "nieces",
        "nephews",
        "step_uncle",
        "step_nephew",
        "step_niece"
      ],
      title: "Other",
      xvideosQueries: [
        "uncle",
        "niece",
        "nephew",
        "uncles",
        "nieces",
        "nephews",
        "step+uncle",
        "step+nephew",
        "step+niece",
        "grandparent"
      ]
    }
  ]
};

// providers/threeD.ts
var THREE_D_TOGGLE_KEY = "only3D";
var CAT_POOL_META_KEY = "catPoolMetaV1";
var CAT_POOL_KEY = "catPoolV1";
var CAT_POOL_TTL_MS = 36e5;
var CAT_POOL_PAGE_SIZE = 60;
async function kvGetJson(kvStore, key) {
  try {
    if (!kvStore || typeof kvStore.get !== "function") return null;
    var raw = await kvStore.get(key);
    if (!raw) return null;
    var parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (e) {
    return null;
  }
}
async function kvSetJson(kvStore, key, value) {
  try {
    if (!kvStore || typeof kvStore.set !== "function") return false;
    await kvStore.set(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}
var POOL_CHUNK_SIZE = 400;
var POOL_CHUNK_MAX_BYTES = 75e4;
function safePageNum(value) {
  var n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 1 ? n : 1;
}
function chunkKeyFor(baseKey, gen, index) {
  return gen ? baseKey + ":g" + gen + ":c" + index : baseKey + ":c" + index;
}
async function readChunkedPool(kvStore, baseKey) {
  var meta = await kvGetJson(kvStore, baseKey);
  if (!meta || typeof meta !== "object") return null;
  var chunkCount = typeof meta.chunkCount === "number" ? meta.chunkCount : 0;
  var gen = typeof meta.gen === "string" ? meta.gen : "";
  var posts = [];
  for (var i = 0; i < chunkCount; i++) {
    var chunk = await kvGetJson(kvStore, chunkKeyFor(baseKey, gen, i));
    if (!chunk || !Array.isArray(chunk.posts)) return null;
    for (var j = 0; j < chunk.posts.length; j++) {
      posts.push(chunk.posts[j]);
    }
  }
  return { meta, posts };
}
async function writeChunkedPool(kvStore, baseKey, posts, meta) {
  var prevMeta = await kvGetJson(kvStore, baseKey);
  var newGen = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  var chunks = [];
  var current = [];
  var currentBytes = 12;
  for (var p = 0; p < posts.length; p++) {
    var item = posts[p];
    var itemBytes = 0;
    try {
      itemBytes = JSON.stringify(item).length + 2;
    } catch (e) {
      continue;
    }
    if (current.length > 0 && (current.length >= POOL_CHUNK_SIZE || currentBytes + itemBytes > POOL_CHUNK_MAX_BYTES)) {
      chunks.push(current);
      current = [];
      currentBytes = 12;
    }
    current.push(item);
    currentBytes += itemBytes;
  }
  if (current.length > 0) chunks.push(current);
  for (var i = 0; i < chunks.length; i++) {
    var ok = await kvSetJson(kvStore, chunkKeyFor(baseKey, newGen, i), { posts: chunks[i] });
    if (!ok) return false;
  }
  var fullMeta = {};
  for (var k in meta) {
    if (Object.prototype.hasOwnProperty.call(meta, k)) fullMeta[k] = meta[k];
  }
  fullMeta.gen = newGen;
  fullMeta.chunkCount = chunks.length;
  var metaOk = await kvSetJson(kvStore, baseKey, fullMeta);
  if (metaOk && prevMeta && typeof prevMeta.chunkCount === "number" && typeof kvStore.delete === "function") {
    var oldGen = typeof prevMeta.gen === "string" ? prevMeta.gen : "";
    for (var oldIdx = 0; oldIdx < prevMeta.chunkCount; oldIdx++) {
      try {
        await kvStore.delete(chunkKeyFor(baseKey, oldGen, oldIdx));
      } catch (e) {
      }
    }
  }
  return metaOk;
}
async function getPoolForTermPage(kvStore, filter, tp, fetchTermPage) {
  var now = Date.now();
  var poolKey = safeKvKey(CAT_POOL_KEY + ":", filter + ":" + tp, 190);
  var metaKey = safeKvKey(CAT_POOL_META_KEY + ":", filter, 190);
  var cached = await readChunkedPool(kvStore, poolKey);
  if (cached && cached.meta && cached.meta.tp === tp && Array.isArray(cached.posts) && cached.meta.ts && now - cached.meta.ts < CAT_POOL_TTL_MS) {
    return cached.posts;
  }
  var rawPosts = await fetchTermPage(tp) || [];
  if (rawPosts.length === 0) {
    return [];
  }
  var meta = await kvGetJson(kvStore, metaKey);
  var freshMeta = meta && meta.ts && now - meta.ts <= CAT_POOL_TTL_MS;
  var sizes = freshMeta && Array.isArray(meta.sizes) ? meta.sizes.slice() : [];
  var seenHashes = tp > 1 && freshMeta && Array.isArray(meta.seenHashes) ? meta.seenHashes.slice() : [];
  var seenMap = /* @__PURE__ */ Object.create(null);
  for (var si = 0; si < seenHashes.length; si++) {
    seenMap[seenHashes[si]] = true;
  }
  var posts = [];
  for (var pi = 0; pi < rawPosts.length; pi++) {
    var p = rawPosts[pi];
    if (!p || !p.link) continue;
    var k = normalizeLink(p.link);
    if (!k) continue;
    var kh = fnv1aHex(k);
    if (seenMap[kh]) continue;
    seenMap[kh] = true;
    seenHashes.push(kh);
    posts.push(p);
  }
  if (seenHashes.length > 5e3) {
    seenHashes = seenHashes.slice(-5e3);
  }
  while (sizes.length < tp) sizes.push(0);
  sizes[tp - 1] = posts.length;
  var wrotePool = await writeChunkedPool(kvStore, poolKey, posts, {
    tp,
    ts: now
  });
  if (wrotePool) {
    await kvSetJson(kvStore, metaKey, {
      sizes,
      seenHashes,
      ts: now
    });
  }
  return posts;
}
async function getPooledCategoryPage(opts) {
  var kvStore = opts.kvStore;
  var filter = opts.filter;
  var page = safePageNum(opts.page);
  var fetchTermPage = opts.fetchTermPage;
  var minDuration = typeof opts.minDuration === "number" ? opts.minDuration : 120;
  var PAGE = CAT_POOL_PAGE_SIZE;
  var globalStart = (page - 1) * PAGE;
  var now = Date.now();
  try {
    var metaKey = safeKvKey(CAT_POOL_META_KEY + ":", filter, 190);
    var meta = await kvGetJson(kvStore, metaKey);
    var sizes = meta && Array.isArray(meta.sizes) ? meta.sizes : [];
    if (!meta || !meta.ts || now - meta.ts > CAT_POOL_TTL_MS) sizes = [];
    var acc = 0;
    var tp = 1;
    var offset = globalStart;
    var found = false;
    for (var i = 0; i < sizes.length; i++) {
      if (globalStart < acc + sizes[i]) {
        tp = i + 1;
        offset = globalStart - acc;
        found = true;
        break;
      }
      acc += sizes[i];
    }
    if (!found) {
      tp = sizes.length + 1;
      offset = globalStart - acc;
    }
    var result = [];
    var remaining = PAGE;
    var curTp = tp;
    var curOffset = offset;
    var guard = 0;
    while (remaining > 0 && guard < 20) {
      guard++;
      var pool = await getPoolForTermPage(kvStore, filter, curTp, fetchTermPage);
      if (!pool || pool.length === 0) break;
      if (curOffset >= pool.length) {
        curOffset -= pool.length;
        curTp++;
        continue;
      }
      var take = pool.slice(curOffset, curOffset + remaining);
      for (var k = 0; k < take.length; k++) {
        var item = take[k];
        if (!item) continue;
        if (minDuration > 0) {
          var d = parsePostDurationSeconds(item);
          if (d > 0 && d < minDuration) continue;
        }
        result.push(item);
      }
      remaining = PAGE - result.length;
      curOffset += take.length;
      if (curOffset >= pool.length) {
        curTp++;
        curOffset = 0;
      } else {
        break;
      }
    }
    return result;
  } catch (e) {
    var fallback = await fetchTermPage(Math.max(1, page)) || [];
    var out = minDuration > 0 ? fallback.filter(function(p) {
      if (!p) return false;
      var d2 = parsePostDurationSeconds(p);
      return d2 === 0 || d2 >= minDuration;
    }) : fallback;
    return out.slice(0, PAGE);
  }
}
var SEARCH_POOL_KEY = "searchPoolV1";
var SEARCH_POOL_TTL_MS = 36e5;
var SEARCH_POOL_PAGE_SIZE = 60;
async function getPooledSearchPage(opts) {
  var kvStore = opts.kvStore;
  var query = opts.query || "";
  var page = safePageNum(opts.page);
  var minDuration = typeof opts.minDuration === "number" ? opts.minDuration : 120;
  var fetchSitePage = opts.fetchSitePage;
  var fetchTermPage = opts.fetchTermPage;
  var shouldStop = opts.shouldStop;
  var shouldRetireTerm = opts.shouldRetireTerm;
  var terms = opts.terms;
  var maxFetchesPerCall = typeof opts.maxFetchesPerCall === "number" && opts.maxFetchesPerCall > 0 ? Math.floor(opts.maxFetchesPerCall) : 0;
  var fetchGapMs = typeof opts.fetchGapMs === "number" && opts.fetchGapMs > 0 ? Math.floor(opts.fetchGapMs) : 0;
  var extraPosts = opts.extraPosts || [];
  var PAGE = SEARCH_POOL_PAGE_SIZE;
  var now = Date.now();
  var key = safeKvKey(SEARCH_POOL_KEY + ":", query, 190);
  try {
    var loaded = await readChunkedPool(kvStore, key);
    var cached = null;
    var pool = [];
    var fetchedPages = 0;
    var curTermIdx = 0;
    var curTermPage = 1;
    var termPages = null;
    var termEmpty = null;
    var termDup = null;
    var termDone = null;
    var nextStart = 0;
    var useTerms = Array.isArray(terms) && terms.length > 0 && typeof fetchTermPage === "function";
    if (loaded && loaded.meta && loaded.meta.ts && now - loaded.meta.ts < SEARCH_POOL_TTL_MS && Array.isArray(loaded.posts) && (!useTerms || loaded.meta.rr === 1)) {
      cached = loaded.meta;
      pool = loaded.posts;
      fetchedPages = loaded.meta.fetchedPages || 0;
      curTermIdx = typeof loaded.meta.curTermIdx === "number" ? loaded.meta.curTermIdx : 0;
      curTermPage = typeof loaded.meta.curTermPage === "number" ? loaded.meta.curTermPage : 1;
      termPages = Array.isArray(loaded.meta.termPages) ? loaded.meta.termPages.slice() : null;
      termEmpty = Array.isArray(loaded.meta.termEmpty) ? loaded.meta.termEmpty.slice() : null;
      termDup = Array.isArray(loaded.meta.termDup) ? loaded.meta.termDup.slice() : null;
      termDone = Array.isArray(loaded.meta.termDone) ? loaded.meta.termDone.slice() : null;
      nextStart = loaded.meta.nextStart || 0;
    }
    if (extraPosts.length > 0) {
      pool = dedupePosts(extraPosts.concat(pool));
    }
    var pageStarts = cached && cached.pageStarts ? cached.pageStarts : {};
    var pageEnds = cached && cached.pageEnds ? cached.pageEnds : {};
    var isFirstServe = pageStarts[page] === void 0 || pageStarts[page] === null;
    var reqStart = isFirstServe ? maxFetchesPerCall > 0 ? nextStart : (page - 1) * PAGE : pageStarts[page];
    var wantEnd = isFirstServe ? maxFetchesPerCall > 0 ? reqStart + PAGE : Math.max(page * PAGE, nextStart + PAGE) : pageEnds[page] !== void 0 && pageEnds[page] !== null ? pageEnds[page] : reqStart + PAGE;
    var fetchesThisCall = 0;
    var hadTransientError = false;
    if (useTerms) {
      var nTerms = terms.length;
      if (!termPages || termPages.length !== nTerms) {
        termPages = [];
        termEmpty = [];
        termDup = [];
        termDone = [];
        for (var ti = 0; ti < nTerms; ti++) {
          termPages.push(1);
          termEmpty.push(0);
          termDup.push(0);
          termDone.push(false);
        }
        curTermIdx = 0;
      }
      var emptyTermStreak = 0;
      var retryGap = Math.max(400, fetchGapMs || 0);
      while (pool.length < wantEnd) {
        if (typeof shouldStop === "function" && shouldStop()) break;
        if (maxFetchesPerCall > 0 && fetchesThisCall >= maxFetchesPerCall) break;
        var activeIdx = -1;
        for (var step = 0; step < nTerms; step++) {
          var cand = (curTermIdx + step) % nTerms;
          if (!termDone[cand]) {
            activeIdx = cand;
            break;
          }
        }
        if (activeIdx === -1) break;
        if (fetchGapMs > 0 && fetchesThisCall > 0) {
          try {
            await new Promise(function(r) {
              setTimeout(r, fetchGapMs);
            });
          } catch (e) {
          }
          if (typeof shouldStop === "function" && shouldStop()) break;
        }
        var currentTerm = terms[activeIdx];
        var reqPage = termPages[activeIdx];
        var pagePosts = [];
        var fetchErrored = false;
        fetchesThisCall++;
        try {
          var rawRes = await fetchTermPage(currentTerm, reqPage);
          if (rawRes === null) {
            fetchErrored = true;
            pagePosts = [];
          } else {
            pagePosts = rawRes || [];
          }
        } catch (e) {
          fetchErrored = true;
          pagePosts = [];
        }
        var retireNow = !fetchErrored && pagePosts.length === 0 && typeof shouldRetireTerm === "function" && shouldRetireTerm(currentTerm, reqPage);
        if (pagePosts.length === 0 && !retireNow && !(typeof shouldStop === "function" && shouldStop()) && !(maxFetchesPerCall > 0 && fetchesThisCall >= maxFetchesPerCall)) {
          fetchesThisCall++;
          try {
            await new Promise(function(r) {
              setTimeout(r, retryGap);
            });
            var rawRetry = await fetchTermPage(currentTerm, reqPage);
            if (rawRetry === null) {
              fetchErrored = true;
              pagePosts = [];
            } else {
              fetchErrored = false;
              pagePosts = rawRetry || [];
            }
          } catch (e) {
            fetchErrored = true;
            pagePosts = [];
          }
          retireNow = !fetchErrored && pagePosts.length === 0 && typeof shouldRetireTerm === "function" && shouldRetireTerm(currentTerm, reqPage);
        }
        if (typeof shouldStop === "function" && shouldStop()) break;
        if (fetchErrored && pagePosts.length === 0) {
          hadTransientError = true;
          curTermIdx = (activeIdx + 1) % nTerms;
          emptyTermStreak++;
          if (pool.length === 0 && emptyTermStreak >= 4) break;
          continue;
        }
        termPages[activeIdx] = reqPage + 1;
        curTermIdx = (activeIdx + 1) % nTerms;
        if (pagePosts.length === 0) {
          termEmpty[activeIdx]++;
          if (retireNow || reqPage === 1 || termEmpty[activeIdx] >= 2) {
            termDone[activeIdx] = true;
            emptyTermStreak++;
            if (pool.length === 0 && emptyTermStreak >= 4) break;
          }
          continue;
        }
        termEmpty[activeIdx] = 0;
        emptyTermStreak = 0;
        var before = pool.length;
        pool = dedupePosts(pool.concat(pagePosts));
        if (pool.length === before) {
          termDup[activeIdx]++;
          if (termDup[activeIdx] >= 8) {
            termDone[activeIdx] = true;
          }
        } else {
          termDup[activeIdx] = 0;
        }
      }
    } else if (typeof fetchSitePage === "function") {
      var emptyStreak = 0;
      var dupStreak = 0;
      while (pool.length < wantEnd) {
        if (typeof shouldStop === "function" && shouldStop()) break;
        var sp = fetchedPages + 1;
        var pagePosts = [];
        var siteErrored = false;
        try {
          var rawSiteRes = await fetchSitePage(sp);
          if (rawSiteRes === null) {
            siteErrored = true;
            pagePosts = [];
          } else {
            pagePosts = rawSiteRes || [];
          }
        } catch (e) {
          siteErrored = true;
          pagePosts = [];
        }
        if (pagePosts.length === 0 && !(typeof shouldStop === "function" && shouldStop())) {
          try {
            await new Promise(function(r) {
              setTimeout(r, 400);
            });
            var rawSiteRetry = await fetchSitePage(sp);
            if (rawSiteRetry === null) {
              siteErrored = true;
              pagePosts = [];
            } else {
              siteErrored = false;
              pagePosts = rawSiteRetry || [];
            }
          } catch (e) {
            siteErrored = true;
            pagePosts = [];
          }
        }
        if (typeof shouldStop === "function" && shouldStop()) break;
        if (siteErrored && pagePosts.length === 0) {
          hadTransientError = true;
          break;
        }
        fetchedPages = sp;
        if (pagePosts.length === 0) {
          emptyStreak++;
          if (emptyStreak >= 3) break;
          continue;
        }
        emptyStreak = 0;
        var before = pool.length;
        pool = dedupePosts(pool.concat(pagePosts));
        if (pool.length === before) {
          dupStreak++;
          if (dupStreak >= 8) break;
        } else {
          dupStreak = 0;
        }
      }
    }
    var start;
    var end;
    if (isFirstServe) {
      start = reqStart;
      end = start + PAGE;
      pageStarts[page] = start;
    } else {
      start = pageStarts[page];
      end = pageEnds[page] !== void 0 && pageEnds[page] !== null ? pageEnds[page] : start + PAGE;
    }
    var slice = pool.slice(start, end);
    if (isFirstServe && slice.length > 0) {
      pageEnds[page] = start + slice.length;
      if (start + slice.length > nextStart) {
        nextStart = start + slice.length;
      }
    } else if (isFirstServe && slice.length === 0) {
      delete pageStarts[page];
    }
    if (pool.length > 0 || !hadTransientError) {
      await writeChunkedPool(kvStore, key, pool, {
        rr: useTerms ? 1 : 0,
        fetchedPages,
        curTermIdx,
        curTermPage,
        termPages,
        termEmpty,
        termDup,
        termDone,
        nextStart,
        pageStarts,
        pageEnds,
        ts: now
      });
    }
    return minDuration > 0 ? keepLongEnough(slice) : slice.filter(Boolean);
  } catch (e) {
    if (typeof fetchSitePage === "function") {
      var fallback = await fetchSitePage(page) || [];
      return fallback.slice(0, PAGE);
    }
    return [];
  }
}
var THREE_D_KEYWORDS = [
  { kw: "3d", tier: 1 },
  { kw: "animation", tier: 1 },
  { kw: "gameplay", tier: 1 },
  { kw: "walkthrough", tier: 1 },
  { kw: "cg", tier: 1 },
  { kw: "cgi", tier: 1 },
  { kw: "sfm", tier: 1 },
  { kw: "mmd", tier: 1 },
  { kw: "blender", tier: 1 },
  { kw: "daz3d", tier: 1 },
  { kw: "vfx", tier: 2 },
  { kw: "sfx", tier: 2 },
  { kw: "fx", tier: 2 },
  { kw: "3d animation", tier: 1 },
  { kw: "3d cartoon", tier: 1 },
  { kw: "3d hentai", tier: 1 },
  { kw: "cartoon", tier: 3 }
];
var THREE_D_KEYWORD_STRINGS = THREE_D_KEYWORDS.map(function(k) {
  return k.kw;
});
var is3DOn = async function(kvStore) {
  if (!kvStore || typeof kvStore.get !== "function") return false;
  try {
    var raw = await kvStore.get(THREE_D_TOGGLE_KEY);
    return raw === true || raw === 1 || raw === "true" || raw === "1";
  } catch (e) {
    return false;
  }
};
function normalizeLink(link) {
  if (!link || typeof link !== "string") return "";
  try {
    var u = new URL(link);
    var path = u.pathname.replace(/\/+$/, "");
    return (u.protocol + "//" + u.host.toLowerCase() + path + u.search).toLowerCase();
  } catch (e) {
    return String(link).split("#")[0].replace(/\/+$/, "").toLowerCase();
  }
}
function normalizeText(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
function buildCategoryTerms() {
  var out = [];
  var categories = categories_config_default && categories_config_default.categories || [];
  for (var i = 0; i < categories.length; i++) {
    var c = categories[i];
    var terms = [];
    var seen = {};
    var push = function(t) {
      var n = normalizeText(String(t).replace(/\+/g, " "));
      if (n && !seen[n]) {
        seen[n] = true;
        terms.push(n);
      }
      var words = n ? n.split(" ") : [];
      if (words.length > 0) {
        var last = words[words.length - 1];
        var plural = null;
        if (last.length >= 3 && last.charAt(last.length - 1) !== "s") {
          if (last.charAt(last.length - 1) === "y" && last.length >= 2 && "aeiou".indexOf(last.charAt(last.length - 2)) === -1) {
            plural = last.slice(0, -1) + "ies";
          } else {
            plural = last + "s";
          }
        }
        if (plural) {
          words[words.length - 1] = plural;
          var pn = words.join(" ");
          if (!seen[pn]) {
            seen[pn] = true;
            terms.push(pn);
          }
        }
      }
    };
    (c.xvideosQueries || []).forEach(push);
    (c.rule34Tags || []).forEach(push);
    if (c.filter === "family") {
      push("family");
      push("stepfamily");
      push("step family");
    }
    if (c.filter === "rel_mom") {
      push("milf");
    }
    if (c.filter === "incest") {
      push("incest");
      push("family");
      push("stepfamily");
      push("step family");
    }
    if (c.filter === "rel_sister") {
      push("bigsis");
      push("big sis");
      push("lilsis");
      push("lil sis");
      push("little sis");
      push("step sis");
      push("cousin");
      push("cousin sis");
      push("cousin sister");
      push("cousin stepsis");
      push("cousin step sister");
      push("cousin stepsister");
      push("cousin step sis");
    }
    if (c.filter === "rel_brother") {
      push("bigbro");
      push("big bro");
      push("lilbro");
      push("lil bro");
      push("little bro");
      push("step bro");
      push("cousin brother");
      push("cousin bro");
      push("cousin stepbrother");
      push("cousin step brother");
      push("cousin stepbro");
      push("cousin step bro");
    }
    if (c.filter === "rel_mom") {
      push("cousin mom");
      push("cousin mother");
      push("cousin stepmom");
      push("cousin stepmother");
    }
    if (c.filter === "rel_daughter") {
      push("cousin daughter");
      push("cousin stepdaughter");
    }
    if (c.filter === "rel_father") {
      push("cousin dad");
      push("cousin father");
      push("cousin stepdad");
      push("cousin stepfather");
      push("cousin daddy");
    }
    if (c.filter === "rel_aunt") {
      push("cousin aunt");
      push("cousin auntie");
      push("cousin aunty");
      push("cousin stepaunt");
    }
    var xvPrimary = c.filter === "family" ? "family" : c.xvideosQueries && c.xvideosQueries[0] || "";
    var r34Primary = c.filter === "family" ? "family" : c.rule34Tags && c.rule34Tags[0] || "";
    out.push({
      filter: c.filter,
      title: c.title,
      terms,
      xvPrimary: String(xvPrimary).replace(/\+/g, " "),
      r34Primary: String(r34Primary)
    });
  }
  return out;
}
var CATEGORY_TERMS = buildCategoryTerms();
function dedupePosts(posts) {
  if (!Array.isArray(posts)) return [];
  var seen = /* @__PURE__ */ Object.create(null);
  var out = [];
  for (var i = 0; i < posts.length; i++) {
    var p = posts[i];
    if (!p || !p.link) continue;
    var key = normalizeLink(p.link);
    if (!key || seen[key]) continue;
    seen[key] = true;
    out.push(p);
  }
  return out;
}
async function dedupeAcrossPages(kvStore, key, posts, page) {
  var clean = dedupePosts(posts || []);
  if (!kvStore || typeof kvStore.get !== "function" || typeof kvStore.set !== "function") {
    return clean;
  }
  var pNum = safePageNum(page);
  var storeKey = safeKvKey("seenPageLinksV1:", String(key || "").trim().toLowerCase(), 210);
  var now = Date.now();
  try {
    if (pNum === 1) {
      if (clean.length > 0) {
        var hashes1 = clean.map(function(x) {
          return normalizeLink(x.link);
        }).filter(Boolean).map(fnv1aHex);
        await kvSetJson(kvStore, storeKey, { hashes: hashes1.slice(-5e3), ts: now });
      }
      return clean;
    }
    var saved = await kvGetJson(kvStore, storeKey);
    var prevHashes = saved && Array.isArray(saved.hashes) && saved.ts && now - saved.ts < CAT_POOL_TTL_MS ? saved.hashes : [];
    var seenMap = /* @__PURE__ */ Object.create(null);
    for (var i = 0; i < prevHashes.length; i++) {
      seenMap[prevHashes[i]] = true;
    }
    var fresh = [];
    var newHashes = prevHashes.slice();
    for (var j = 0; j < clean.length; j++) {
      var item = clean[j];
      var k = normalizeLink(item.link);
      if (!k) continue;
      var kh = fnv1aHex(k);
      if (seenMap[kh]) continue;
      seenMap[kh] = true;
      newHashes.push(kh);
      fresh.push(item);
    }
    if (fresh.length > 0) {
      await kvSetJson(kvStore, storeKey, { hashes: newHashes.slice(-5e3), ts: now });
    }
    return fresh;
  } catch (e) {
    return clean;
  }
}
function parsePostDurationSeconds(p) {
  if (!p) return 0;
  if (typeof p._dur === "number" && p._dur > 0) return p._dur;
  var text = [p.tag, p.cornerTag].filter(Boolean).join(" ");
  if (!text) return 0;
  var hms = text.match(/\b(\d+):(\d{1,2}):(\d{2})\b/);
  if (hms) {
    return parseInt(hms[1], 10) * 3600 + parseInt(hms[2], 10) * 60 + parseInt(hms[3], 10);
  }
  var ms = text.match(/\b(\d+):(\d{2})\b/);
  if (ms) {
    return parseInt(ms[1], 10) * 60 + parseInt(ms[2], 10);
  }
  var total = 0;
  var h = text.match(/(\d+)\s*(?:h|hr|hrs|hour|hours)\b/i);
  var m = text.match(/(\d+)\s*min/i);
  var s = text.match(/(\d+)\s*sec/i);
  if (h) total += parseInt(h[1], 10) * 3600;
  if (m) total += parseInt(m[1], 10) * 60;
  if (s) total += parseInt(s[1], 10);
  return total;
}
function keepLongEnough(posts) {
  return (Array.isArray(posts) ? posts : []).filter(function(p) {
    if (!p) return false;
    var d = parsePostDurationSeconds(p);
    return d === 0 || d >= 120;
  });
}

// providers/xhamster/posts.ts
var MAX_LIST_ATTEMPTS = 3;
var LIST_TIMEOUT_MS = 8e3;
var MIN_DURATION_SECONDS = 120;
function normalizeCookie(raw) {
  return String(raw || "").replace(/^cookie\s*:\s*/i, "").replace(/[\r\n\t]+/g, " ").trim();
}
function normalizeSearchQuery(raw) {
  return String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
}
function getConfigCategory(filter) {
  return categories_config_default.categories.find((c) => c.filter === filter);
}
function formatDuration(totalSeconds) {
  if (!totalSeconds || totalSeconds <= 0) return "";
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor(totalSeconds % 3600 / 60);
  const s = Math.floor(totalSeconds % 60);
  if (h > 0) {
    return `${h}:${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  }
  return `${m}:${s < 10 ? "0" : ""}${s}`;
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
async function getCookieHeader(kvStore) {
  let sessionCookie = "";
  if (kvStore && typeof kvStore.get === "function") {
    try {
      sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
    } catch {
    }
  }
  return sessionCookie;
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
function isHtmlLoggedIn(html) {
  const userStart = html.indexOf('"user":{"modelName":"userModel"');
  if (userStart < 0) return false;
  const windowSlice = html.slice(userStart, userStart + 900);
  const idMatch = windowSlice.match(/"id"\s*:\s*(\d+)/);
  const id = idMatch ? Number(idMatch[1]) : 0;
  const isRetired = /"retired"\s*:\s*true/i.test(windowSlice);
  const isGuest = /"isGuest"\s*:\s*true/i.test(windowSlice);
  const nameMatch = windowSlice.match(/"name"\s*:\s*"([^"]+)"/);
  const username = nameMatch ? nameMatch[1].trim() : "";
  return Boolean(
    id > 0 && !isRetired && !isGuest && username && !/^guest$/i.test(username)
  );
}
function collectVideoEntries(initials, skipAdditional = false) {
  if (!initials || typeof initials !== "object") return [];
  const found = [];
  const walk = (node) => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (node && typeof node === "object") {
      for (const key of Object.keys(node)) {
        if (skipAdditional && key === "additionalItems") continue;
        if (key === "videoThumbProps" && Array.isArray(node[key])) {
          found.push(node[key]);
        } else {
          walk(node[key]);
        }
      }
    }
  };
  walk(initials);
  if (found.length === 0) return [];
  let best = found[0];
  for (const arr of found) {
    if (arr.length > best.length) best = arr;
  }
  return best;
}
function parseVideoEntries(html, baseUrl, requireLoggedIn = false) {
  if (requireLoggedIn && !isHtmlLoggedIn(html)) {
    return [];
  }
  const initials = parseInitials(html);
  if (!initials) return [];
  const entries = collectVideoEntries(initials, requireLoggedIn);
  const posts = [];
  const seen = /* @__PURE__ */ new Set();
  for (const v of entries) {
    if (!v || typeof v !== "object") continue;
    if (v.videoType && v.videoType !== "video") continue;
    const duration = typeof v.duration === "number" ? v.duration : parseInt(v.duration, 10) || 0;
    if (duration > 0 && duration < MIN_DURATION_SECONDS) continue;
    const title = decodeHtmlEntities(String(v.title || "")).replace(/\s+/g, " ").trim();
    let link = String(v.pageURL || "").trim();
    if (!title || !link) continue;
    if (!link.startsWith("http")) {
      link = `${baseUrl}${link.startsWith("/") ? "" : "/"}${link}`;
    }
    link = rewriteToBase(link, baseUrl);
    if (seen.has(link)) continue;
    seen.add(link);
    const rawImage = String(v.imageURL || v.thumbURL || "").trim();
    const image = normalizeSafeHttpUrl(rawImage);
    if (!image) continue;
    const durationText = formatDuration(duration);
    posts.push({
      title,
      link,
      image,
      tag: durationText || void 0,
      _dur: duration,
      cornerTag: durationText || void 0
    });
  }
  return posts;
}
async function fetchListingPage(axios, commonHeaders, requestUrl, baseUrl, cookieHeader, signal, kvStore, requireLoggedIn = false) {
  if (signal && signal.aborted) return null;
  const sameOrigin = isSameOrigin(requestUrl, baseUrl);
  const headers = buildDesktopHeaders(commonHeaders, {
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    Referer: `${baseUrl}/`,
    ...sameOrigin && cookieHeader ? { Cookie: cookieHeader } : {}
  });
  let sawRealPage = false;
  let lastPosts = [];
  for (let attempt = 1; attempt <= MAX_LIST_ATTEMPTS; attempt++) {
    if (signal && signal.aborted) return null;
    try {
      const res = await raceWithTimeout(
        axios.get(requestUrl, {
          headers,
          signal,
          timeout: LIST_TIMEOUT_MS,
          maxRedirects: 3
        }),
        LIST_TIMEOUT_MS,
        signal
      );
      const finalUrl = extractFinalUrl(res, requestUrl);
      if (finalUrl) {
        await recordRedirect(kvStore, requestUrl, finalUrl);
      }
      const html = res && typeof res.data === "string" ? res.data : "";
      if (requireLoggedIn && (html.includes("window.initials") || html.length > 8e4) && !isHtmlLoggedIn(html)) {
        return [];
      }
      if (html && html.includes("window.initials")) {
        sawRealPage = true;
      }
      const posts = parseVideoEntries(html, baseUrl, requireLoggedIn);
      if (posts.length > 0) return posts;
      lastPosts = posts;
      if (sawRealPage) return lastPosts;
    } catch (err) {
      if (isAbortError(err, signal) || isNonRetryableStatus(err)) {
        return null;
      }
    }
    if (attempt < MAX_LIST_ATTEMPTS) {
      if (signal && signal.aborted) return null;
      await abortableSleep(500 * attempt, signal);
    }
  }
  return sawRealPage ? lastPosts : null;
}
async function fetchSearchTerm(axios, commonHeaders, baseUrl, cookieHeader, signal, kvStore, term, page) {
  const p = Math.max(1, page || 1);
  const q = encodeURIComponent(term).replace(/%20/g, "+");
  const requestUrl = `${baseUrl}/search/${q}${p > 1 ? `?page=${p}` : ""}`;
  return fetchListingPage(
    axios,
    commonHeaders,
    requestUrl,
    baseUrl,
    cookieHeader,
    signal,
    kvStore
  );
}
function filterToPath(filter) {
  const f = (filter || "").trim();
  if (!f || f === "homepage" || f === "trending") return "/";
  if (f.startsWith("genre:") || f.startsWith("tag:")) {
    const colonIdx = f.indexOf(":");
    const slug = colonIdx >= 0 ? f.slice(colonIdx + 1).trim() : "";
    return slug ? `/categories/${encodeURIComponent(slug)}` : "/";
  }
  if (f.startsWith("/")) return f;
  return `/categories/${encodeURIComponent(f)}`;
}
function buildDistinctQueries(configCat) {
  const queries = Array.isArray(configCat?.xvideosQueries) ? configCat.xvideosQueries : [];
  const distinctQueries = [];
  const seenTerms = /* @__PURE__ */ new Set();
  for (const q of queries) {
    const clean = String(q || "").replace(/\+/g, " ").trim().toLowerCase();
    if (clean && !seenTerms.has(clean)) {
      seenTerms.add(clean);
      distinctQueries.push(clean);
    }
  }
  return distinctQueries;
}
async function fetchMultiQueryCategoryPage(axios, commonHeaders, baseUrl, cookieHeader, signal, kvStore, filter, distinctQueries, page) {
  if (distinctQueries.length === 0) return [];
  const fetchTermPage = async (tp) => {
    if (signal && signal.aborted) return [];
    const pageIndex = Math.max(0, tp - 1);
    const batchSize = 2;
    const numBatches = Math.max(1, Math.ceil(distinctQueries.length / batchSize));
    const batchIdx = pageIndex % numBatches;
    const sitePage = Math.floor(pageIndex / numBatches) + 1;
    const startIdx = batchIdx * batchSize;
    const selected = distinctQueries.slice(startIdx, startIdx + batchSize);
    if (selected.length === 0) return [];
    const groups = await Promise.all(
      selected.map(async (term) => {
        const res = await fetchSearchTerm(
          axios,
          commonHeaders,
          baseUrl,
          cookieHeader,
          signal,
          kvStore,
          term,
          sitePage
        );
        return res || [];
      })
    );
    const merged = [];
    let maxLen = 0;
    for (const g of groups) maxLen = Math.max(maxLen, g.length);
    for (let i = 0; i < maxLen; i++) {
      for (const g of groups) {
        if (g[i]) merged.push(g[i]);
      }
    }
    return merged;
  };
  return getPooledCategoryPage({
    kvStore,
    filter: safeKvKey("xhamster_", filter, 160),
    page,
    minDuration: 0,
    fetchTermPage
  });
}
var getPostsImpl = async function({
  filter,
  page,
  signal,
  providerContext
}) {
  if (!providerContext || !providerContext.axios) return [];
  if (signal && signal.aborted) return [];
  const { axios, kvStore, commonHeaders } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);
  const cookieHeader = await getCookieHeader(kvStore);
  const only3D = await is3DOn(kvStore);
  const shouldStop = () => !!(signal && signal.aborted);
  const path = filterToPath(filter);
  const isSubscriptions = path === "/my/subscriptions";
  if (isSubscriptions) {
    if (!cookieHeader) return [];
    const requestUrl2 = p > 1 ? `${baseUrl}${path}${path.endsWith("/") ? "" : "/"}${p}` : `${baseUrl}${path}`;
    const posts2 = await fetchListingPage(
      axios,
      commonHeaders,
      requestUrl2,
      baseUrl,
      cookieHeader,
      signal,
      kvStore,
      true
    ) || [];
    return dedupeAcrossPages(
      kvStore,
      safeKvKey("xhamsterSeen:", path, 160),
      posts2,
      p
    );
  }
  const configCat = getConfigCategory(filter);
  if (only3D) {
    if (path === "/" || path === "/best" || path.startsWith("/best/") || path === "/newest" || path.startsWith("/newest/") || path === "/most-viewed" || path.startsWith("/most-viewed/") || path === "/categories/3d") {
      return getPooledSearchPage({
        kvStore,
        query: "xhamster_3d_home",
        page: p,
        minDuration: 120,
        maxFetchesPerCall: 4,
        shouldStop,
        terms: THREE_D_KEYWORD_STRINGS,
        fetchTermPage: (term, sp) => fetchSearchTerm(
          axios,
          commonHeaders,
          baseUrl,
          cookieHeader,
          signal,
          kvStore,
          term,
          sp
        )
      });
    }
    if (configCat && Array.isArray(configCat.xvideosQueries) && configCat.xvideosQueries.length > 0) {
      const catTerms = [];
      for (const q of configCat.xvideosQueries) {
        const clean = normalizeSearchQuery(String(q || "").replace(/\+/g, " "));
        if (clean) {
          catTerms.push(`${clean} 3d`);
          catTerms.push(`${clean} animation`);
        }
      }
      return getPooledSearchPage({
        kvStore,
        query: safeKvKey("xhamster_3d_cat_", normalizeSearchQuery(filter), 160),
        page: p,
        minDuration: 120,
        maxFetchesPerCall: 4,
        shouldStop,
        terms: catTerms,
        fetchTermPage: (term, sp) => fetchSearchTerm(
          axios,
          commonHeaders,
          baseUrl,
          cookieHeader,
          signal,
          kvStore,
          term,
          sp
        )
      });
    }
    if (path.startsWith("/categories/")) {
      const slug = decodeURIComponent(path.replace("/categories/", "")).replace(/\/+$/, "").replace(/-/g, " ").trim().toLowerCase();
      const catTerms = slug ? [`${slug} 3d`, `${slug} animation`] : THREE_D_KEYWORD_STRINGS;
      return getPooledSearchPage({
        kvStore,
        query: safeKvKey("xhamster_3d_slug_", slug || "all", 160),
        page: p,
        minDuration: 120,
        maxFetchesPerCall: 4,
        shouldStop,
        terms: catTerms,
        fetchTermPage: (term, sp) => fetchSearchTerm(
          axios,
          commonHeaders,
          baseUrl,
          cookieHeader,
          signal,
          kvStore,
          term,
          sp
        )
      });
    }
  }
  if (configCat && (configCat.mode === "keep_existing" || configCat.mode === "multi_query")) {
    const distinctQueries = buildDistinctQueries(configCat);
    if (distinctQueries.length > 0) {
      return fetchMultiQueryCategoryPage(
        axios,
        commonHeaders,
        baseUrl,
        cookieHeader,
        signal,
        kvStore,
        filter,
        distinctQueries,
        p
      );
    }
    if (configCat.mode === "keep_existing") {
      const famPosts = await fetchSearchTerm(
        axios,
        commonHeaders,
        baseUrl,
        cookieHeader,
        signal,
        kvStore,
        "family",
        p
      ) || [];
      return dedupeAcrossPages(kvStore, "xhamsterSeen:family", famPosts, p);
    }
    return [];
  }
  const requestUrl = p > 1 ? `${baseUrl}${path}${path.endsWith("/") ? "" : "/"}${p}` : `${baseUrl}${path === "/" ? "" : path}`;
  const posts = await fetchListingPage(
    axios,
    commonHeaders,
    requestUrl,
    baseUrl,
    cookieHeader,
    signal,
    kvStore
  ) || [];
  return dedupeAcrossPages(
    kvStore,
    safeKvKey("xhamsterSeen:", path, 160),
    posts,
    p
  );
};
var getPosts = async function(params) {
  const posts = await getPostsImpl(params);
  return keepLongEnough(posts || []);
};
var getSearchPostsImpl = async function({
  searchQuery,
  page,
  signal,
  providerContext
}) {
  if (!providerContext || !providerContext.axios) return [];
  if (signal && signal.aborted) return [];
  const { axios, kvStore, commonHeaders } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);
  const cookieHeader = await getCookieHeader(kvStore);
  const query = (searchQuery || "").trim();
  const normalizedQuery = normalizeSearchQuery(query);
  if (!normalizedQuery) return [];
  const only3D = await is3DOn(kvStore);
  const shouldStop = () => !!(signal && signal.aborted);
  if (only3D) {
    const terms = THREE_D_KEYWORD_STRINGS.map(
      (kw) => `${normalizedQuery} ${kw}`
    );
    return getPooledSearchPage({
      kvStore,
      query: safeKvKey("xhamster_3d:", normalizedQuery, 160),
      page: p,
      minDuration: 120,
      maxFetchesPerCall: 4,
      shouldStop,
      terms,
      fetchTermPage: (term, sp) => fetchSearchTerm(
        axios,
        commonHeaders,
        baseUrl,
        cookieHeader,
        signal,
        kvStore,
        term,
        sp
      )
    });
  }
  return getPooledSearchPage({
    kvStore,
    query: safeKvKey("xhamster:", normalizedQuery, 160),
    page: p,
    minDuration: 0,
    shouldStop,
    fetchSitePage: (sp) => fetchSearchTerm(
      axios,
      commonHeaders,
      baseUrl,
      cookieHeader,
      signal,
      kvStore,
      query,
      sp
    )
  });
};
var getSearchPosts = async function(params) {
  const posts = await getSearchPostsImpl(params);
  return keepLongEnough(posts || []);
};
