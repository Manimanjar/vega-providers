// @vega-provider pornhub
// @vega-version 2.4.17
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

// providers/pornhub/posts.ts
var posts_exports = {};
__export(posts_exports, {
  getPosts: () => getPosts,
  getSearchPosts: () => getSearchPosts,
  upgradePornhubImageUrl: () => upgradePornhubImageUrl
});
module.exports = __toCommonJS(posts_exports);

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

// providers/series.ts
function normalizeBase(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
function wordCount(text) {
  var n = normalizeBase(text);
  return n ? n.split(" ").length : 0;
}
function stripTrailingDuration(title) {
  return String(title || "").replace(/\s+\d{1,2}:\d{2}(?::\d{2})?\s*$/, "").replace(/\s+\d+\s*(?:min|mins|hr|hrs|sec)\s*$/i, "").trim();
}
function isYearLike(num) {
  return Number.isInteger(num) && num >= 1900 && num <= 2100;
}
var NON_PART_SUFFIX_RE = /^(?:p|k|d|fps|hz|yo|y\.?o\.?|st|nd|rd|th|min|mins|sec|secs|h|hr|hrs|some|gb|mb|x|bit)\b/i;
function parsePartTitle(title) {
  var clean = stripTrailingDuration(title);
  if (!clean) return null;
  var m;
  m = clean.match(/^(.*?)\s*[-–—:]?\s*minus\s+(\d+(?:\.\d+)?)\s*(.*)$/i);
  if (m && wordCount(m[1]) >= 2) {
    var minusBase = m[1].trim().replace(/[-–—:]+$/, "").trim();
    if (minusBase && wordCount(minusBase) >= 2) {
      return {
        base: minusBase,
        baseKey: normalizeBase(minusBase),
        partNum: null,
        partLabel: "Minus " + m[2],
        subtitle: (m[3] || "").trim()
      };
    }
  }
  m = clean.match(
    /^(.*?)\s*[-–—:]?\s*(?:\b(?:part|pt\.?|volume|vol\.?|episode|ep\.?|chapter|ch\.?|season|book|bk\.?)|#)\s*(\d+(?:\.\d+)?)\b\s*(.*)$/i
  );
  if (m) {
    var base1 = m[1].trim().replace(/[-–—:]+$/, "").trim();
    var num1 = parseFloat(m[2]);
    if (base1 && wordCount(base1) >= 2 && num1 < 1e3 && !isYearLike(num1)) {
      return {
        base: base1,
        baseKey: normalizeBase(base1),
        partNum: num1,
        partLabel: "Part " + m[2],
        subtitle: (m[3] || "").trim()
      };
    }
  }
  m = clean.match(/^(.*?)\s*[-–—]\s*(\d+(?:\.\d+)?)\b\s*(.*)$/);
  if (m) {
    var base2 = m[1].trim();
    var num2 = parseFloat(m[2]);
    var rest2 = (m[3] || "").trim();
    if (base2 && wordCount(base2) >= 2 && num2 < 1e3 && !isYearLike(num2) && !NON_PART_SUFFIX_RE.test(rest2)) {
      return {
        base: base2,
        baseKey: normalizeBase(base2),
        partNum: num2,
        partLabel: "Part " + m[2],
        subtitle: rest2
      };
    }
  }
  var bareRe = /\s+(\d+(?:\.\d+)?)(?=\s|$|[-–—:.,)!?])/g;
  var lastValid = null;
  var bm;
  while ((bm = bareRe.exec(clean)) !== null) {
    var candBase = clean.slice(0, bm.index).trim();
    var candNum = parseFloat(bm[1]);
    var candRest = clean.slice(bm.index + bm[0].length).replace(/^\s*[-–—]?\s*/, "").trim();
    if (candBase && wordCount(candBase) >= 2 && candNum < 1e3 && !isYearLike(candNum) && !NON_PART_SUFFIX_RE.test(candRest)) {
      lastValid = {
        base: candBase,
        baseKey: normalizeBase(candBase),
        partNum: candNum,
        partLabel: "Part " + bm[1],
        subtitle: candRest
      };
    }
  }
  if (lastValid) return lastValid;
  return null;
}
function naturalCompare(a, b) {
  var ax = String(a || "").toLowerCase().match(/(\d+(?:\.\d+)?|\D+)/g) || [];
  var bx = String(b || "").toLowerCase().match(/(\d+(?:\.\d+)?|\D+)/g) || [];
  var len = Math.max(ax.length, bx.length);
  for (var i = 0; i < len; i++) {
    var x = ax[i] || "";
    var y = bx[i] || "";
    if (x === y) continue;
    var nx = parseFloat(x);
    var ny = parseFloat(y);
    if (!isNaN(nx) && !isNaN(ny)) return nx - ny;
    return x < y ? -1 : 1;
  }
  return 0;
}
function sortParts(parts) {
  return parts.slice().sort(function(a, b) {
    var an = a.partNum;
    var bn = b.partNum;
    if (an != null && bn != null && an !== bn) return an - bn;
    if (an != null && bn == null) return -1;
    if (an == null && bn != null) return 1;
    return naturalCompare(a.title || "", b.title || "");
  });
}
function groupSeriesPosts(posts) {
  var input = Array.isArray(posts) ? posts : [];
  if (input.length === 0) return [];
  var groups = /* @__PURE__ */ Object.create(null);
  var groupOrder = [];
  var singles = [];
  var parsedByIndex = [];
  for (var i = 0; i < input.length; i++) {
    var p = input[i];
    var parsed = p && p.title ? parsePartTitle(p.title) : null;
    parsedByIndex.push(parsed);
    if (parsed && parsed.partNum != null) {
      var key = parsed.baseKey;
      if (!groups[key]) {
        groups[key] = { base: parsed.base, baseKey: key, parts: [], firstIndex: i };
        groupOrder.push(key);
      }
      groups[key].parts.push({
        title: p.title,
        link: p.link,
        image: p.image,
        tag: p.tag,
        cornerTag: p.cornerTag,
        _dur: p._dur || 0,
        partNum: parsed.partNum,
        partLabel: parsed.partLabel,
        subtitle: parsed.subtitle,
        index: i
      });
    } else {
      singles.push({ post: p, index: i, parsed });
    }
  }
  var liveGroups = /* @__PURE__ */ Object.create(null);
  for (var g = 0; g < groupOrder.length; g++) {
    var grp = groups[groupOrder[g]];
    if (grp.parts.length >= 2) {
      liveGroups[grp.baseKey] = grp;
    } else {
      for (var q = 0; q < grp.parts.length; q++) {
        var solo = grp.parts[q];
        singles.push({ post: input[solo.index], index: solo.index, parsed: parsedByIndex[solo.index] });
      }
    }
  }
  var attached = /* @__PURE__ */ Object.create(null);
  var remainingSingles = [];
  for (var s = 0; s < singles.length; s++) {
    var entry = singles[s];
    var post = entry.post;
    var titleNorm = normalizeBase(post && post.title);
    var joined = null;
    var joinLabel = null;
    if (titleNorm) {
      for (var k in liveGroups) {
        var lg = liveGroups[k];
        if (titleNorm === lg.baseKey) continue;
        if (titleNorm.indexOf(lg.baseKey + " ") === 0) {
          var rest = titleNorm.slice(lg.baseKey.length).trim();
          var restWords = rest ? rest.split(" ").length : 0;
          if (restWords >= 1 && restWords <= 6) {
            joined = lg;
            joinLabel = entry.parsed && entry.parsed.partLabel ? entry.parsed.partLabel : rest.split(" ").map(function(w) {
              return w.charAt(0).toUpperCase() + w.slice(1);
            }).join(" ");
            break;
          }
        }
      }
    }
    if (joined) {
      joined.parts.push({
        title: post.title,
        link: post.link,
        image: post.image,
        tag: post.tag,
        cornerTag: post.cornerTag,
        _dur: post._dur || 0,
        partNum: null,
        partLabel: joinLabel,
        subtitle: "",
        index: entry.index
      });
      attached[entry.index] = true;
    } else {
      remainingSingles.push(entry);
    }
  }
  var out = [];
  var emittedGroups = /* @__PURE__ */ Object.create(null);
  var singleByIndex = /* @__PURE__ */ Object.create(null);
  for (var r = 0; r < remainingSingles.length; r++) {
    singleByIndex[remainingSingles[r].index] = remainingSingles[r].post;
  }
  for (var i2 = 0; i2 < input.length; i2++) {
    if (singleByIndex[i2] !== void 0) {
      out.push(singleByIndex[i2]);
      continue;
    }
    if (attached[i2]) continue;
    var parsed2 = parsedByIndex[i2];
    if (parsed2 && parsed2.partNum != null && liveGroups[parsed2.baseKey]) {
      var lg2 = liveGroups[parsed2.baseKey];
      if (emittedGroups[lg2.baseKey]) continue;
      emittedGroups[lg2.baseKey] = true;
      var sorted = sortParts(lg2.parts);
      var first = sorted[0];
      var card = {
        title: first.title,
        link: first.link,
        image: first.image,
        tag: first.tag,
        _dur: first._dur || 0,
        cornerTag: sorted.length + " parts"
      };
      out.push(card);
      continue;
    }
    out.push(input[i2]);
  }
  return out;
}

// providers/pornhub/posts.ts
var URLS_ENDPOINT = "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://www.pornhub.org";
var PORNHUB_HOST_RE = /(?:^|\.)pornhub\.(?:org|com|net)$/i;
var memoryCache = { data: null, expiresAt: 0 };
var BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";
function decodeHtmlEntities2(input) {
  if (input == null) return "";
  var s = typeof input === "string" ? input : String(input);
  if (s.indexOf("&") === -1) return s;
  for (var pass = 0; pass < 2; pass++) {
    var next = decodeHtmlEntities(s);
    if (next === s) break;
    s = next;
  }
  return s;
}
function formatDuration(totalSeconds) {
  var s = Math.max(0, Math.floor(totalSeconds || 0));
  if (!s) return "";
  var h = Math.floor(s / 3600);
  var m = Math.floor(s % 3600 / 60);
  var sec = s % 60;
  var mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return (h > 0 ? h + ":" + mm : mm) + ":" + String(sec).padStart(2, "0");
}
function upgradePornhubImageUrl(url) {
  if (!url || typeof url !== "string") return "";
  let cleanUrl = decodeHtmlEntities2(url).trim().replace(/\\\//g, "/");
  if (!cleanUrl || /^data:/i.test(cleanUrl) || /^javascript:/i.test(cleanUrl)) return "";
  if (cleanUrl.startsWith("//")) cleanUrl = "https:" + cleanUrl;
  const qIdx = cleanUrl.indexOf("?");
  const queryPart = qIdx !== -1 ? cleanUrl.slice(qIdx).split("#")[0] : "";
  const hasTokenParam = /[?&](?:hdnea|token|sig|signature|expires)=/i.test(queryPart);
  const origMatch = cleanUrl.match(
    /(?:https?:\/\/[^\/]+)?(\/(?:c\d+\/)?videos\/\d+\/\d+\/\d+\/original\/[^\/?#]+\.(?:jpe?g|png|webp))/i
  );
  if (origMatch && origMatch[1]) {
    return "https://ei.phncdn.com" + origMatch[1] + (hasTokenParam ? queryPart : "");
  }
  if (cleanUrl.includes("pix-egi.phncdn.com") || cleanUrl.includes("ei.phncdn.com") || cleanUrl.includes("pix-fl.phncdn.com") && cleanUrl.includes("hdnea=")) {
    return cleanUrl;
  }
  if (cleanUrl.includes("pix-cdn77.phncdn.com") && cleanUrl.includes("hdnea=")) {
    return cleanUrl.replace("pix-cdn77.phncdn.com", "pix-fl.phncdn.com");
  }
  return normalizeSafeHttpUrl(cleanUrl) || cleanUrl;
}
function extractViewkey(link) {
  const m = String(link || "").match(/viewkey=([a-zA-Z0-9]+)/i);
  return m ? m[1] : null;
}
function canonicalPornhubLink(rawLink, baseUrl) {
  var s = String(rawLink || "").trim();
  if (!s) return "";
  var vk = extractViewkey(s);
  if (vk) return baseUrl.replace(/\/+$/, "") + "/view_video.php?viewkey=" + vk;
  return normalizeSafeHttpUrl(s, baseUrl);
}
function dedupeByViewkey(posts) {
  var seen = {};
  var out = [];
  var arr = Array.isArray(posts) ? posts : [];
  for (var i = 0; i < arr.length; i++) {
    var p = arr[i];
    if (!p || !p.link) continue;
    var vk = extractViewkey(p.link);
    var key = vk ? "vk:" + vk.toLowerCase() : String(p.link).split("#")[0].replace(/\/+$/, "").toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    out.push(p);
  }
  return out;
}
function parseApiDuration(text) {
  var parts = String(text || "").split(":").map(function(p) {
    return parseInt(p, 10) || 0;
  });
  if (parts.length === 0) return 0;
  var s = 0;
  for (var i = 0; i < parts.length; i++) s = s * 60 + parts[i];
  return s;
}
async function getBase(kvStore, axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var custom = await kvStore.get("baseUrlOverride");
      var validCustom = normalizeValidOrigin(custom);
      if (validCustom) {
        return { baseUrl: validCustom, hasOverride: true };
      }
    } catch (e) {
    }
  }
  var now = Date.now();
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var learned = await kvStore.get("pornhub_learnedDomain");
      var validLearned = normalizeValidOrigin(learned, { allowedHostRe: PORNHUB_HOST_RE });
      if (validLearned) {
        return { baseUrl: validLearned, hasOverride: false };
      }
    } catch (e) {
    }
  }
  if (memoryCache.data && now < memoryCache.expiresAt) {
    var cachedEntry = memoryCache.data["pornhub"];
    var validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: PORNHUB_HOST_RE
    });
    if (validMem) {
      return { baseUrl: validMem, hasOverride: false };
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        var cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          var validCached = normalizeValidOrigin(String(cached.url), {
            allowedHostRe: PORNHUB_HOST_RE
          });
          if (validCached) {
            return { baseUrl: validCached, hasOverride: false };
          }
        }
      }
    } catch (e) {
    }
  }
  memoryCache.data = { pornhub: { url: DEFAULT_BASE_URL } };
  memoryCache.expiresAt = now + 3e5;
  if (axios && typeof axios.get === "function") {
    raceWithTimeout(axios.get(URLS_ENDPOINT, { timeout: 2500 }), 2500).then(function(res) {
      if (res && res.data && typeof res.data === "object") {
        memoryCache.data = res.data;
        memoryCache.expiresAt = Date.now() + 36e5;
        var entry = res.data["pornhub"];
        var cleanUrl = normalizeValidOrigin(entry && entry.url, {
          allowedHostRe: PORNHUB_HOST_RE
        });
        if (cleanUrl && kvStore && typeof kvStore.set === "function") {
          Promise.resolve(
            kvStore.set(BASE_CACHE_KEY, JSON.stringify({ url: cleanUrl, expiresAt: Date.now() + 36e5 }))
          ).catch(function() {
          });
        }
      }
    }).catch(function() {
    });
  }
  return { baseUrl: DEFAULT_BASE_URL, hasOverride: false };
}
function getDistinctMirrors(baseUrl) {
  var list = [baseUrl, DEFAULT_BASE_URL, "https://rt.pornhub.com"];
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var valid = normalizeValidOrigin(list[i], { allowedHostRe: PORNHUB_HOST_RE }) || normalizeValidOrigin(list[i]);
    if (valid && out.indexOf(valid) === -1) out.push(valid);
  }
  return out.slice(0, 3);
}
function isGoodThumb(url) {
  return !!(url && (url.includes("ei.phncdn.com") || url.includes("pix-egi.phncdn.com") || url.includes("pix-fl.phncdn.com") && url.includes("hdnea=")));
}
function pickBestThumb(v) {
  if (!v) return "";
  var candidates = [v.default_thumb, v.thumb];
  if (v.thumbs && Array.isArray(v.thumbs)) {
    for (var ti = 0; ti < v.thumbs.length; ti++) {
      if (v.thumbs[ti] && v.thumbs[ti].src) candidates.push(v.thumbs[ti].src);
    }
  }
  for (var ci = 0; ci < candidates.length; ci++) {
    var cand = candidates[ci];
    if (cand && typeof cand === "string" && cand.includes("/original/")) {
      var up = upgradePornhubImageUrl(cand);
      if (up && up.includes("ei.phncdn.com")) return up;
    }
  }
  for (var ci2 = 0; ci2 < candidates.length; ci2++) {
    var cand2 = candidates[ci2];
    if (cand2 && typeof cand2 === "string") {
      var up2 = upgradePornhubImageUrl(cand2);
      if (isGoodThumb(up2)) return up2;
    }
  }
  return upgradePornhubImageUrl(v.default_thumb || v.thumb || "");
}
async function searchApi(query, page, opts) {
  var axios = opts.axios;
  var commonHeaders = opts.commonHeaders;
  var signal = opts.signal;
  var baseUrl = opts && opts.baseUrl || DEFAULT_BASE_URL;
  var kvStore = opts.kvStore;
  var hasOverride = !!(opts && opts.hasOverride);
  var minDuration = typeof opts.minDuration === "number" ? opts.minDuration : 0;
  if (signal && signal.aborted) return null;
  var mirrors = getDistinctMirrors(baseUrl);
  var filterTag = opts && opts.filterTag ? String(opts.filterTag).trim() : "";
  var filter3D = !!(opts && opts.filter3D);
  var filterCatRe = opts && opts.filterCatRe ? opts.filterCatRe : null;
  var queryPart = "";
  if (filterTag && query) {
    queryPart = "tags[]=" + encodeURIComponent(filterTag) + "&search=" + encodeURIComponent(query) + "&page=" + Math.max(1, page || 1) + "&thumbsize=large_hd";
  } else if (filterTag) {
    queryPart = "tags[]=" + encodeURIComponent(filterTag) + "&page=" + Math.max(1, page || 1) + "&thumbsize=large_hd";
  } else if (query) {
    queryPart = "search=" + encodeURIComponent(query) + "&page=" + Math.max(1, page || 1) + "&thumbsize=large_hd";
  } else {
    queryPart = "ordering=mostviewed&period=weekly&page=" + Math.max(1, page || 1) + "&thumbsize=large_hd";
  }
  var winner = null;
  var gotLegitEmpty = false;
  var activeOrigin = baseUrl;
  for (var mi = 0; mi < mirrors.length && winner === null && !gotLegitEmpty; mi++) {
    if (signal && signal.aborted) return null;
    var curBase = mirrors[mi];
    var apiUrl = curBase + "/webmasters/search?" + queryPart;
    for (var attempt = 0; attempt < 2; attempt++) {
      if (signal && signal.aborted) return null;
      try {
        var res = await raceWithTimeout(
          axios.get(apiUrl, {
            timeout: 5e3,
            headers: buildDesktopHeaders(commonHeaders, {
              Accept: "application/json",
              Referer: curBase + "/"
            }),
            signal,
            maxRedirects: 5
          }),
          5e3,
          signal
        );
        var finalUrl = extractFinalUrl(res, apiUrl);
        if (finalUrl) {
          var origin = normalizeValidOrigin(finalUrl, { allowedHostRe: PORNHUB_HOST_RE });
          if (origin) {
            activeOrigin = origin;
            if (!hasOverride && origin !== baseUrl && kvStore && typeof kvStore.set === "function") {
              await Promise.resolve(kvStore.set("pornhub_learnedDomain", origin)).catch(function() {
              });
            }
          }
        }
        var data = res && res.data;
        if (typeof data === "string") {
          try {
            data = JSON.parse(data);
          } catch (e) {
            break;
          }
        }
        if (!data || typeof data !== "object") {
          break;
        }
        if (String(data.code) === "2001") {
          gotLegitEmpty = true;
          winner = [];
          break;
        }
        if (data.code) {
          if (attempt === 0) {
            await new Promise(function(r) {
              setTimeout(r, 300);
            });
            continue;
          }
          break;
        }
        var vids = data.videos;
        if (!Array.isArray(vids)) break;
        if (vids.length === 0) {
          gotLegitEmpty = true;
        }
        winner = vids;
        break;
      } catch (err) {
        if (isAbortError(err, signal)) return null;
        var status = err && err.response && err.response.status;
        if (status === 404 || status === 410) break;
        if ((!status || status >= 500 || status === 429) && attempt === 0) {
          await new Promise(function(r) {
            setTimeout(r, status === 429 ? 500 : 250);
          });
          continue;
        }
        break;
      }
    }
  }
  if (winner === null) {
    return null;
  }
  if (winner.length === 0) {
    if (gotLegitEmpty && opts && typeof opts.onEmpty === "function") {
      opts.onEmpty();
    }
    return [];
  }
  var posts = [];
  var seen = {};
  for (var i = 0; i < winner.length; i++) {
    var v = winner[i] || {};
    var link = canonicalPornhubLink(v.url || "", activeOrigin || baseUrl);
    if (!link) continue;
    var vk = extractViewkey(link);
    var dedupeKey = vk ? "vk:" + vk.toLowerCase() : link.toLowerCase();
    if (seen[dedupeKey]) continue;
    seen[dedupeKey] = true;
    var title = decodeHtmlEntities2(v.title || "").trim();
    if (!title) continue;
    if (filter3D && !isReal3DVideo(v, title)) continue;
    if (filterCatRe && !matchesVideoCategory(v, title, filterCatRe)) continue;
    var image = pickBestThumb(v);
    var durationSec = parseApiDuration(v.duration);
    if (minDuration > 0 && durationSec > 0 && durationSec < minDuration) continue;
    var durationText = formatDuration(durationSec) || v.duration || void 0;
    posts.push({
      title,
      link,
      image,
      tag: durationText,
      _dur: durationSec,
      cornerTag: durationText
    });
  }
  var cdn77NeedsFix = [];
  for (var pi = 0; pi < posts.length; pi++) {
    var p = posts[pi];
    if (p.image && p.image.includes("pix-cdn77.phncdn.com")) {
      var vkFix = extractViewkey(p.link);
      if (vkFix) cdn77NeedsFix.push({ post: p, viewkey: vkFix });
    }
  }
  if (cdn77NeedsFix.length > 0 && !(signal && signal.aborted)) {
    var fixBase = normalizeValidOrigin(activeOrigin, { allowedHostRe: PORNHUB_HOST_RE }) || DEFAULT_BASE_URL;
    var maxFix = Math.min(cdn77NeedsFix.length, 12);
    var thumbSizes = ["large_hd", "large", "medium"];
    for (var fi = 0; fi < maxFix; fi += 2) {
      if (signal && signal.aborted) break;
      var batch = cdn77NeedsFix.slice(fi, fi + 2);
      await Promise.all(
        batch.map(async function(item) {
          for (var ti = 0; ti < thumbSizes.length; ti++) {
            if (signal && signal.aborted) break;
            try {
              var fixUrl = fixBase + "/webmasters/video_by_id?id=" + encodeURIComponent(item.viewkey) + "&thumbsize=" + thumbSizes[ti];
              var fixRes = await raceWithTimeout(
                axios.get(fixUrl, {
                  headers: buildDesktopHeaders(commonHeaders, {
                    Accept: "application/json",
                    Referer: fixBase + "/"
                  }),
                  signal,
                  timeout: 5e3
                }),
                5e3,
                signal
              );
              var fData = fixRes && fixRes.data;
              if (typeof fData === "string") {
                try {
                  fData = JSON.parse(fData);
                } catch (e) {
                  fData = null;
                }
              }
              var vData = fData && fData.video;
              if (vData) {
                var resolvedImg = pickBestThumb(vData);
                if (isGoodThumb(resolvedImg)) {
                  item.post.image = resolvedImg;
                  break;
                }
              }
            } catch (e) {
              if (isAbortError(e, signal)) break;
              var st = e && e.response && e.response.status;
              if (st === 404 || st === 410) break;
            }
          }
        })
      );
    }
  }
  return posts;
}
function getCategory(filter) {
  return categories_config_default.categories.find(function(category) {
    return category.filter === filter;
  });
}
var PH_3D_TAG_RE = /^(3d|3d[\s-]?animation|3d[\s-]?hentai|3d[\s-]?porn|3d[\s-]?cgi|3d[\s-]?sex|3d[\s-]?cartoon|3d[\s-]?model|3d[\s-]?art|3dx|sfm|source[\s-]?filmmaker|s2fm|blender|mmd|mikumikudance|cgi|koikatsu|honey[\s-]?select|virt[\s-]?a[\s-]?mate|vam|daz|daz3d|daz[\s-]?3d|unreal[\s-]?engine)$/i;
var PH_3D_TITLE_RE = /\b(3d|sfm|source filmmaker|s2fm|blender|mmd|cgi|koikatsu|honey select|virt-?a-?mate|vam|daz3d|daz 3d|3dx|being a dik|treasure of nadia|lust epidemic|milfy city|freshwomen|wild life|subverse)\b/i;
function isReal3DVideo(v, decodedTitle) {
  var title = decodedTitle || String(v && v.title || "");
  if (PH_3D_TITLE_RE.test(title)) return true;
  var tags = v && Array.isArray(v.tags) ? v.tags : [];
  for (var i = 0; i < tags.length; i++) {
    var tName = String(tags[i] && tags[i].tag_name || tags[i] || "").trim();
    if (PH_3D_TAG_RE.test(tName)) return true;
  }
  return false;
}
function matchesVideoCategory(v, decodedTitle, re) {
  if (!re) return true;
  var parts = [decodedTitle || String(v && v.title || "")];
  var tags = v && Array.isArray(v.tags) ? v.tags : [];
  for (var i = 0; i < tags.length; i++) {
    parts.push(String(tags[i] && tags[i].tag_name || tags[i] || ""));
  }
  return re.test(parts.join(" "));
}
var PH_3D_HOME_TAGS = [
  "3d",
  "3d-animation",
  "3d-hentai",
  "3d-porn",
  "sfm",
  "source-filmmaker",
  "blender",
  "mmd",
  "koikatsu",
  "virt-a-mate"
];
var PH_3D_CAT_SPECS = {
  family: {
    re: /\b(family|families|stepfamily|step family|incest|taboo)\b/i,
    terms: ["search:family 3d", "search:stepfamily 3d", "tag:3d:family", "search:family sfm", "search:family blender"]
  },
  incest: {
    re: /\b(incest|family|stepfamily|taboo)\b/i,
    terms: ["search:taboo 3d", "search:family 3d", "search:stepfamily 3d", "tag:3d:taboo", "search:taboo sfm"]
  },
  rel_sister: {
    re: /\b(sister|sisters|stepsister|stepsisters|stepsis|sis|cousin)\b/i,
    terms: ["search:stepsister 3d", "search:sister 3d", "search:cousin 3d", "tag:3d:sister", "search:sister sfm", "search:sister blender"]
  },
  rel_brother: {
    re: /\b(brother|brothers|stepbrother|stepbrothers|stepbro|bro)\b/i,
    terms: ["search:stepbro 3d", "search:brother 3d", "search:stepbrother 3d", "search:brother sfm"]
  },
  rel_mom: {
    re: /\b(mom|moms|mother|mothers|stepmom|stepmother|mommy|milf)\b/i,
    terms: ["search:mom 3d", "search:stepmom 3d", "tag:3d:mom", "search:milf 3d", "search:mom sfm", "search:mom blender"]
  },
  rel_daughter: {
    re: /\b(daughter|daughters|stepdaughter|granddaughter)\b/i,
    terms: ["search:daughter 3d", "search:stepdaughter 3d", "tag:3d:daughter"]
  },
  rel_father: {
    re: /\b(father|dad|dads|stepfather|stepdad|daddy|dilf)\b/i,
    terms: ["tag:3d:daddy", "search:daddy 3d", "search:stepdad 3d", "tag:3d:dad", "tag:3d:stepdad"]
  },
  rel_aunt: {
    re: /\b(aunt|aunts|auntie|aunty|stepaunt|step aunt)\b/i,
    terms: ["search:aunt 3d", "search:auntie 3d", "search:aunt sfm"]
  },
  rel_grandma: {
    re: /\b(grandma|grandmother|granny|grannies|gilf)\b/i,
    terms: ["search:granny 3d", "tag:3d:grandma", "tag:3d:granny", "search:grandma animation"]
  },
  rel_grandpa: {
    re: /\b(grandpa|grandfather|grandad|old man)\b/i,
    terms: ["search:old man 3d hentai", "search:old man 3d", "search:grandpa 3d", "search:grandfather 3d"]
  },
  rel_son: {
    re: /\b(son|sons|stepson|grandson)\b/i,
    terms: ["search:stepson 3d", "search:son 3d", "tag:3d:son", "search:son sfm"]
  },
  rel_other: {
    re: /\b(uncle|niece|nephew)\b/i,
    terms: ["tag:3d:uncle", "tag:3d:nephew", "tag:3d-hentai:uncle", "tag:3d-hentai:nephew", "search:uncle 3d", "search:niece 3d", "search:nephew 3d"]
  }
};
function run3DSpecTerm(term, sp, apiOpts, catRe, onEmpty) {
  var opts = Object.assign({}, apiOpts, {
    filter3D: true,
    minDuration: 120,
    filterCatRe: catRe || null,
    onEmpty: onEmpty || null
  });
  if (term.indexOf("tag:") === 0) {
    var rest = term.slice(4);
    var colon = rest.indexOf(":");
    if (colon === -1) {
      opts.filterTag = rest;
      return searchApi("", sp, opts);
    }
    opts.filterTag = rest.slice(0, colon);
    return searchApi(rest.slice(colon + 1), sp, opts);
  }
  var q = term.indexOf("search:") === 0 ? term.slice(7) : term;
  return searchApi(q, sp, opts);
}
async function get3DPostsForFilter(filter, page, apiOpts) {
  var kvStore = apiOpts && apiOpts.kvStore;
  var signal = apiOpts && apiOpts.signal;
  if (filter === "homepage" || !filter) {
    return getPooledSearchPage({
      kvStore,
      query: "pornhub_3d_home_v2",
      page,
      minDuration: 120,
      terms: PH_3D_HOME_TAGS.map(function(t) {
        return "tag:" + t;
      }),
      shouldStop: function() {
        return !!(signal && signal.aborted);
      },
      fetchTermPage: function(term, sp) {
        return run3DSpecTerm(term, sp, apiOpts, null);
      }
    });
  }
  var spec = PH_3D_CAT_SPECS[filter];
  var catTerms = spec ? spec.terms : ["tag:3d:" + filter.replace(/^rel_/, ""), "search:" + filter.replace(/^rel_/, "") + " 3d"];
  var catRe = spec ? spec.re : null;
  var deadCatTerms = {};
  return getPooledSearchPage({
    kvStore,
    query: "pornhub_3d_cat_v3_" + filter,
    page,
    minDuration: 120,
    terms: catTerms,
    shouldStop: function() {
      return !!(signal && signal.aborted);
    },
    shouldRetireTerm: function(term) {
      return !!deadCatTerms[term];
    },
    fetchTermPage: function(term, sp) {
      return run3DSpecTerm(term, sp, apiOpts, catRe, function() {
        deadCatTerms[term] = true;
      });
    }
  });
}
var getPostsImpl = async function(params) {
  if (!params) return { posts: [], threeDOn: false };
  var filter = params.filter;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;
  if (!providerContext || !providerContext.axios) return { posts: [], threeDOn: false };
  var axios = providerContext.axios;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;
  if (signal && signal.aborted) return { posts: [], threeDOn: false };
  var baseInfo = await getBase(kvStore, axios);
  var baseUrl = baseInfo.baseUrl;
  var hasOverride = baseInfo.hasOverride;
  var category = getCategory(filter);
  var apiOpts = {
    axios,
    commonHeaders,
    signal,
    baseUrl,
    kvStore,
    hasOverride,
    minDuration: 0
  };
  if (await is3DOn(kvStore)) {
    return {
      posts: await get3DPostsForFilter(filter, page, apiOpts) || [],
      threeDOn: true
    };
  }
  if (category && category.mode === "keep_existing") {
    var famPosts = await searchApi("family", page, apiOpts) || [];
    return {
      posts: await dedupeAcrossPages(kvStore, "pornhub:family", dedupeByViewkey(famPosts), page),
      threeDOn: false
    };
  }
  if (category && category.mode === "random_feed") {
    var homePosts = await searchApi("", page, apiOpts) || [];
    return {
      posts: await dedupeAcrossPages(kvStore, "pornhub:homepage", dedupeByViewkey(homePosts), page),
      threeDOn: false
    };
  }
  if (category && category.mode === "multi_query") {
    var queries = Array.isArray(category.xvideosQueries) ? category.xvideosQueries : [];
    if (queries.length === 0) {
      return { posts: [], threeDOn: false };
    }
    var fetchTermPage = async function(tp) {
      var pageIndex = Math.max(0, tp - 1);
      var distinctQueries = [];
      var seenTerms = {};
      for (var qi = 0; qi < queries.length; qi++) {
        var term = String(queries[qi] || "").replace(/\+/g, " ").trim().toLowerCase();
        if (!term || seenTerms[term]) continue;
        seenTerms[term] = true;
        distinctQueries.push(term);
      }
      if (distinctQueries.length === 0) return [];
      var batchSize = 3;
      var numBatches = Math.max(1, Math.ceil(distinctQueries.length / batchSize));
      var batchIdx = pageIndex % numBatches;
      var sitePage = Math.floor(pageIndex / numBatches) + 1;
      var startIdx = batchIdx * batchSize;
      var selected = distinctQueries.slice(startIdx, startIdx + batchSize);
      var groups = await Promise.all(
        selected.map(function(term2) {
          return searchApi(term2, sitePage, apiOpts);
        })
      );
      var merged = [];
      var maxLen = 0;
      for (var g = 0; g < groups.length; g++) {
        var grp = groups[g] || [];
        maxLen = Math.max(maxLen, grp.length);
      }
      for (var i = 0; i < maxLen; i++) {
        for (var g2 = 0; g2 < groups.length; g2++) {
          var grp2 = groups[g2];
          if (grp2 && grp2[i]) merged.push(grp2[i]);
        }
      }
      return dedupeByViewkey(merged);
    };
    return {
      posts: await getPooledCategoryPage({
        kvStore,
        filter: "pornhub_v2_" + filter,
        page,
        minDuration: 0,
        fetchTermPage
      }),
      threeDOn: false
    };
  }
  return { posts: [], threeDOn: false };
};
var getPosts = async function(params) {
  if (!params) return [];
  var res = await getPostsImpl(params);
  var list = dedupeByViewkey(res.posts || []);
  return groupSeriesPosts(res.threeDOn ? keepLongEnough(list) : list);
};
function buildQueryFilterRe(normQuery) {
  var hasNonAscii = /[^\u0000-\u007f]/.test(normQuery);
  var qWords;
  if (hasNonAscii) {
    qWords = normQuery.replace(/[\s,.;:!?'"()\[\]{}\/\\|@#$%^&*+=<>~`_-]+/g, " ").trim().split(/\s+/).filter(function(w) {
      return w.length >= 2;
    });
  } else {
    qWords = normQuery.replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(function(w) {
      return w.length >= 2;
    });
  }
  if (qWords.length === 0) return null;
  var lookaheads = qWords.map(function(w) {
    var esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return hasNonAscii ? "(?=.*" + esc + ")" : "(?=.*\\b" + esc + "\\b)";
  }).join("");
  return new RegExp(lookaheads, "i");
}
var getSearchPostsImpl = async function(params) {
  if (!params) return { posts: [], threeDOn: false };
  var searchQuery = params.searchQuery;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;
  if (!providerContext || !providerContext.axios) return { posts: [], threeDOn: false };
  var axios = providerContext.axios;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;
  if (signal && signal.aborted) return { posts: [], threeDOn: false };
  var baseInfo = await getBase(kvStore, axios);
  var baseUrl = baseInfo.baseUrl;
  var hasOverride = baseInfo.hasOverride;
  var normQuery = String(searchQuery || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!normQuery) return { posts: [], threeDOn: false };
  var threeDOn = await is3DOn(kvStore);
  var apiOpts = {
    axios,
    commonHeaders,
    signal,
    baseUrl,
    kvStore,
    hasOverride,
    minDuration: 0
  };
  if (threeDOn) {
    var queryFilterRe = buildQueryFilterRe(normQuery);
    var sTerms = [
      "search:" + normQuery,
      "tag:3d:" + normQuery,
      "search:" + normQuery + " 3d",
      "search:" + normQuery + " sfm",
      "search:" + normQuery + " blender"
    ];
    var deadSearchTerms = {};
    var plainSearchEmpty = false;
    return {
      posts: await getPooledSearchPage({
        kvStore,
        query: "pornhub_3d_v3:" + normQuery,
        page,
        minDuration: 120,
        terms: sTerms,
        shouldStop: function() {
          return plainSearchEmpty || !!(signal && signal.aborted);
        },
        shouldRetireTerm: function(term) {
          return !!deadSearchTerms[term];
        },
        fetchTermPage: function(term, sp) {
          return run3DSpecTerm(term, sp, apiOpts, queryFilterRe, function() {
            deadSearchTerms[term] = true;
            if (term === "search:" + normQuery && sp === 1) {
              plainSearchEmpty = true;
            }
          });
        }
      }),
      threeDOn: true
    };
  }
  var fetchSitePage = function(sp) {
    return searchApi(normQuery, sp, apiOpts);
  };
  return {
    posts: await getPooledSearchPage({
      kvStore,
      query: "pornhub_v2:" + normQuery,
      page,
      minDuration: 0,
      shouldStop: function() {
        return !!(signal && signal.aborted);
      },
      fetchSitePage
    }),
    threeDOn: false
  };
};
var getSearchPosts = async function(params) {
  if (!params) return [];
  var res = await getSearchPostsImpl(params);
  var list = dedupeByViewkey(res.posts || []);
  return groupSeriesPosts(res.threeDOn ? keepLongEnough(list) : list);
};
