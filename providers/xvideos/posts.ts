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
var DEFAULT_BASE_URL = "https://www.xvideos.com";
var memoryCache = { data: null, expiresAt: 0 };
// Persistent base-URL cache key (kvStore survives sandbox re-evaluation;
// module-level memoryCache does not, so without this every category
// fetch paid a ~350ms urls.json round-trip before it even started).
var BASE_CACHE_KEY = "xvideos_baseUrlCacheV1";

function formatDuration(totalSeconds) {
  var s = Math.max(0, Math.floor(totalSeconds || 0));
  if (!s) return "";
  var h = Math.floor(s / 3600);
  var m = Math.floor((s % 3600) / 60);
  var sec = s % 60;
  var mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return (h > 0 ? h + ":" + mm : mm) + ":" + String(sec).padStart(2, "0");
}

function decodeHtmlEntities(input) {
  var named = {
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
    iexcl: "\u00a1", cent: "\u00a2", pound: "\u00a3", copy: "\u00a9",
    laquo: "\u00ab", reg: "\u00ae", deg: "\u00b0", plusmn: "\u00b1",
    acute: "\u00b4", micro: "\u00b5", middot: "\u00b7", raquo: "\u00bb",
    frac14: "\u00bc", frac12: "\u00bd", frac34: "\u00be", iquest: "\u00bf",
    times: "\u00d7", divide: "\u00f7",
    Agrave: "\u00c0", Aacute: "\u00c1", Acirc: "\u00c2", Atilde: "\u00c3", Auml: "\u00c4", Aring: "\u00c5", AElig: "\u00c6",
    Ccedil: "\u00c7",
    Egrave: "\u00c8", Eacute: "\u00c9", Ecirc: "\u00ca", Euml: "\u00cb",
    Igrave: "\u00cc", Iacute: "\u00cd", Icirc: "\u00ce", Iuml: "\u00cf",
    ETH: "\u00d0", Ntilde: "\u00d1",
    Ograve: "\u00d2", Oacute: "\u00d3", Ocirc: "\u00d4", Otilde: "\u00d5", Ouml: "\u00d6", Oslash: "\u00d8",
    Ugrave: "\u00d9", Uacute: "\u00da", Ucirc: "\u00db", Uuml: "\u00dc",
    Yacute: "\u00dd", THORN: "\u00de", szlig: "\u00df",
    agrave: "\u00e0", aacute: "\u00e1", acirc: "\u00e2", atilde: "\u00e3", auml: "\u00e4", aring: "\u00e5", aelig: "\u00e6",
    ccedil: "\u00e7",
    egrave: "\u00e8", eacute: "\u00e9", ecirc: "\u00ea", euml: "\u00eb",
    igrave: "\u00ec", iacute: "\u00ed", icirc: "\u00ee", iuml: "\u00ef",
    eth: "\u00f0", ntilde: "\u00f1",
    ograve: "\u00f2", oacute: "\u00f3", ocirc: "\u00f4", otilde: "\u00f5", ouml: "\u00f6", oslash: "\u00f8",
    ugrave: "\u00f9", uacute: "\u00fa", ucirc: "\u00fb", uuml: "\u00fc",
    yacute: "\u00fd", thorn: "\u00fe", yuml: "\u00ff",
    OElig: "\u0152", oelig: "\u0153", Scaron: "\u0160", scaron: "\u0161", Yuml: "\u0178",
    ensp: " ", emsp: " ", thinsp: " ",
    ndash: "\u2013", mdash: "\u2014", lsquo: "\u2018", rsquo: "\u2019", sbquo: "\u201a",
    ldquo: "\u201c", rdquo: "\u201d", bdquo: "\u201e", hellip: "\u2026",
    bull: "\u2022", prime: "\u2032", Prime: "\u2033", euro: "\u20ac", trade: "\u2122",
    hearts: "\u2665", larr: "\u2190", uarr: "\u2191", rarr: "\u2192", darr: "\u2193", harr: "\u2194", ordf: "\u00aa", ordm: "\u00ba", sect: "\u00a7", para: "\u00b6", sup1: "\u00b9", sup2: "\u00b2", sup3: "\u00b3", spades: "\u2660", clubs: "\u2663", diams: "\u2666", starf: "\u2605",
  };
  return String(input || "").replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z0-9]+);/g, function (full, ent) {
    if (ent[0] === "#") {
      var code = ent[1] === "x" || ent[1] === "X"
        ? parseInt(ent.slice(2), 16)
        : parseInt(ent.slice(1), 10);
      if (!isFinite(code) || code <= 0 || code > 0x10ffff) return full;
      try {
        return typeof String.fromCodePoint === "function"
          ? String.fromCodePoint(code)
          : (code <= 0xffff ? String.fromCharCode(code) : full);
      } catch (e) { return full; }
    }
    return named[ent] !== undefined ? named[ent] : (named[ent.toLowerCase()] !== undefined ? named[ent.toLowerCase()] : full);
  });
}

function normalizeXvideosThumb(raw) {
  var url = String(raw || "").trim();
  if (!url) return "";
  if (url.indexOf("data:") === 0 || url.indexOf("lightbox-blank.gif") !== -1) return "";
  if (url.indexOf("//") === 0) url = "https:" + url;
  // XVideos serves literal THUMBNUM in ~23% of card data-src URLs (xv_THUMBNUM_t.jpg -> HTTP 404).
  // Frame 0 also 404s; frame 1 returns HTTP 200 JPEG reliably on every video.
  url = url.replace(/THUMBNUM/g, "1");
  return url;
}

function pickBestSrcset(srcset) {
  var raw = String(srcset || "").trim();
  if (!raw) return "";
  var parts = raw.split(",");
  var bestUrl = "";
  var bestScore = -1;
  for (var i = 0; i < parts.length; i++) {
    var tokens = parts[i].trim().split(/\s+/);
    var u = tokens[0] || "";
    if (!u) continue;
    var desc = tokens[1] || "";
    var score = parseFloat(desc) || (i + 1);
    if (score >= bestScore) {
      bestScore = score;
      bestUrl = u;
    }
  }
  return bestUrl;
}

function extractVideoIdKey(link) {
  var s = String(link || "");
  var m = s.match(/\/video(?:\.([a-zA-Z0-9_-]+)|\/([0-9]+))/i);
  if (m) return "id:" + (m[1] || m[2]).toLowerCase();
  return s.split("#")[0].replace(/\/+$/, "").toLowerCase();
}
// NOTE: no module-global seen-video set. Dedup is per-page inside
// parseVideoGrid. A global set made every refresh / category switch
// return 0 posts once a video had been seen once (black screen).

async function getBase(kvStore, axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        var cleanCustom = custom.trim().replace(/\/+$/, "");
        if (/^https?:\/\//i.test(cleanCustom) && cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  var now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    var cachedEntry = memoryCache.data["xvideos"];
    if (cachedEntry && cachedEntry.url) {
      return cachedEntry.url.replace(/\/+$/, "");
    }
  }

  // Persistent cache: Vega re-evaluates the module per invoke, so the
  // in-memory cache above is usually empty. kvStore is local and fast.
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        var cached =
          typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > Date.now()) {
          return String(cached.url).replace(/\/+$/, "");
        }
      }
    } catch (e) {}
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      var learned = await kvStore.get("xvideos_learnedDomain");
      if (learned && typeof learned === "string" && learned.startsWith("http")) {
        return learned.replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  memoryCache.data = { xvideos: { url: DEFAULT_BASE_URL } };
  memoryCache.expiresAt = now + 300000;
  if (axios && typeof axios.get === "function") {
    try {
      Promise.resolve(axios.get(URLS_ENDPOINT, { timeout: 2500 }))
        .then(function (res) {
          if (res && res.data && typeof res.data === "object") {
            memoryCache.data = res.data;
            memoryCache.expiresAt = Date.now() + 3600000;
            var entry = res.data["xvideos"];
            if (entry && entry.url && kvStore && typeof kvStore.set === "function") {
              var cleanEntry = String(entry.url).replace(/\/+$/, "");
              Promise.resolve(
                kvStore.set(
                  BASE_CACHE_KEY,
                  JSON.stringify({ url: cleanEntry, expiresAt: Date.now() + 3600000 })
                )
              ).catch(function () {});
            }
          }
        })
        .catch(function () {});
    } catch (e) {}
  }

  return DEFAULT_BASE_URL;
}

function updateLearnedDomain(res, baseUrl, kvStore) {
  try {
    var finalUrl =
      (res && res.request && (res.request.responseURL || (res.request.res && res.request.res.responseUrl))) ||
      (res && res.config && res.config.url);
    if (finalUrl && typeof finalUrl === "string") {
      var parsed = new URL(finalUrl);
      var origin = parsed.origin;
      if (origin && origin !== baseUrl && kvStore && typeof kvStore.set === "function") {
        Promise.resolve(kvStore.set("xvideos_learnedDomain", origin)).catch(function () {});
      }
    }
  } catch (e) {}
}

// Natural, case-insensitive title comparison ("Part 2" before "Part 10").
// Implemented by hand so it behaves the same in every JS engine Vega's
// sandbox may use, without relying on localeCompare options.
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

function interleavePosts(groups) {
  var result = [];
  var maxLength = groups.reduce(function (max, group) {
    return Math.max(max, group.length);
  }, 0);

  for (var i = 0; i < maxLength; i++) {
    for (var g = 0; g < groups.length; g++) {
      if (groups[g][i]) {
        result.push(groups[g][i]);
      }
    }
  }

  var seen = new Set();
  return result.filter(function (post) {
    if (!post || !post.link) {
      return false;
    }
    var key = extractVideoIdKey(post.link);
    if (!key || seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

async function parseVideoGrid(options) {
  var url = options.url;
  var baseUrl = options.baseUrl;
  var axios = options.axios;
  var cheerio = options.cheerio;
  var commonHeaders = options.commonHeaders;
  var signal = options.signal;
  var kvStore = options.kvStore;

  var candidateBases = [baseUrl, "https://www.xvideos.com", "https://www.xvideos3.com", "https://www.xvideos2.com"];
  var seenBases = {};
  var uniqueBases = [];
  for (var b = 0; b < candidateBases.length; b++) {
    var cb = String(candidateBases[b] || "").replace(/\/+$/, "");
    if (cb && !seenBases[cb]) {
      seenBases[cb] = true;
      uniqueBases.push(cb);
    }
  }

  try {
    var res = null;
    var lastErr = null;
    var activeBase = baseUrl;
    for (var bi = 0; bi < uniqueBases.length; bi++) {
      var currentBase = uniqueBases[bi];
      var targetUrl = url;
      var pathMatch = String(url || "").match(/^https?:\/\/[^\/]+(\/.*)?$/i);
      if (pathMatch) {
        targetUrl = currentBase + (pathMatch[1] || "/");
      }

      if (signal && signal.aborted) break;
      var notFound = false;
      var rateLimited = false;
      for (var attempt = 0; attempt < 3; attempt++) {
        try {
          var reqHeaders = Object.assign({}, commonHeaders);
          var headerKeys = Object.keys(reqHeaders);
          for (var hk = 0; hk < headerKeys.length; hk++) {
            var lk = headerKeys[hk].toLowerCase();
            if (lk === "sec-ch-ua" || lk === "sec-ch-ua-mobile" || lk === "sec-ch-ua-platform") {
              delete reqHeaders[headerKeys[hk]];
            }
          }
          reqHeaders["User-Agent"] =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
          reqHeaders.Referer = currentBase + "/";
          reqHeaders.Accept = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";
          res = await axios.get(targetUrl, {
            timeout: 10000,
            headers: reqHeaders,
            signal: signal,
            maxRedirects: 5,
          });
          activeBase = currentBase;
          break;
        } catch (e) {
          lastErr = e;
          if (signal && signal.aborted) break;
          var status = e && e.response && e.response.status;
          var code = e && e.code;
          if (status === 404 || status === 410) {
            notFound = true;
            if (typeof options.onNotFound === "function") options.onNotFound();
            break;
          }
          if (status === 429) {
            rateLimited = true;
            if (attempt < 2) {
              await new Promise(function (resolve) {
                setTimeout(resolve, attempt === 0 ? 1800 : 3200);
              });
              continue;
            }
            break;
          }
          if ((code === "ECONNRESET" || code === "ETIMEDOUT") && attempt === 0) {
            await new Promise(function (resolve) {
              setTimeout(resolve, 250);
            });
            continue;
          }
          break;
        }
      }
      if (notFound || rateLimited || (signal && signal.aborted)) break;
      if (res && res.status === 200) break;
    }
    if (signal && signal.aborted) return [];
    if (!res) throw lastErr || new Error("no response from any mirror");

    updateLearnedDomain(res, activeBase, kvStore);

    var html = res && typeof res.data === "string" ? res.data : "";
    if (!html) return [];
    var $ = cheerio.load(html);
    var posts = [];
    var seenVideoIds = new Set();

    $(".thumb-block").each(function (_, element) {
      var $el = $(element);
      var titleLink = $el.find("p.title a, .thumb-under p.title a, .title a").first();
      var rawTitle = titleLink.attr("title") || "";
      if (!rawTitle) {
        try {
          if (typeof titleLink.clone === "function") {
            var cloned = titleLink.clone();
            var spans = cloned.find("span");
            if (spans && typeof spans.remove === "function") spans.remove();
            rawTitle = String(cloned.text() || "").trim();
          } else {
            rawTitle = String(titleLink.text() || "").trim();
          }
        } catch (eTitle) {
          rawTitle = String(titleLink.text() || "").trim();
        }
      }

      var rawHref =
        titleLink.attr("href") ||
        $el.find(".thumb-inside a").first().attr("href") ||
        $el.find("a").first().attr("href") ||
        "";

      if (!rawHref || rawHref === "#" || !/\/video(?:\.|\/)/i.test(rawHref)) return;

      if (!rawTitle || /^(?:1080p?|720p?|480p?|4k|hd|cc|sd)(?:\s*(?:cc|hd))*$/i.test(rawTitle.trim())) {
        var parts = rawHref.split("/").filter(Boolean);
        var slug = parts[parts.length - 1] || "";
        var spacedSlug = slug.replace(/[_-]+/g, " ");
        try {
          rawTitle = decodeURIComponent(spacedSlug);
        } catch (eUri) {
          rawTitle = spacedSlug;
        }
      }
      rawTitle = decodeHtmlEntities(rawTitle).replace(/\s+/g, " ").trim();

      var idMatch = rawHref.match(/\/video(?:\.([a-zA-Z0-9_-]+)|\/([0-9]+))/i);
      var videoId = idMatch ? (idMatch[1] || idMatch[2]) : rawHref;

      if (seenVideoIds.has(videoId)) {
        return;
      }
      seenVideoIds.add(videoId);

      var img = $el.find("img").first();
      var image =
        normalizeXvideosThumb(img.attr("data-src")) ||
        normalizeXvideosThumb(pickBestSrcset(img.attr("data-srcset"))) ||
        normalizeXvideosThumb(img.attr("src")) ||
        "";

      var duration = $el.find(".duration, .video-duration").first().text().trim();
      var durationSec = 0;
      if (duration) {
        var hmsMatch = duration.match(/(\d+):(\d{1,2}):(\d{2})/);
        var msMatch = duration.match(/(\d+):(\d{2})/);
        if (hmsMatch) {
          durationSec = parseInt(hmsMatch[1], 10) * 3600 + parseInt(hmsMatch[2], 10) * 60 + parseInt(hmsMatch[3], 10);
        } else if (msMatch) {
          durationSec = parseInt(msMatch[1], 10) * 60 + parseInt(msMatch[2], 10);
        } else {
          var minMatch = duration.match(/(\d+)\s*min/i);
          var secMatch = duration.match(/(\d+)\s*sec/i);
          var hourMatch = duration.match(/(\d+)\s*h/i);
          if (hourMatch) durationSec += parseInt(hourMatch[1], 10) * 3600;
          if (minMatch) durationSec += parseInt(minMatch[1], 10) * 60;
          if (secMatch) durationSec += parseInt(secMatch[1], 10);
        }
      }
      if (durationSec > 0 && durationSec < 120) return;
      var hdTag = $el.find(".video-hd-mark").first().text().trim();
      // Vega's card shows only ONE badge (cornerTag wins over tag), so
      // the duration was invisible whenever a quality tag existed.
      // Combine them: "14:00 • 1080P" keeps both in the one badge.
      var durationText = formatDuration(durationSec) || duration || undefined;
      var cornerTag = durationText
        ? hdTag
          ? durationText + " • " + hdTag
          : durationText
        : hdTag || undefined;

      var cleanHref = rawHref.replace(/\/THUMBNUM\//gi, "/0/");
      var absoluteLink = cleanHref.startsWith("http")
        ? cleanHref
        : activeBase + (cleanHref.startsWith("/") ? "" : "/") + cleanHref;

      if (options.filter3D && !isReal3DCard(rawTitle, cleanHref)) return;
      if (options.filterCatRe && !matchesCardCategory(rawTitle, cleanHref, options.filterCatRe)) return;

      posts.push({
        title: rawTitle,
        link: absoluteLink,
        image: image,
        tag: durationText,
        _dur: durationSec,
        cornerTag: cornerTag,
      });
    });

    // Alphabetical by title, so parts of the same clip sit together
    // instead of roaming through the pool (was: longest first).
    if (seenVideoIds.size === 0 && typeof options.onEmpty === "function") {
      options.onEmpty();
    }
    posts.sort(function (a, b) {
      return compareTitle(a.title || "", b.title || "");
    });
    return posts;
  } catch (err) {
    var errSt = err && err.response && err.response.status;
    if (errSt !== 404 && errSt !== 410) {
      console.error("XVideos posts error:", err && err.message ? err.message : err);
    }
    return [];
  }
}

function getCategory(filter) {
  return config.categories.find(function (category) {
    return category.filter === filter;
  });
}

// Strict inline 3D verification for XVideos search cards (0 extra HTTP calls).
// Blocks live-action / 2D spam returned by XVideos' OR-ish fallback while keeping
// real 3D, SFM, Blender, MMD, Koikatsu, VaM, and 3D visual-novel game videos even
// when their titles do not contain literal "3d".
var XV_3D_PROOF_RE = /\b(3d|3dx|3d-?animation|3d-?hentai|3d-?cartoon|sfm|s2fm|source[\s_-]*filmmaker|blender|mmd|cgi|daz[\s_-]*3d|daz3d|koikatsu|honey[\s_-]*select|virt[\s_-]*a[\s_-]*mate|vam|unreal[\s_-]*engine|gameplay|walkthrough|visual[\s_-]*novel|ren'?py|all[\s_-]+sex[\s_-]+scenes|full[\s_-]+game|being[\s_-]+a[\s_-]+d\.?i\.?k\.?|treasure[\s_-]+of[\s_-]+nadia|lust[\s_-]+epidemic|milfy[\s_-]+city|freshwomen|sisters[\s_-]+in[\s_-]+sin|lust[\s_-]+(?:&|and)[\s_-]+passion|secret[\s_-]+of[\s_-]+the[\s_-]+house|above[\s_-]+the[\s_-]+clouds|wild[\s_-]+life|subverse|sims[\s_-]*[234]|render|siren[\s_-]*ai|3d[\s_-]+ai|ai[\s_-]+3d)\b/i;

function isReal3DCard(title, href) {
  var text = String(title || "") + " " + String(href || "").replace(/[_\/-]+/g, " ");
  return XV_3D_PROOF_RE.test(text);
}

function matchesCardCategory(title, href, re) {
  if (!re) return true;
  var text = String(title || "") + " " + String(href || "").replace(/[_\/-]+/g, " ");
  return re.test(text);
}

// Live-verified pure 3D tag hubs on XVideos (dropped /tags/3d-porn/, /tags/blender/
// which return live-action, and /tags/mmd/ which is empty).
var XV_3D_HOME_HUBS = [
  "tag:3d",
  "tag:3d-animation",
  "tag:3d-hentai",
  "tag:3d-cartoon",
  "tag:sfm",
  "tag:source-filmmaker",
  "tag:virt-a-mate",
  "tag:koikatsu",
];

// Compact, high-yield 3D category specs (avoids 162-term 429 storms and filters
// every search result strictly through isReal3DCard + category relation regex).
var XV_3D_CAT_SPECS = {
  family: {
    re: /\b(family|families|stepfamily|step[\s_-]*family|taboo|incest)\b/i,
    terms: ["family 3d", "stepfamily 3d", "family sfm", "family gameplay"],
  },
  incest: {
    re: /\b(family|families|stepfamily|step[\s_-]*family|taboo|incest|step)\b/i,
    terms: ["taboo sfm", "taboo gameplay", "stepfamily 3d", "taboo 3d", "stepfamily sfm"],
  },
  rel_sister: {
    re: /\b(sister|sisters|stepsister|stepsisters|stepsis|step[\s_-]*sis|step[\s_-]*sister|sis|cousin)\b/i,
    terms: ["sister 3d", "sister sfm", "sister gameplay", "stepsister 3d", "stepsis 3d"],
  },
  rel_brother: {
    re: /\b(brother|brothers|stepbrother|stepbrothers|stepbro|step[\s_-]*bro|step[\s_-]*brother|bro)\b/i,
    terms: ["brother 3d", "stepbro 3d", "stepbrother 3d", "brother sfm", "brother gameplay"],
  },
  rel_mom: {
    re: /\b(mom|moms|mother|mothers|stepmom|stepmother|step[\s_-]*mom|step[\s_-]*mother|mommy|milf)\b/i,
    terms: ["mom sfm", "mom 3d", "stepmom 3d", "mom gameplay", "stepmom sfm"],
  },
  rel_daughter: {
    re: /\b(daughter|daughters|stepdaughter|step[\s_-]*daughter|granddaughter)\b/i,
    terms: ["daughter 3d", "stepdaughter 3d", "stepdaughter sfm", "daughter sfm", "daughter gameplay"],
  },
  rel_father: {
    re: /\b(father|dad|dads|stepfather|stepdad|step[\s_-]*dad|step[\s_-]*father|daddy|dilf)\b/i,
    terms: ["stepdad 3d", "daddy 3d", "father 3d", "dad 3d", "dad sfm"],
  },
  rel_aunt: {
    re: /\b(aunt|aunts|auntie|aunty|stepaunt|step[\s_-]*aunt)\b/i,
    terms: ["aunt cass 3d", "aunt 3d", "aunt sfm", "aunt gameplay"],
  },
  rel_grandma: {
    re: /\b(grandma|grandmother|granny|grannies|gilf)\b/i,
    terms: ["grandma 3d", "granny 3d", "grandma gameplay", "grandmother 3d"],
  },
  rel_grandpa: {
    re: /\b(grandpa|grandfather|grand[\s_-]*pa|grandad)\b/i,
    terms: ["grandpa 3d", "grandfather 3d", "grandpa gameplay"],
  },
  rel_son: {
    re: /\b(son|sons|stepson|step[\s_-]*son|grandson)\b/i,
    terms: ["stepson 3d", "son 3d", "stepson sfm", "son gameplay"],
  },
  rel_other: {
    re: /\b(uncle|niece|nephew|step[\s_-]*uncle|step[\s_-]*niece|step[\s_-]*nephew)\b/i,
    terms: ["uncle 3d", "niece 3d", "nephew 3d", "nephew gameplay", "uncle sfm", "niece sfm"],
  },
};

async function get3DPostsForFilter(ctx, filter, page) {
  var baseUrl = ctx.baseUrl;
  var axios = ctx.axios;
  var cheerio = ctx.cheerio;
  var commonHeaders = ctx.commonHeaders;
  var signal = ctx.signal;
  var kvStore = ctx.kvStore;

  if (filter === "homepage" || !filter) {
    var deadHubs = {};
    return getPooledSearchPage({
      kvStore: kvStore,
      query: "xvideos_3d_home_v5",
      page: page,
      terms: XV_3D_HOME_HUBS,
      maxFetchesPerCall: 4,
      fetchGapMs: 150,
      shouldStop: function () { return Boolean(signal && signal.aborted); },
      shouldRetireTerm: function (term) { return Boolean(deadHubs[term]); },
      fetchTermPage: function (term, sp) {
        var pageIndex = Math.max(0, sp - 1);
        var slug = term.slice(4);
        var targetUrl = pageIndex > 0
          ? baseUrl + "/tags/" + encodeURIComponent(slug) + "/" + pageIndex + "/"
          : baseUrl + "/tags/" + encodeURIComponent(slug) + "/";
        return parseVideoGrid({
          url: targetUrl,
          baseUrl: baseUrl,
          axios: axios,
          cheerio: cheerio,
          commonHeaders: commonHeaders,
          signal: signal,
          kvStore: kvStore,
          onNotFound: function () { deadHubs[term] = true; },
          onEmpty: function () { deadHubs[term] = true; },
        });
      },
    });
  }

  var spec = XV_3D_CAT_SPECS[filter];
  var catTerms = spec
    ? spec.terms
    : [filter.replace(/^rel_/, "") + " 3d", filter.replace(/^rel_/, "") + " sfm"];
  var catRe = spec ? spec.re : null;
  var deadCatTerms = {};

  return getPooledSearchPage({
    kvStore: kvStore,
    query: "xvideos_3d_cat_v5_" + filter,
    page: page,
    terms: catTerms,
    maxFetchesPerCall: 6,
    fetchGapMs: 150,
    shouldStop: function () { return Boolean(signal && signal.aborted); },
    shouldRetireTerm: function (term) { return Boolean(deadCatTerms[term]); },
    fetchTermPage: function (term, sp) {
      var pageIndex = Math.max(0, sp - 1);
      var targetUrl =
        baseUrl + "/?k=" + encodeURIComponent(term) + "&sort=length&p=" + pageIndex;
      return parseVideoGrid({
        url: targetUrl,
        baseUrl: baseUrl,
        axios: axios,
        cheerio: cheerio,
        commonHeaders: commonHeaders,
        signal: signal,
        kvStore: kvStore,
        filter3D: true,
        filterCatRe: catRe,
        onNotFound: function () { deadCatTerms[term] = true; },
        onEmpty: function () { deadCatTerms[term] = true; },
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

  if (signal && signal.aborted) return [];
  if (!providerContext || !providerContext.axios || !providerContext.cheerio) return [];
  var axios = providerContext.axios;
  var cheerio = providerContext.cheerio;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  var baseUrl = await getBase(kvStore, axios);
  var category = getCategory(filter);

  // 3D-only mode: fast native 3D category routing
  var threeDContext = {
    baseUrl: baseUrl,
    axios: axios,
    cheerio: cheerio,
    commonHeaders: commonHeaders,
    signal: signal,
    kvStore: kvStore,
  };
  if (await is3DOn(kvStore)) {
    return (await get3DPostsForFilter(threeDContext, filter, page)) || [];
  }

  if (category && category.mode === "keep_existing") {
    var pNum = page > 1 ? page - 1 : 0;
    var fUrl =
      pNum > 0
        ? baseUrl + "/?k=family&sort=length&p=" + pNum
        : baseUrl + "/?k=family&sort=length";
    var famPosts = await parseVideoGrid({
      url: fUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
    });
    return dedupeAcrossPages(kvStore, "xvideos:family", famPosts, page);
  }

  if (category && category.mode === "random_feed") {
    // General homepage sequential feed: page 1 = /, page 2 = /new/1/, page 3 = /new/2/ ...
    var targetUrl = page <= 1 ? baseUrl + "/" : baseUrl + "/new/" + (page - 1) + "/";
    var homePosts = await parseVideoGrid({
      url: targetUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
    });
    return dedupeAcrossPages(kvStore, "xvideos:homepage", homePosts, page);
  }

  if (category && category.mode === "multi_query") {
    var XV_BLOCKED_TERMS = { "younger brother": 1, "daddy daughter": 1, "incest": 1 };
    var rawQueries = Array.isArray(category.xvideosQueries) ? category.xvideosQueries : [];
    var seenQ = {};
    var queries = [];
    for (var qi = 0; qi < rawQueries.length; qi++) {
      var cleanQ = String(rawQueries[qi] || "").replace(/\+/g, " ").trim().toLowerCase();
      if (!cleanQ || XV_BLOCKED_TERMS[cleanQ] || seenQ[cleanQ]) continue;
      seenQ[cleanQ] = true;
      queries.push(cleanQ);
    }
    if (queries.length === 0) {
      return [];
    }

    // Rotate 1 query per term-page instead of blasting 18 parallel
    // requests at once (prevents XVideos HTTP 429 IP lockouts on VPN while
    // scrolling still visits every keyword through its last page).
    var fetchTermPage = async function (tp) {
      var pageIndex = Math.max(0, tp - 1);
      var batchSize = 1;
      var numBatches = Math.max(1, Math.ceil(queries.length / batchSize));
      var batchIdx = pageIndex % numBatches;
      var sitePage = Math.floor(pageIndex / numBatches);
      var startIdx = batchIdx * batchSize;
      var selected = queries.slice(startIdx, startIdx + batchSize);

      var termResults = [];
      for (var bi = 0; bi < selected.length; bi++) {
        if (signal && signal.aborted) break;
        var targetUrl =
          baseUrl +
          "/?k=" +
          encodeURIComponent(selected[bi]) +
          "&p=" +
          sitePage;
        var resGrid = await parseVideoGrid({
          url: targetUrl,
          baseUrl: baseUrl,
          axios: axios,
          cheerio: cheerio,
          commonHeaders: commonHeaders,
          signal: signal,
          kvStore: kvStore,
        });
        termResults.push(resGrid);
        if (bi + 1 < selected.length && !(signal && signal.aborted)) {
          await new Promise(function (r) { setTimeout(r, 150); });
        }
      }
      if (termResults.length === 0 || (termResults[0] && termResults[0].length === 0)) {
        // Fallback to next keyword once if the current keyword returned 0 videos
        var nextIdx = (batchIdx + 1) % queries.length;
        if (nextIdx !== batchIdx && !(signal && signal.aborted)) {
          var fbUrl = baseUrl + "/?k=" + encodeURIComponent(queries[nextIdx]) + "&p=" + sitePage;
          var fbGrid = await parseVideoGrid({
            url: fbUrl,
            baseUrl: baseUrl,
            axios: axios,
            cheerio: cheerio,
            commonHeaders: commonHeaders,
            signal: signal,
            kvStore: kvStore,
          });
          if (fbGrid && fbGrid.length > 0) termResults.push(fbGrid);
        }
      }
      var merged = interleavePosts(termResults);
      merged.sort(function (a, b) {
        return compareTitle(a.title || "", b.title || "");
      });
      return merged;
    };
    return getPooledCategoryPage({
      kvStore: kvStore,
      filter: "xvideos_v3_" + filter,
      page: page,
      fetchTermPage: fetchTermPage,
    });
  }

  if (filter === "/family/" || filter === "/family") {
    var pNum = page > 1 ? page - 1 : 0;
    var fUrl =
      pNum > 0
        ? baseUrl + "/?k=family&sort=length&p=" + pNum
        : baseUrl + "/?k=family&sort=length";
    return parseVideoGrid({
      url: fUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
    });
  }

  // Fallback for old / cached filters ("/", "/?home=1", "4K", "Trending",
  // "/c/...", "/tags/..."). targetUrl MUST be declared: in ESM strict
  // mode assigning to an undeclared variable throws ReferenceError and
  // getPosts rejects, so the provider showed a black screen.
  var targetUrl;
  if (!filter || filter === "homepage" || filter === "/?home=1" || filter === "/") {
    targetUrl = page <= 1 ? baseUrl + "/" : baseUrl + "/new/" + (page - 1) + "/";
  } else if (filter.startsWith("/c/")) {
    var cleanFilter = filter.replace(/\/+$/, "");
    if (page === 1) {
      targetUrl = baseUrl + cleanFilter + "/";
    } else {
      targetUrl = baseUrl + cleanFilter + "/" + (page - 1) + "/";
    }
  } else if (filter.includes("?")) {
    var pageIndex = Math.max(0, page - 1);
    targetUrl = baseUrl + filter + "&p=" + pageIndex;
  } else {
    var pageIndex = Math.max(0, page - 1);
    var normPath = filter.startsWith("/") ? filter : "/" + filter;
    normPath = normPath.replace(/\/+$/, "") + "/";
    targetUrl = pageIndex > 0 ? baseUrl + normPath + pageIndex + "/" : baseUrl + normPath;
  }

  var fallbackPosts = await parseVideoGrid({
    url: targetUrl,
    baseUrl: baseUrl,
    axios: axios,
    cheerio: cheerio,
    commonHeaders: commonHeaders,
    signal: signal,
    kvStore: kvStore,
  });
  return dedupeAcrossPages(kvStore, "xvideos:" + (filter || "homepage"), fallbackPosts, page);
};

// Parts grouping is applied here, once, to every list this provider
// returns (normal feed, 3D buckets, search) — parts of one video
// become one card (first part's thumbnail and title, badge "N parts")
// and the rest are reachable from its detail. See providers/series.ts.
export const getPosts = async function (params) {
  var posts = await getPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(posts || []));
};

const getSearchPostsImpl = async function (params) {
  if (!params) return [];
  var searchQuery = params.searchQuery;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;

  if (signal && signal.aborted) return [];
  if (!providerContext || !providerContext.axios || !providerContext.cheerio) return [];
  var axios = providerContext.axios;
  var cheerio = providerContext.cheerio;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  var baseUrl = await getBase(kvStore, axios);
  // Normalized query is the pool's key: same search = same pool, so
  // scrolling reuses the cached results instead of re-fetching.
  var rawQ = String(searchQuery || "").trim();
  if (!rawQ) return [];
  var normQuery = rawQ.toLowerCase().replace(/\s+/g, " ");

  var threeDOn = await is3DOn(kvStore);

  if (threeDOn) {
    var eff3DQ = /\bincest\b/i.test(normQuery)
      ? normQuery.replace(/\bincest\b/gi, "taboo").replace(/\s+/g, " ").trim()
      : normQuery;
    var qWords = eff3DQ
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

    var terms = [eff3DQ, eff3DQ + " 3d", eff3DQ + " sfm", eff3DQ + " gameplay"];
    var dead3DTerms = {};
    var plain3DEmpty = false;
    return getPooledSearchPage({
      kvStore: kvStore,
      query: "xvideos_3d_v5:" + normQuery,
      page: page,
      terms: terms,
      maxFetchesPerCall: 6,
      fetchGapMs: 150,
      shouldStop: function () { return plain3DEmpty || Boolean(signal && signal.aborted); },
      shouldRetireTerm: function (term) { return Boolean(dead3DTerms[term]); },
      fetchTermPage: function (term, sp) {
        var pageIndex = Math.max(0, sp - 1);
        var targetUrl =
          baseUrl + "/?k=" + encodeURIComponent(term) + "&sort=length&p=" + pageIndex;
        return parseVideoGrid({
          url: targetUrl,
          baseUrl: baseUrl,
          axios: axios,
          cheerio: cheerio,
          commonHeaders: commonHeaders,
          signal: signal,
          kvStore: kvStore,
          filter3D: true,
          filterCatRe: queryFilterRe,
          onNotFound: function () {
            dead3DTerms[term] = true;
            if (term === eff3DQ && sp === 1) plain3DEmpty = true;
          },
          onEmpty: function () {
            dead3DTerms[term] = true;
            if (term === eff3DQ && sp === 1) plain3DEmpty = true;
          },
        });
      },
    });
  }

  // General content: sequential site search from page 1 till last page.
  // Fast-stop immediately on HTTP 404/410 (e.g. blocked search term) instead of 6 wasted calls.
  // XVideos permanently returns HTTP 404 for literal "incest" on all mirrors.
  // Remap "incest" searches cleanly to "taboo" (and "stepfamily" if plain "incest").
  var effectiveQ = /\bincest\b/i.test(rawQ)
    ? rawQ.replace(/\bincest\b/gi, "taboo").replace(/\s+/g, " ").trim()
    : rawQ;
  var hitNotFound = false;
  var fetchSitePage = function (sp) {
    var pageIndex = Math.max(0, sp - 1);
    var targetUrl =
      baseUrl + "/?k=" + encodeURIComponent(effectiveQ) + "&sort=length&p=" + pageIndex;
    return parseVideoGrid({
      url: targetUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
      onNotFound: function () { hitNotFound = true; },
    });
  };

  return getPooledSearchPage({
    kvStore: kvStore,
    query: "xvideos_v3:" + normQuery,
    page: page,
    fetchSitePage: fetchSitePage,
    shouldStop: function () { return hitNotFound || Boolean(signal && signal.aborted); },
  });
};

// Parts grouping, same as getPosts above.
export const getSearchPosts = async function (params) {
  var posts = await getSearchPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(posts || []));
};
