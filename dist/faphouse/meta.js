// @vega-provider faphouse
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

// providers/faphouse/meta.ts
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

// providers/faphouse/posts.ts
function pickBestSrcsetUrl(srcset) {
  if (!srcset || typeof srcset !== "string") return "";
  let bestUrl = "";
  let bestScore = -1;
  const parts = srcset.split(",");
  for (const part of parts) {
    const tokens = part.trim().split(/\s+/);
    if (tokens.length === 0) continue;
    const url = normalizeSafeHttpUrl(decodeHtmlEntities(tokens[0]));
    if (!url) continue;
    let score = 1;
    if (tokens[1]) {
      const desc = tokens[1].toLowerCase();
      if (desc.endsWith("x")) {
        const mult = parseFloat(desc.slice(0, -1));
        if (Number.isFinite(mult)) score = mult * 1e3;
      } else if (desc.endsWith("w")) {
        const width = parseFloat(desc.slice(0, -1));
        if (Number.isFinite(width)) score = width;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestUrl = url;
    }
  }
  return bestUrl;
}
function upgradeFaphouseImageUrl(src, srcset, posterSrc) {
  if (posterSrc && typeof posterSrc === "string") {
    const normalizedPoster = normalizeSafeHttpUrl(decodeHtmlEntities(posterSrc));
    if (normalizedPoster) return normalizedPoster;
  }
  if (srcset && typeof srcset === "string") {
    const best = pickBestSrcsetUrl(srcset);
    if (best) return best;
  }
  if (!src || typeof src !== "string") return "";
  return normalizeSafeHttpUrl(decodeHtmlEntities(src));
}

// providers/faphouse/meta.ts
var FALLBACK_ICON = "https://faphouse.com/favicon.ico";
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
function parseDurationSeconds(text) {
  if (!text) return 0;
  const match = text.match(/\d+:\d{1,2}:\d{2}|\d+:\d{2}/);
  if (!match) return 0;
  const parts = match[0].split(":").map((p) => parseInt(p, 10) || 0);
  let s = 0;
  for (let i = 0; i < parts.length; i++) s = s * 60 + parts[i];
  return s;
}
var getMeta = async function({
  link,
  signal,
  providerContext
}) {
  const { axios, cheerio, kvStore, commonHeaders } = providerContext || {};
  if (!axios || !cheerio || !link) {
    return { title: "FapHouse Video", type: "movie", linkList: [] };
  }
  let safeWebUrl = link || "";
  try {
    if (signal && signal.aborted) {
      return { title: "FapHouse Video", type: "movie", linkList: [] };
    }
    const baseUrl = await getBaseUrl(kvStore, axios);
    let targetUrl = link;
    if (!targetUrl.startsWith("http")) {
      targetUrl = `${baseUrl}${targetUrl.startsWith("/") ? "" : "/"}${targetUrl}`;
    } else {
      targetUrl = rewriteToBase(targetUrl, baseUrl);
    }
    safeWebUrl = targetUrl;
    let sessionCookie = "";
    if (isSameOrigin(targetUrl, baseUrl) && kvStore && typeof kvStore.get === "function") {
      try {
        sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
      } catch {
      }
    }
    const headers = buildDesktopHeaders(commonHeaders, {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      Referer: `${baseUrl}/`,
      ...isSameOrigin(targetUrl, baseUrl) ? { Cookie: buildCookieHeader(sessionCookie) } : {}
    });
    const res = await raceWithTimeout(
      axios.get(targetUrl, {
        headers,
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
    if (!html) {
      throw new Error("Empty HTML response");
    }
    const $ = cheerio.load(html);
    let title = $("h1").first().text().trim() || $("meta[property='og:title']").attr("content") || $("title").text().trim() || "FapHouse Video";
    title = decodeHtmlEntities(title).replace(/\s*\|\s*Faphouse.*$/i, "").trim();
    const posterAttr = $("meta[property='og:image']").attr("content") || $("video#video-trailer").attr("poster") || $("video#video-trailer[data-poster-src]").attr("data-poster-src") || $(".video-player [data-poster-src], .player [data-poster-src], #player [data-poster-src]").first().attr("data-poster-src") || $("img.t-i").first().attr("src") || "";
    const poster = upgradeFaphouseImageUrl(posterAttr);
    let synopsis = $("meta[property='og:description']").attr("content") || $("meta[name='description']").attr("content") || "";
    synopsis = decodeHtmlEntities(synopsis).trim();
    if (!synopsis) {
      synopsis = `Watch ${title} in HD on FapHouse.`;
    }
    const tags = [];
    $(".video-info-details__categories a.vid-c[href*='/c/']").each((_, a) => {
      const t = $(a).text().trim();
      if (t && !tags.includes(t) && !t.includes("All") && t.length < 30) {
        tags.push(t);
      }
    });
    const cast = [];
    $(
      ".video-info-details__studio-link, .video-info-details__categories a.vid-c[href*='/models/'], .video-info-details__categories a.vid-c[href*='/pornstars/']"
    ).each((_, a) => {
      const name = $(a).text().trim();
      if (name && !cast.includes(name) && !name.includes("Join") && !name.includes("See more")) {
        cast.push(name);
      }
    });
    let durationSec = 0;
    let hasDuration = false;
    const views = 1500;
    const vsMatch = html.match(
      /<script\b[^>]*\bid=(["'])view-state-data\1[^>]*>([\s\S]*?)<\/script>/i
    );
    if (vsMatch && vsMatch[2]) {
      try {
        const vs = JSON.parse(vsMatch[2]);
        if (vs && typeof vs === "object" && vs.video && typeof vs.video === "object") {
          if (typeof vs.video.duration === "number" && vs.video.duration > 0) {
            durationSec = vs.video.duration;
            hasDuration = true;
          }
          if (Array.isArray(vs.video.pornstarNames)) {
            vs.video.pornstarNames.forEach((n) => {
              if (n && !cast.includes(n)) cast.push(n);
            });
          }
          if (vs.video.studioName && !cast.includes(vs.video.studioName)) {
            cast.push(vs.video.studioName);
          }
        }
      } catch {
      }
    }
    if (!hasDuration) {
      const durEl = $(".t-vi span, .video-info__duration").first().text().trim();
      if (durEl) {
        const parsed = parseDurationSeconds(durEl);
        if (parsed > 0) {
          durationSec = parsed;
          hasDuration = true;
        }
      }
    }
    if (!hasDuration) {
      durationSec = 600;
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
      rating: "8.5/10",
      views,
      duration: durationSec,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: title || "Watch Full Video",
              link: safeWebUrl,
              type: "movie"
            }
          ]
        }
      ]
    };
  } catch (err) {
    if (isAbortError(err, signal)) {
      return { title: "FapHouse Video", type: "movie", linkList: [] };
    }
    const fallbackTitle = "FapHouse Video";
    return {
      title: fallbackTitle,
      synopsis: `Watch ${fallbackTitle} on FapHouse.`,
      image: FALLBACK_ICON,
      poster: FALLBACK_ICON,
      imdbId: "",
      type: "movie",
      tags: ["HD", "Adult"],
      cast: [],
      rating: "8.0/10",
      views: 1e3,
      duration: 600,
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
