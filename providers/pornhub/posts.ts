import { Post, ProviderContext } from "../types";
import config from "../categories.config.json";
import {
  is3DOn,
  dedupeAcrossPages,
  keepLongEnough,
  getPooledCategoryPage,
  getPooledSearchPage,
} from "../threeD";
import { groupSeriesPosts } from "../series";

"use strict";

var URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://www.pornhub.org";
var memoryCache = { data: null, expiresAt: 0 };
var BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";
var HTTP_ORIGIN_RE = /^https?:\/\//i;

var NAMED_ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  ndash: "\u2013", mdash: "\u2014", lsquo: "\u2018", rsquo: "\u2019",
  ldquo: "\u201c", rdquo: "\u201d", hellip: "\u2026", copy: "\u00a9",
  reg: "\u00ae", trade: "\u2122", times: "\u00d7", divide: "\u00f7",
  larr: "\u2190", rarr: "\u2192", uarr: "\u2191", darr: "\u2193",
  Agrave: "\u00c0", Aacute: "\u00c1", Acirc: "\u00c2", Atilde: "\u00c3",
  Auml: "\u00c4", Ccedil: "\u00c7", Egrave: "\u00c8", Eacute: "\u00c9",
  Ecirc: "\u00ca", Iacute: "\u00cd", Ntilde: "\u00d1", Oacute: "\u00d3",
  Ouml: "\u00d6", Uacute: "\u00da", Uuml: "\u00dc",
  agrave: "\u00e0", aacute: "\u00e1", acirc: "\u00e2", atilde: "\u00e3",
  auml: "\u00e4", ccedil: "\u00e7", egrave: "\u00e8", eacute: "\u00e9",
  ecirc: "\u00ea", iacute: "\u00ed", ntilde: "\u00f1", oacute: "\u00f3",
  ouml: "\u00f6", uacute: "\u00fa", uuml: "\u00fc", szlig: "\u00df",
};

function decodeHtmlEntities(input) {
  var s = String(input == null ? "" : input);
  if (s.indexOf("&") === -1) return s;
  for (var pass = 0; pass < 2; pass++) {
    var next = s.replace(/&(#x[0-9a-f]+|#\d+|[a-zA-Z]+);/g, function (full, ent) {
      if (ent.charAt(0) === "#") {
        var cp = ent.charAt(1) === "x" || ent.charAt(1) === "X"
          ? parseInt(ent.slice(2), 16)
          : parseInt(ent.slice(1), 10);
        if (!isNaN(cp) && cp > 0 && cp <= 0x10ffff) {
          try { return String.fromCodePoint(cp); } catch (e) { return full; }
        }
        return full;
      }
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, ent)
        ? NAMED_ENTITIES[ent]
        : full;
    });
    if (next === s) break;
    s = next;
  }
  return s;
}

function formatDuration(totalSeconds) {
  var s = Math.max(0, Math.floor(totalSeconds || 0));
  if (!s) return "";
  var h = Math.floor(s / 3600);
  var m = Math.floor((s % 3600) / 60);
  var sec = s % 60;
  var mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return (h > 0 ? h + ":" + mm : mm) + ":" + String(sec).padStart(2, "0");
}

export function upgradePornhubImageUrl(url: string): string {
  if (!url || typeof url !== "string") return "";
  let cleanUrl = decodeHtmlEntities(url).trim().replace(/\\\//g, "/");
  if (!cleanUrl || /^data:/i.test(cleanUrl) || /^javascript:/i.test(cleanUrl)) return "";
  if (cleanUrl.startsWith("//")) cleanUrl = "https:" + cleanUrl;

  const origMatch = cleanUrl.match(
    /(?:https?:\/\/[^\/]+)?(\/(?:c\d+\/)?videos\/\d+\/\d+\/\d+\/original\/[^\/?#]+\.(?:jpe?g|png|webp))/i
  );
  if (origMatch && origMatch[1]) {
    return "https://ei.phncdn.com" + origMatch[1];
  }

  if (
    cleanUrl.includes("pix-egi.phncdn.com") ||
    cleanUrl.includes("ei.phncdn.com") ||
    (cleanUrl.includes("pix-fl.phncdn.com") && cleanUrl.includes("hdnea="))
  ) {
    return cleanUrl;
  }

  if (cleanUrl.includes("pix-cdn77.phncdn.com") && cleanUrl.includes("hdnea=")) {
    return cleanUrl.replace("pix-cdn77.phncdn.com", "pix-fl.phncdn.com");
  }

  return cleanUrl;
}

function extractViewkey(link: string): string | null {
  const m = String(link || "").match(/viewkey=([a-zA-Z0-9]+)/i);
  return m ? m[1] : null;
}

function canonicalPornhubLink(rawLink: string, baseUrl: string): string {
  var s = String(rawLink || "").trim();
  if (!s) return "";
  var vk = extractViewkey(s);
  if (vk) return baseUrl.replace(/\/+$/, "") + "/view_video.php?viewkey=" + vk;
  if (s.startsWith("//")) return "https:" + s;
  if (HTTP_ORIGIN_RE.test(s)) return s;
  return baseUrl.replace(/\/+$/, "") + (s.startsWith("/") ? "" : "/") + s;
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
  var parts = String(text || "").split(":").map(function (p) {
    return parseInt(p, 10) || 0;
  });
  if (parts.length === 0) return 0;
  var s = 0;
  for (var i = 0; i < parts.length; i++) s = s * 60 + parts[i];
  return s;
}

function compareTitle(a, b) {
  var ax = String(a).toLowerCase().split(/(\d+)/);
  var bx = String(b).toLowerCase().split(/(\d+)/);
  for (var i = 0; i < Math.max(ax.length, bx.length); i++) {
    if (ax[i] === undefined) return -1;
    if (bx[i] === undefined) return 1;
    if (ax[i] === bx[i]) continue;
    var an = Number(ax[i]);
    var bn = Number(bx[i]);
    if (!isNaN(an) && !isNaN(bn)) return an - bn;
    return ax[i] < bx[i] ? -1 : 1;
  }
  return 0;
}

async function getBase(kvStore, axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string") {
        var cleanCustom = custom.trim().replace(/\/+$/, "");
        if (cleanCustom && HTTP_ORIGIN_RE.test(cleanCustom) && cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  var now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    var cachedEntry = memoryCache.data["pornhub"];
    if (cachedEntry && cachedEntry.url && HTTP_ORIGIN_RE.test(String(cachedEntry.url))) {
      return String(cachedEntry.url).trim().replace(/\/+$/, "");
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      var cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        var cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && HTTP_ORIGIN_RE.test(String(cached.url)) && cached.expiresAt > now) {
          return String(cached.url).trim().replace(/\/+$/, "");
        }
      }
    } catch (e) {}
    try {
      var learned = await kvStore.get("pornhub_learnedDomain");
      if (learned && typeof learned === "string" && HTTP_ORIGIN_RE.test(learned.trim())) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  memoryCache.data = { pornhub: { url: DEFAULT_BASE_URL } };
  memoryCache.expiresAt = now + 300000;
  if (axios && typeof axios.get === "function") {
    axios
      .get(URLS_ENDPOINT, { timeout: 2500 })
      .then(function (res) {
        if (res && res.data && typeof res.data === "object") {
          memoryCache.data = res.data;
          memoryCache.expiresAt = Date.now() + 3600000;
          var entry = res.data["pornhub"];
          if (
            entry &&
            entry.url &&
            HTTP_ORIGIN_RE.test(String(entry.url)) &&
            kvStore &&
            typeof kvStore.set === "function"
          ) {
            var cleanUrl = String(entry.url).trim().replace(/\/+$/, "");
            Promise.resolve(
              kvStore.set(BASE_CACHE_KEY, JSON.stringify({ url: cleanUrl, expiresAt: Date.now() + 3600000 }))
            ).catch(function () {});
          }
        }
      })
      .catch(function () {});
  }

  return DEFAULT_BASE_URL;
}

function getDistinctMirrors(baseUrl) {
  var list = [baseUrl, DEFAULT_BASE_URL, "https://de.pornhub.com"];
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var b = String(list[i] || "").trim().replace(/\/+$/, "");
    if (b && HTTP_ORIGIN_RE.test(b) && out.indexOf(b) === -1) out.push(b);
  }
  return out.slice(0, 2);
}

function isGoodThumb(url) {
  return !!(
    url &&
    (url.includes("ei.phncdn.com") ||
      url.includes("pix-egi.phncdn.com") ||
      (url.includes("pix-fl.phncdn.com") && url.includes("hdnea=")))
  );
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

// Primary-first API search with fallback to 1 distinct mirror (avoids 4-mirror
// storm / duplicate redirects to www.pornhub.org that caused rate-limits and
// timeouts).
async function searchApi(query, page, opts) {
  var axios = opts.axios;
  var commonHeaders = opts.commonHeaders;
  var signal = opts.signal;
  var baseUrl = (opts && opts.baseUrl) || DEFAULT_BASE_URL;
  var kvStore = opts.kvStore;

  if (signal && signal.aborted) return [];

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
  var activeOrigin = baseUrl;

  for (var mi = 0; mi < mirrors.length && !winner; mi++) {
    if (signal && signal.aborted) return [];
    var curBase = mirrors[mi];
    var apiUrl = curBase + "/webmasters/search?" + queryPart;
    for (var attempt = 0; attempt < 2; attempt++) {
      if (signal && signal.aborted) return [];
      try {
        var res = await axios.get(apiUrl, {
          timeout: 5500,
          headers: Object.assign({}, commonHeaders || {}, {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0",
          }),
          signal: signal,
          maxRedirects: 5,
        });
        if (res && res.request && res.request.responseURL && kvStore && typeof kvStore.set === "function") {
          try {
            var u = new URL(res.request.responseURL);
            var origin = u.origin.replace(/\/+$/, "");
            if (origin && HTTP_ORIGIN_RE.test(origin)) {
              activeOrigin = origin;
              if (origin !== baseUrl && !(opts && opts.hasOverride)) {
                Promise.resolve(kvStore.set("pornhub_learnedDomain", origin)).catch(function () {});
              }
            }
          } catch (e) {}
        }
        var data = res && res.data;
        if (typeof data === "string") {
          try {
            data = JSON.parse(data);
          } catch (e) {
            break;
          }
        }
        if (!data || typeof data !== "object" || data.code) {
          // API-level soft error (HTTP 200 with { code, message })
          if (attempt === 0) {
            await new Promise(function (r) { setTimeout(r, 300); });
            continue;
          }
          break;
        }
        var vids = data.videos;
        if (!Array.isArray(vids)) break;
        if (vids.length === 0 && !query) break;
        winner = vids;
        break;
      } catch (err) {
        if (signal && signal.aborted) return [];
        var status = err && err.response && err.response.status;
        if (status === 404 || status === 410) break;
        if ((!status || status >= 500 || status === 429) && attempt === 0) {
          await new Promise(function (r) { setTimeout(r, status === 429 ? 500 : 250); });
          continue;
        }
        break;
      }
    }
  }

  if (!winner || winner.length === 0) {
    if (opts && typeof opts.onEmpty === "function") opts.onEmpty();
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

    var title = decodeHtmlEntities(v.title || "").trim();
    if (!title) continue;

    if (filter3D && !isReal3DVideo(v, title)) continue;
    if (filterCatRe && !matchesVideoCategory(v, title, filterCatRe)) continue;

    var image = pickBestThumb(v);
    var durationSec = parseApiDuration(v.duration);
    if (durationSec > 0 && durationSec < 120) continue;
    var durationText = formatDuration(durationSec) || v.duration || undefined;
    posts.push({
      title: title,
      link: link,
      image: image,
      tag: durationText,
      _dur: durationSec,
      cornerTag: durationText,
    });
  }
  posts.sort(function (a, b) {
    return compareTitle(a.title || "", b.title || "");
  });

  // Resolve blocked pix-cdn77 thumbnails in bounded batches via activeOrigin
  // (video_by_id returns valid hdnea-signed pix-fl.phncdn.com URLs).
  var cdn77NeedsFix = [];
  for (var pi = 0; pi < posts.length; pi++) {
    var p = posts[pi];
    if (p.image && p.image.includes("pix-cdn77.phncdn.com")) {
      var vkFix = extractViewkey(p.link);
      if (vkFix) cdn77NeedsFix.push({ post: p, viewkey: vkFix });
    }
  }
  if (cdn77NeedsFix.length > 0 && !(signal && signal.aborted)) {
    var fixBase = activeOrigin && HTTP_ORIGIN_RE.test(activeOrigin) ? activeOrigin : DEFAULT_BASE_URL;
    var maxFix = Math.min(cdn77NeedsFix.length, 30);
    for (var fi = 0; fi < maxFix; fi += 6) {
      if (signal && signal.aborted) break;
      var batch = cdn77NeedsFix.slice(fi, fi + 6);
      var thumbSizes = ["large_hd", "large", "medium", "large_hd"];
      await Promise.all(
        batch.map(async function (item) {
          for (var ti = 0; ti < thumbSizes.length; ti++) {
            if (signal && signal.aborted) break;
            try {
              var fixUrl =
                fixBase +
                "/webmasters/video_by_id?id=" +
                encodeURIComponent(item.viewkey) +
                "&thumbsize=" +
                thumbSizes[ti];
              var fixRes = await axios.get(fixUrl, {
                headers: {
                  Accept: "application/json",
                  "User-Agent": "Mozilla/5.0",
                },
                signal: signal,
                timeout: 4000,
              });
              var fData = fixRes && fixRes.data;
              if (typeof fData === "string") {
                try { fData = JSON.parse(fData); } catch (e) { fData = null; }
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
  return config.categories.find(function (category) {
    return category.filter === filter;
  });
}

// Strict inline 3D verification using PornHub Webmasters API tags/categories + title.
// Costs 0 extra HTTP requests and eliminates live-action / pure-2D leaks while
// keeping non-"3d"-titled 3D videos (e.g. Being A DIK, VaM, SFM, Blender, MMD, Koikatsu).
var PH_3D_TAG_RE = /^(3d|3d[\s-]?animation|3d[\s-]?hentai|3d[\s-]?porn|3d[\s-]?cgi|3d[\s-]?sex|3d[\s-]?cartoon|3d[\s-]?model|3d[\s-]?art|3dx|sfm|source[\s-]?filmmaker|s2fm|blender|mmd|mikumikudance|cgi|koikatsu|honey[\s-]?select|virt[\s-]?a[\s-]?mate|vam|daz|daz3d|daz[\s-]?3d|unreal[\s-]?engine)$/i;
var PH_3D_TITLE_RE = /\b(3d|sfm|source filmmaker|s2fm|blender|mmd|cgi|koikatsu|honey select|virt-?a-?mate|vam|daz3d|daz 3d|3dx|being a dik|treasure of nadia|lust epidemic|milfy city|freshwomen|wild life|subverse)\b/i;

function isReal3DVideo(v, decodedTitle) {
  var title = decodedTitle || String((v && v.title) || "");
  if (PH_3D_TITLE_RE.test(title)) return true;
  var tags = v && Array.isArray(v.tags) ? v.tags : [];
  for (var i = 0; i < tags.length; i++) {
    var tName = String((tags[i] && tags[i].tag_name) || tags[i] || "").trim();
    if (PH_3D_TAG_RE.test(tName)) return true;
  }
  return false;
}

function matchesVideoCategory(v, decodedTitle, re) {
  if (!re) return true;
  var parts = [decodedTitle || String((v && v.title) || "")];
  var tags = v && Array.isArray(v.tags) ? v.tags : [];
  for (var i = 0; i < tags.length; i++) {
    parts.push(String((tags[i] && tags[i].tag_name) || tags[i] || ""));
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
  "virt-a-mate",
];

// Live-verified PornHub 3D category specs (each term is "search:<q>" or "tag:<tag>:<q>").
var PH_3D_CAT_SPECS = {
  family: {
    re: /\b(family|families|stepfamily|step family|incest|taboo)\b/i,
    terms: ["search:family 3d", "search:stepfamily 3d", "tag:3d:family", "search:family sfm", "search:family blender"],
  },
  incest: {
    re: /\b(incest|family|stepfamily|taboo)\b/i,
    terms: ["search:taboo 3d", "search:family 3d", "search:stepfamily 3d", "tag:3d:taboo", "search:taboo sfm"],
  },
  rel_sister: {
    re: /\b(sister|sisters|stepsister|stepsisters|stepsis|sis|cousin)\b/i,
    terms: ["search:stepsister 3d", "search:sister 3d", "search:cousin 3d", "tag:3d:sister", "search:sister sfm", "search:sister blender"],
  },
  rel_brother: {
    re: /\b(brother|brothers|stepbrother|stepbrothers|stepbro|bro)\b/i,
    terms: ["search:stepbro 3d", "search:brother 3d", "search:stepbrother 3d", "search:brother sfm"],
  },
  rel_mom: {
    re: /\b(mom|moms|mother|mothers|stepmom|stepmother|mommy|milf)\b/i,
    terms: ["search:mom 3d", "search:stepmom 3d", "tag:3d:mom", "search:milf 3d", "search:mom sfm", "search:mom blender"],
  },
  rel_daughter: {
    re: /\b(daughter|daughters|stepdaughter|granddaughter)\b/i,
    terms: ["search:daughter 3d", "search:stepdaughter 3d", "tag:3d:daughter"],
  },
  rel_father: {
    re: /\b(father|dad|dads|stepfather|stepdad|daddy|dilf)\b/i,
    terms: ["tag:3d:daddy", "search:daddy 3d", "search:stepdad 3d", "tag:3d:dad", "tag:3d:stepdad"],
  },
  rel_aunt: {
    re: /\b(aunt|aunts|auntie|aunty|stepaunt|step aunt)\b/i,
    terms: ["search:aunt 3d", "search:auntie 3d", "search:aunt sfm"],
  },
  rel_grandma: {
    re: /\b(grandma|grandmother|granny|grannies|gilf)\b/i,
    terms: ["search:granny 3d", "tag:3d:grandma", "tag:3d:granny", "search:grandma animation"],
  },
  rel_grandpa: {
    re: /\b(grandpa|grandfather|grandad|old man)\b/i,
    terms: ["search:old man 3d hentai", "search:old man 3d", "search:grandpa 3d", "search:grandfather 3d"],
  },
  rel_son: {
    re: /\b(son|sons|stepson|grandson)\b/i,
    terms: ["search:stepson 3d", "search:son 3d", "tag:3d:son", "search:son sfm"],
  },
  rel_other: {
    re: /\b(uncle|niece|nephew)\b/i,
    terms: ["tag:3d:uncle", "tag:3d:nephew", "tag:3d-hentai:uncle", "tag:3d-hentai:nephew", "search:uncle 3d", "search:niece 3d", "search:nephew 3d"],
  },
};

function run3DSpecTerm(term, sp, apiOpts, catRe, onEmpty) {
  var opts = Object.assign({}, apiOpts, { filter3D: true, filterCatRe: catRe || null, onEmpty: onEmpty || null });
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
      kvStore: kvStore,
      query: "pornhub_3d_home_v2",
      page: page,
      terms: PH_3D_HOME_TAGS.map(function (t) { return "tag:" + t; }),
      shouldStop: function () {
        return !!(signal && signal.aborted);
      },
      fetchTermPage: function (term, sp) {
        return run3DSpecTerm(term, sp, apiOpts, null);
      },
    });
  }

  var spec = PH_3D_CAT_SPECS[filter];
  var catTerms = spec
    ? spec.terms
    : ["tag:3d:" + filter.replace(/^rel_/, ""), "search:" + filter.replace(/^rel_/, "") + " 3d"];
  var catRe = spec ? spec.re : null;

  var deadCatTerms = {};
  return getPooledSearchPage({
    kvStore: kvStore,
    query: "pornhub_3d_cat_v3_" + filter,
    page: page,
    terms: catTerms,
    shouldStop: function () {
      return !!(signal && signal.aborted);
    },
    shouldRetireTerm: function (term) {
      return !!deadCatTerms[term];
    },
    fetchTermPage: function (term, sp) {
      return run3DSpecTerm(term, sp, apiOpts, catRe, function () {
        deadCatTerms[term] = true;
      });
    },
  });
}

const getPostsImpl = async function (params) {
  if (!params) return [];
  var filter = params.filter;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;

  if (!providerContext || !providerContext.axios) return [];
  var axios = providerContext.axios;
  var cheerio = providerContext.cheerio;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  if (signal && signal.aborted) return [];

  var hasOverride = false;
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var ov = await kvStore.get("baseUrlOverride");
      if (ov && typeof ov === "string" && HTTP_ORIGIN_RE.test(ov.trim()) && ov.trim().replace(/\/+$/, "") !== DEFAULT_BASE_URL) {
        hasOverride = true;
      }
    } catch (e) {}
  }

  var baseUrl = await getBase(kvStore, axios);
  var category = getCategory(filter);

  var apiOpts = {
    axios: axios,
    commonHeaders: commonHeaders,
    signal: signal,
    baseUrl: baseUrl,
    kvStore: kvStore,
    hasOverride: hasOverride,
  };

  if (await is3DOn(kvStore)) {
    return await get3DPostsForFilter(filter, page, apiOpts);
  }

  if (category && category.mode === "keep_existing") {
    var famPosts = await searchApi("family", page, apiOpts);
    return dedupeAcrossPages(kvStore, "pornhub:family", dedupeByViewkey(famPosts), page);
  }

  if (category && category.mode === "random_feed") {
    var homePosts = await searchApi("", page, apiOpts);
    return dedupeAcrossPages(kvStore, "pornhub:homepage", dedupeByViewkey(homePosts), page);
  }

  if (category && category.mode === "multi_query") {
    var queries = Array.isArray(category.xvideosQueries) ? category.xvideosQueries : [];
    if (queries.length === 0) {
      return [];
    }

    var fetchTermPage = async function (tp) {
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
        selected.map(function (term) {
          return searchApi(term, sitePage, apiOpts);
        })
      );

      var merged = [];
      var maxLen = 0;
      for (var g = 0; g < groups.length; g++) maxLen = Math.max(maxLen, groups[g].length);
      for (var i = 0; i < maxLen; i++) {
        for (var g2 = 0; g2 < groups.length; g2++) {
          if (groups[g2][i]) merged.push(groups[g2][i]);
        }
      }
      return dedupeByViewkey(keepLongEnough(merged));
    };

    return getPooledCategoryPage({
      kvStore: kvStore,
      filter: "pornhub_v2_" + filter,
      page: page,
      fetchTermPage: fetchTermPage,
    });
  }

  return [];
};

export const getPosts = async function (params) {
  if (!params) return [];
  var posts = await getPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(dedupeByViewkey(posts || [])));
};

const getSearchPostsImpl = async function (params) {
  if (!params) return [];
  var searchQuery = params.searchQuery;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;

  if (!providerContext || !providerContext.axios) return [];
  var axios = providerContext.axios;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  if (signal && signal.aborted) return [];

  var baseUrl = await getBase(kvStore, axios);
  var normQuery = String(searchQuery || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!normQuery) return [];

  var threeDOn = await is3DOn(kvStore);

  var apiOpts = {
    axios: axios,
    commonHeaders: commonHeaders,
    signal: signal,
    baseUrl: baseUrl,
    kvStore: kvStore,
  };

  if (threeDOn) {
    // Build query-word matcher so PornHub's OR-ish "<query> 3d"/"sfm"/"blender"
    // fallback can never pollute an empty search with random unrelated 3D videos.
    var qWords = normQuery
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(function (w) { return w.length >= 2; });
    var queryFilterRe = null;
    if (qWords.length > 0) {
      var lookaheads = qWords.map(function (w) {
        var esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return "(?=.*\\b" + esc + ")";
      }).join("");
      queryFilterRe = new RegExp(lookaheads, "i");
    }

    var sTerms = [
      "search:" + normQuery,
      "tag:3d:" + normQuery,
      "search:" + normQuery + " 3d",
      "search:" + normQuery + " sfm",
      "search:" + normQuery + " blender",
    ];
    var deadSearchTerms = {};
    var plainSearchEmpty = false;
    return getPooledSearchPage({
      kvStore: kvStore,
      query: "pornhub_3d_v3:" + normQuery,
      page: page,
      terms: sTerms,
      shouldStop: function () {
        return plainSearchEmpty || !!(signal && signal.aborted);
      },
      shouldRetireTerm: function (term) {
        return !!deadSearchTerms[term];
      },
      fetchTermPage: function (term, sp) {
        return run3DSpecTerm(term, sp, apiOpts, queryFilterRe, function () {
          deadSearchTerms[term] = true;
          if (term === "search:" + normQuery && sp === 1) {
            plainSearchEmpty = true;
          }
        });
      },
    });
  }

  var fetchSitePage = function (sp) {
    return searchApi(searchQuery, sp, apiOpts);
  };

  return getPooledSearchPage({
    kvStore: kvStore,
    query: "pornhub_v2:" + normQuery,
    page: page,
    shouldStop: function () {
      return !!(signal && signal.aborted);
    },
    fetchSitePage: fetchSitePage,
  });
};

export const getSearchPosts = async function (params) {
  if (!params) return [];
  var posts = await getSearchPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(dedupeByViewkey(posts || [])));
};
