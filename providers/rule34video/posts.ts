import { Post, ProviderContext } from "../types";
import config from "../categories.config.json";
import {
  is3DOn,
  dedupeAcrossPages,
  getPooledCategoryPage,
  getPooledSearchPage,
} from "../threeD";
import { groupSeriesPosts, naturalCompare } from "../series";

"use strict";

var URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://rule34video.com";
var RELAY_BASE = "https://vega-tv.vercel.app";
var CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var memoryCache = { data: null, expiresAt: 0 };
var BASE_CACHE_KEY = "rule34video_baseUrlCacheV1";
var HTTP_ORIGIN_RE = /^https?:\/\//i;

function isDdosChallengeHtml(html) {
  if (!html || typeof html !== "string") return false;
  if (/item\s+thumb|data-video-card-id|flashvars/i.test(html)) return false;
  return /ddos-guard|access denied\.|checking your browser/i.test(html.slice(0, 1200));
}

function buildProxyUrl(targetUrl, baseUrl) {
  return (
    RELAY_BASE +
    "/api/proxy?referer=" +
    encodeURIComponent(baseUrl + "/") +
    "&origin=" +
    encodeURIComponent(baseUrl) +
    "&url=" +
    encodeURIComponent(targetUrl)
  );
}

var NAMED_ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  ndash: "\u2013", mdash: "\u2014", lsquo: "\u2018", rsquo: "\u2019",
  ldquo: "\u201c", rdquo: "\u201d", hellip: "\u2026", copy: "\u00a9",
  reg: "\u00ae", trade: "\u2122", times: "\u00d7", divide: "\u00f7",
  deg: "\u00b0", middot: "\u00b7", bull: "\u2022", iexcl: "\u00a1",
  iquest: "\u00bf", cent: "\u00a2", pound: "\u00a3", yen: "\u00a5",
  euro: "\u20ac", laquo: "\u00ab", raquo: "\u00bb",
  larr: "\u2190", uarr: "\u2191", rarr: "\u2192", darr: "\u2193",
  harr: "\u2194", hearts: "\u2665", spades: "\u2660", clubs: "\u2663",
  diams: "\u2666",
  Agrave: "\u00c0", Aacute: "\u00c1", Acirc: "\u00c2", Atilde: "\u00c3",
  Auml: "\u00c4", Aring: "\u00c5", AElig: "\u00c6", Ccedil: "\u00c7",
  Egrave: "\u00c8", Eacute: "\u00c9", Ecirc: "\u00ca", Euml: "\u00cb",
  Igrave: "\u00cc", Iacute: "\u00cd", Icirc: "\u00ce", Iuml: "\u00cf",
  ETH: "\u00d0", Ntilde: "\u00d1", Ograve: "\u00d2", Oacute: "\u00d3",
  Ocirc: "\u00d4", Otilde: "\u00d5", Ouml: "\u00d6", Oslash: "\u00d8",
  Ugrave: "\u00d9", Uacute: "\u00da", Ucirc: "\u00db", Uuml: "\u00dc",
  Yacute: "\u00dd", THORN: "\u00de", szlig: "\u00df",
  agrave: "\u00e0", aacute: "\u00e1", acirc: "\u00e2", atilde: "\u00e3",
  auml: "\u00e4", aring: "\u00e5", aelig: "\u00e6", ccedil: "\u00e7",
  egrave: "\u00e8", eacute: "\u00e9", ecirc: "\u00ea", euml: "\u00eb",
  igrave: "\u00ec", iacute: "\u00ed", icirc: "\u00ee", iuml: "\u00ef",
  eth: "\u00f0", ntilde: "\u00f1", ograve: "\u00f2", oacute: "\u00f3",
  ocirc: "\u00f4", otilde: "\u00f5", ouml: "\u00f6", oslash: "\u00f8",
  ugrave: "\u00f9", uacute: "\u00fa", ucirc: "\u00fb", uuml: "\u00fc",
  yacute: "\u00fd", thorn: "\u00fe", yuml: "\u00ff",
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
          try {
            return String.fromCodePoint(cp);
          } catch (e) {
            return full;
          }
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

function isPlaceholderImage(url) {
  if (!url || typeof url !== "string") return true;
  var u = url.trim().toLowerCase();
  if (!u || u.indexOf("data:") === 0 || u === "#") return true;
  if (u.indexOf("blank.gif") !== -1 || u.indexOf("placeholder") !== -1) return true;
  return false;
}

// Grid cards keep their native 336x189/320x180 thumbnails (~7-13 KB each).
// Upgrading them to /preview.jpg blew up every card to 230 KB - 1.5 MB (~60x heavier).
export function normalizeRule34ThumbUrl(url: string, baseUrl?: string): string {
  if (!url || typeof url !== "string") return "";
  var clean = decodeHtmlEntities(url).trim().replace(/\\\//g, "/");
  if (isPlaceholderImage(clean)) return "";
  if (clean.indexOf("//") === 0) {
    clean = "https:" + clean;
  } else if (clean.charAt(0) === "/" && baseUrl) {
    clean = baseUrl.replace(/\/+$/, "") + clean;
  }
  return clean;
}

export function upgradeRule34ImageUrl(url: string, baseUrl?: string): string {
  return normalizeRule34ThumbUrl(url, baseUrl);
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
    var cachedEntry = memoryCache.data["rule34video"];
    if (cachedEntry && cachedEntry.url && HTTP_ORIGIN_RE.test(String(cachedEntry.url))) {
      return String(cachedEntry.url).trim().replace(/\/+$/, "");
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      var cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        var cached =
          typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (
          cached &&
          cached.url &&
          HTTP_ORIGIN_RE.test(String(cached.url)) &&
          cached.expiresAt > Date.now()
        ) {
          return String(cached.url).trim().replace(/\/+$/, "");
        }
      }
    } catch (e) {}
    try {
      var learned = await kvStore.get("rule34video_learnedDomain");
      if (
        learned &&
        typeof learned === "string" &&
        /^https:\/\//i.test(learned.trim()) &&
        learned.indexOf("vega-tv.vercel.app") === -1
      ) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  memoryCache.data = { rule34video: { url: DEFAULT_BASE_URL } };
  memoryCache.expiresAt = now + 300000;
  if (axios && typeof axios.get === "function") {
    axios
      .get(URLS_ENDPOINT, { timeout: 2500 })
      .then(function (res) {
        if (res && res.data && typeof res.data === "object") {
          memoryCache.data = res.data;
          memoryCache.expiresAt = Date.now() + 3600000;
          var entry = res.data["rule34video"];
          if (
            entry &&
            entry.url &&
            HTTP_ORIGIN_RE.test(String(entry.url)) &&
            kvStore &&
            typeof kvStore.set === "function"
          ) {
            var cleanEntry = String(entry.url).trim().replace(/\/+$/, "");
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
  }

  return DEFAULT_BASE_URL;
}

function updateLearnedDomain(res, baseUrl, kvStore) {
  try {
    var body = res && typeof res.data === "string" ? res.data : "";
    if (!body || !/item\s+thumb|data-video-card-id|flashvars|rule34video/i.test(body)) return;
    var finalUrl =
      (res && res.request && (res.request.responseURL || (res.request.res && res.request.res.responseUrl))) ||
      (res && res.config && res.config.url);
    if (finalUrl && typeof finalUrl === "string" && /^https:\/\//i.test(finalUrl)) {
      var parsed = new URL(finalUrl);
      var origin = parsed.origin;
      if (
        origin &&
        /^https:\/\//i.test(origin) &&
        origin !== baseUrl &&
        origin.indexOf("vega-tv.vercel.app") === -1 &&
        kvStore &&
        typeof kvStore.set === "function"
      ) {
        Promise.resolve(kvStore.set("rule34video_learnedDomain", origin)).catch(function () {});
      }
    }
  } catch (e) {}
}

function normalizeLink(rawHref, baseUrl) {
  var h = decodeHtmlEntities(rawHref).trim();
  if (!h || h === "#" || /^javascript:/i.test(h)) return "";
  if (HTTP_ORIGIN_RE.test(h)) return h;
  if (h.indexOf("//") === 0) return "https:" + h;
  return baseUrl.replace(/\/+$/, "") + (h.charAt(0) === "/" ? "" : "/") + h;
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
    var idMatch = post.link.match(/\/video\/([0-9]+)/i);
    var key = idMatch ? idMatch[1] : post.link;
    if (seen.has(key)) {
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
  var minDuration = typeof options.minDuration === "number" ? options.minDuration : 0;
  var onNotFound = typeof options.onNotFound === "function" ? options.onNotFound : null;

  if (signal && signal.aborted) return [];

  try {
    var res = null;
    var lastErr = null;
    var urlsToTry = [url];
    if (url === baseUrl + "/" || url === baseUrl) {
      urlsToTry.push(baseUrl + "/latest-updates/");
    }

    var notFoundHit = false;
    var blockedByDdos = false;
    for (var ui = 0; ui < urlsToTry.length && !res; ui++) {
      if (signal && signal.aborted) return [];
      for (var attempt = 0; attempt < 2; attempt++) {
        if (signal && signal.aborted) return [];
        try {
          var directRes = await axios.get(urlsToTry[ui], {
            timeout: 12000,
            headers: Object.assign({}, commonHeaders || {}, {
              "User-Agent": CHROME_UA,
              Accept:
                "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
              "Accept-Language": "en-US,en;q=0.9",
              "Upgrade-Insecure-Requests": "1",
              Referer: baseUrl + "/",
            }),
            signal: signal,
            maxRedirects: 5,
          });
          if (directRes && typeof directRes.data === "string" && isDdosChallengeHtml(directRes.data)) {
            blockedByDdos = true;
            break;
          }
          res = directRes;
          break;
        } catch (errTry) {
          lastErr = errTry;
          var status = errTry && errTry.response && errTry.response.status;
          if (status === 404 || status === 410) {
            notFoundHit = true;
            if (onNotFound) onNotFound(urlsToTry[ui], status);
            break;
          }
          if (signal && signal.aborted) return [];
          if (errTry && (errTry.name === "AbortError" || errTry.code === "ERR_CANCELED")) return [];
          // A DDoS-Guard block (403/503) or hard rate limit will not
          // clear within 350 ms - retrying just doubles the requests.
          if (status === 403 || status === 503) {
            blockedByDdos = true;
            break;
          }
          if (status === 429) break;
          if (attempt === 0) {
            await new Promise(function (r) {
              setTimeout(r, 350);
            });
          }
        }
      }
      if (notFoundHit && ui === 0 && urlsToTry.length === 1) return [];
      if (blockedByDdos && !res && !(signal && signal.aborted)) {
        try {
          var proxyRes = await axios.get(buildProxyUrl(urlsToTry[ui], baseUrl), {
            timeout: 12000,
            signal: signal,
            maxRedirects: 3,
          });
          if (proxyRes && typeof proxyRes.data === "string" && !isDdosChallengeHtml(proxyRes.data)) {
            res = proxyRes;
            blockedByDdos = false;
            break;
          }
        } catch (eProxy) {
          if (signal && signal.aborted) return [];
        }
      }
    }
    if (!res) {
      if (notFoundHit) return [];
      throw lastErr || new Error("Rule34Video fetch failed");
    }

    updateLearnedDomain(res, baseUrl, kvStore);

    var html = res.data;
    if (typeof html !== "string" || !html || isDdosChallengeHtml(html)) return [];
    var $ = cheerio.load(html);
    var posts = [];
    var seenVideoIds = new Set();

    $(".item.thumb, [data-video-card-id]").each(function (_, element) {
      var $el = $(element);
      var linkEl = $el.find('a.th, a[href*="/video/"]').first();
      var rawHref = linkEl.attr("href") || "";
      var rawTitle = decodeHtmlEntities(
        linkEl.attr("title") ||
          $el.find("img.thumb").attr("alt") ||
          linkEl.text() ||
          ""
      ).trim();

      if (!rawTitle || !rawHref) return;
      if (/^advertisement$/i.test(rawTitle) || /\/d\.php\?/i.test(rawHref)) return;
      if (!/\/video\/\d+/i.test(rawHref)) return;

      var idMatch = rawHref.match(/\/video\/([0-9]+)/i);
      var videoId = idMatch ? idMatch[1] : rawHref;

      if (seenVideoIds.has(videoId)) {
        return;
      }
      seenVideoIds.add(videoId);

      var img = $el.find("img.thumb, img").first();
      var candidates = [
        img.attr("data-rd-src"),
        img.attr("data-original"),
        img.attr("src"),
        img.attr("data-rd-jpg"),
      ];
      var image = "";
      for (var ci = 0; ci < candidates.length; ci++) {
        var upgraded = upgradeRule34ImageUrl(candidates[ci], baseUrl);
        if (upgraded && HTTP_ORIGIN_RE.test(upgraded)) {
          image = upgraded;
          break;
        }
      }

      var duration = $el.find(".time").first().text().trim();
      var durationSec = 0;
      if (duration) {
        var dParts = duration.split(":").map(function (part) {
          return parseInt(part, 10) || 0;
        });
        if (dParts.length === 3) {
          durationSec = dParts[0] * 3600 + dParts[1] * 60 + dParts[2];
        } else if (dParts.length === 2) {
          durationSec = dParts[0] * 60 + dParts[1];
        } else if (dParts.length === 1) {
          durationSec = dParts[0];
        }
      }

      if (minDuration > 0 && durationSec > 0 && durationSec < minDuration) {
        return;
      }

      var isHd = $el.find(".quality").length > 0;
      var durationText = formatDuration(durationSec) || (duration && duration !== "0:00" ? duration : undefined);
      var cornerTag = durationText
        ? isHd
          ? durationText + " • HD"
          : durationText
        : isHd
          ? "HD"
          : undefined;

      var absoluteLink = normalizeLink(rawHref, baseUrl);
      if (!absoluteLink) return;

      if (!image) {
        var vid2 = parseInt(videoId, 10);
        if (!isNaN(vid2) && vid2 > 0) {
          var bucket2 = Math.floor(vid2 / 1000) * 1000;
          image = baseUrl + "/contents/videos_screenshots/" + bucket2 + "/" + vid2 + "/preview.jpg";
        }
      }

      posts.push({
        title: rawTitle,
        link: absoluteLink,
        image: image,
        tag: durationText,
        _dur: durationSec,
        cornerTag: cornerTag,
      });
    });

    posts.sort(function (a, b) {
      return compareTitle(a.title || "", b.title || "");
    });

    return posts;
  } catch (err) {
    if ((signal && signal.aborted) || (err && (err.name === "AbortError" || err.code === "ERR_CANCELED"))) return [];
    console.error("Rule34Video posts error:", err && err.message ? err.message : err);
    return [];
  }
}

function getCategory(filter) {
  return config.categories.find(function (category) {
    return category.filter === filter;
  });
}

// Live-verified pure 3D hubs on Rule34Video (returns 100% real 3D videos
// including ones whose titles never mention "3D", e.g. game/SFM renders).
var R34_3D_HOMEPAGE_HUBS = [
  "/categories/3d/",
  "/categories/blender/",
  "/categories/mmd/",
  "/tags/sfm/",
  "/tags/cgi/",
  "/tags/koikatsu/",
  "/tags/source-filmmaker/",
  "/tags/virt-a-mate/",
];

// Live-verified pure 3D qualifiers for quoted AND-search ("<word>"+"<qual>").
// Dropped: "animation" (leaks 2D), "gameplay" (all 2D), "walkthrough" (0 hits),
// "source filmmaker"/"virt a mate" (WAF 403 on %20 inside quotes).
var R34_3D_QUALIFIERS = ["3d", "sfm", "blender", "mmd", "cgi", "koikatsu"];

// Live-verified non-empty (word|qualifier) pairs on Rule34Video (probed 240 pairs -> 139 live hits, 0 errors).
// Ordered qualifier-first so page 1 mixes 3D, CGI, MMD, Koikatsu, SFM, Blender with zero wasted empty probes.
var R34_3D_VERIFIED_TERMS = {
  family: ["family|3d", "family|cgi", "family|mmd", "family|koikatsu", "family|sfm", "family|blender"],
  incest: ["incest|3d", "family|3d", "taboo|3d", "incest|cgi", "family|cgi", "taboo|cgi", "incest|mmd", "family|mmd", "taboo|mmd", "incest|koikatsu", "family|koikatsu", "taboo|koikatsu", "incest|sfm", "family|sfm", "taboo|sfm", "incest|blender", "family|blender", "taboo|blender"],
  rel_sister: ["sister|3d", "stepsister|3d", "stepsis|3d", "cousin|3d", "sister|cgi", "stepsister|cgi", "stepsis|cgi", "cousin|cgi", "sister|mmd", "cousin|mmd", "sister|koikatsu", "stepsister|koikatsu", "cousin|koikatsu", "sister|sfm", "sister|blender"],
  rel_brother: ["brother|3d", "stepbrother|3d", "stepbro|3d", "brother|cgi", "stepbrother|cgi", "brother|mmd", "brother|koikatsu", "brother|sfm", "brother|blender"],
  rel_mom: ["mom|3d", "mother|3d", "stepmom|3d", "stepmother|3d", "milf|3d", "mom|cgi", "mother|cgi", "stepmom|cgi", "milf|cgi", "mom|mmd", "mother|mmd", "milf|mmd", "mom|koikatsu", "mother|koikatsu", "stepmom|koikatsu", "stepmother|koikatsu", "milf|koikatsu", "mom|sfm", "mother|sfm", "milf|sfm", "mom|blender", "mother|blender", "stepmom|blender", "milf|blender"],
  rel_daughter: ["daughter|3d", "stepdaughter|3d", "granddaughter|3d", "daughter|cgi", "granddaughter|cgi", "daughter|mmd", "daughter|koikatsu", "daughter|sfm", "daughter|blender"],
  rel_father: ["father|3d", "dad|3d", "stepfather|3d", "stepdad|3d", "father|cgi", "dad|cgi", "father|mmd", "dad|mmd", "father|koikatsu", "dad|koikatsu", "father|sfm", "father|blender", "dad|blender"],
  rel_aunt: ["aunt|3d", "auntie|3d", "aunty|3d", "step-aunt|3d", "aunt|cgi", "aunt|mmd", "auntie|mmd", "aunt|koikatsu", "auntie|koikatsu", "aunt|sfm", "aunt|blender"],
  rel_grandma: ["grandma|3d", "grandmother|3d", "granny|3d", "grandma|cgi", "grandmother|cgi", "granny|cgi", "granny|mmd", "grandma|koikatsu", "grandmother|koikatsu", "granny|koikatsu"],
  rel_grandpa: ["grandpa|3d", "grandfather|3d", "grandfather|cgi", "grandfather|mmd", "grandpa|koikatsu", "grandfather|koikatsu"],
  rel_son: ["son|3d", "stepson|3d", "grandson|3d", "son|cgi", "stepson|cgi", "son|mmd", "son|koikatsu", "stepson|koikatsu", "son|sfm", "son|blender"],
  rel_other: ["uncle|3d", "niece|3d", "nephew|3d", "uncle|cgi", "niece|cgi", "uncle|mmd", "uncle|koikatsu", "niece|koikatsu", "nephew|koikatsu"],
};

function slugifySearchWord(word) {
  return String(word || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildQuoted3DSearchUrl(baseUrl, slug, qual, sp) {
  var q1 = encodeURIComponent('"' + slug + '"');
  var q2 = encodeURIComponent('"' + qual + '"');
  return sp > 1
    ? baseUrl + "/search/" + q1 + "+" + q2 + "/" + sp + "/"
    : baseUrl + "/search/" + q1 + "+" + q2 + "/";
}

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
      query: "r34_3d_home_v3",
      page: page,
      terms: R34_3D_HOMEPAGE_HUBS,
      shouldStop: function () {
        return !!(signal && signal.aborted);
      },
      shouldRetireTerm: function (hubPath) {
        return !!deadHubs[hubPath];
      },
      fetchTermPage: function (hubPath, sp) {
        var cleanHub = hubPath.replace(/\/+$/, "");
        var targetUrl = sp > 1 ? baseUrl + cleanHub + "/" + sp + "/" : baseUrl + cleanHub + "/";
        return parseVideoGrid({
          url: targetUrl,
          baseUrl: baseUrl,
          axios: axios,
          cheerio: cheerio,
          commonHeaders: commonHeaders,
          signal: signal,
          kvStore: kvStore,
          minDuration: 120,
          onNotFound: function () {
            deadHubs[hubPath] = true;
          },
        });
      },
    });
  }

  var catTerms = R34_3D_VERIFIED_TERMS[filter];
  if (!catTerms || catTerms.length === 0) {
    var fallbackSlug = slugifySearchWord(filter);
    catTerms = fallbackSlug
      ? R34_3D_QUALIFIERS.map(function (q) { return fallbackSlug + "|" + q; })
      : [];
  }
  if (catTerms.length === 0) return [];

  var deadCatTerms = {};
  return getPooledSearchPage({
    kvStore: kvStore,
    query: "r34_3d_cat_v3_" + filter,
    page: page,
    terms: catTerms,
    shouldStop: function () {
      return !!(signal && signal.aborted);
    },
    shouldRetireTerm: function (term) {
      return !!deadCatTerms[term];
    },
    fetchTermPage: function (term, sp) {
      var parts = term.split("|");
      var targetUrl = buildQuoted3DSearchUrl(baseUrl, parts[0], parts[1], sp);
      return parseVideoGrid({
        url: targetUrl,
        baseUrl: baseUrl,
        axios: axios,
        cheerio: cheerio,
        commonHeaders: commonHeaders,
        signal: signal,
        kvStore: kvStore,
        minDuration: 120,
        onNotFound: function () {
          deadCatTerms[term] = true;
        },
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

  if (!providerContext || !providerContext.axios || !providerContext.cheerio) return [];
  var axios = providerContext.axios;
  var cheerio = providerContext.cheerio;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  var baseUrl = await getBase(kvStore, axios);
  var category = getCategory(filter);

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
    var famRawTags = Array.isArray(category.rule34Tags) && category.rule34Tags.length > 0
      ? category.rule34Tags
      : ["family", "stepfamily", "step-family"];
    var famSeen = {};
    var famTags = [];
    for (var fi = 0; fi < famRawTags.length; fi++) {
      var fNorm = slugifySearchWord(famRawTags[fi]);
      if (fNorm && !famSeen[fNorm]) { famSeen[fNorm] = true; famTags.push(fNorm); }
    }
    var fetchFamPage = async function (tp) {
      var fRes = await Promise.all(
        famTags.map(function (tag) {
          var sUrl = tp > 1
            ? baseUrl + "/search/" + encodeURIComponent(tag) + "/" + tp + "/"
            : baseUrl + "/search/" + encodeURIComponent(tag) + "/";
          return parseVideoGrid({
            url: sUrl,
            baseUrl: baseUrl,
            axios: axios,
            cheerio: cheerio,
            commonHeaders: commonHeaders,
            signal: signal,
            kvStore: kvStore,
          });
        })
      );
      var fMerged = interleavePosts(fRes);
      fMerged.sort(function (a, b) {
        return compareTitle(a.title || "", b.title || "");
      });
      return fMerged;
    };
    return getPooledCategoryPage({
      kvStore: kvStore,
      filter: "rule34video_v2_family",
      page: page,
      minDuration: 0,
      fetchTermPage: fetchFamPage,
    });
  }

  if (category && category.mode === "random_feed") {
    // The site paginates the homepage as /latest-updates/<n>/ (its own
    // pagination links) - plain /<n>/ can 404, which left page 2+ empty.
    var targetUrl = page <= 1 ? baseUrl + "/" : baseUrl + "/latest-updates/" + page + "/";
    var homePosts = await parseVideoGrid({
      url: targetUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
    });
    return dedupeAcrossPages(kvStore, "rule34video:homepage", homePosts, page);
  }

  if (category && category.mode === "multi_query") {
    var rawTags = Array.isArray(category.rule34Tags) ? category.rule34Tags : [];
    var seenTags = {};
    var tags = [];
    for (var ti = 0; ti < rawTags.length; ti++) {
      var normTag = slugifySearchWord(rawTags[ti]);
      if (normTag === "stepaunt") normTag = "step-aunt";
      if (normTag && !seenTags[normTag]) {
        seenTags[normTag] = true;
        tags.push(normTag);
      }
    }
    if (tags.length === 0) {
      return [];
    }

    var fetchTermPage = async function (tp) {
      var tagResults = [];
      for (var b = 0; b < tags.length; b += 4) {
        if (signal && signal.aborted) break;
        var batch = tags.slice(b, b + 4);
        var batchRes = await Promise.all(
          batch.map(function (tag) {
            var cleanTag = encodeURIComponent(tag);
            var searchUrl =
              tp > 1
                ? baseUrl + "/search/" + cleanTag + "/" + tp + "/"
                : baseUrl + "/search/" + cleanTag + "/";
            return parseVideoGrid({
              url: searchUrl,
              baseUrl: baseUrl,
              axios: axios,
              cheerio: cheerio,
              commonHeaders: commonHeaders,
              signal: signal,
              kvStore: kvStore,
            });
          })
        );
        for (var bi = 0; bi < batchRes.length; bi++) tagResults.push(batchRes[bi]);
        if (b + 4 < tags.length && !(signal && signal.aborted)) {
          await new Promise(function (r) {
            setTimeout(r, 120);
          });
        }
      }
      var merged = interleavePosts(tagResults);
      merged.sort(function (a, b) {
        return compareTitle(a.title || "", b.title || "");
      });
      return merged;
    };
    return getPooledCategoryPage({
      kvStore: kvStore,
      filter: "rule34video_v2_" + filter,
      page: page,
      minDuration: 0,
      fetchTermPage: fetchTermPage,
    });
  }

  if (filter === "/family/" || filter === "/family") {
    var familyUrl2 =
      page > 1
        ? baseUrl + "/search/family/" + page + "/"
        : baseUrl + "/search/family/";
    var famPosts2 = await parseVideoGrid({
      url: familyUrl2,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
    });
    return dedupeAcrossPages(kvStore, "rule34video:family", famPosts2, page);
  }

  var targetUrl2;
  var cleanFilter = String(filter || "").trim();
  if (!cleanFilter || cleanFilter === "homepage" || cleanFilter === "/?home=1" || cleanFilter === "/") {
    targetUrl2 = page <= 1 ? baseUrl + "/" : baseUrl + "/latest-updates/" + page + "/";
  } else {
    var pathPart = cleanFilter.charAt(0) === "/" ? cleanFilter : "/" + cleanFilter;
    if (pathPart.includes("?")) {
      targetUrl2 = page > 1 ? baseUrl + pathPart + "&from=" + page : baseUrl + pathPart;
    } else {
      var noTrail = pathPart.replace(/\/+$/, "");
      targetUrl2 = page > 1 ? baseUrl + noTrail + "/" + page + "/" : baseUrl + noTrail + "/";
    }
  }

  var fallbackPosts = await parseVideoGrid({
    url: targetUrl2,
    baseUrl: baseUrl,
    axios: axios,
    cheerio: cheerio,
    commonHeaders: commonHeaders,
    signal: signal,
    kvStore: kvStore,
  });
  return dedupeAcrossPages(kvStore, "rule34video:" + (cleanFilter || "homepage"), fallbackPosts, page);
};

var R34_ALBUMS_KV_KEY = "r34_albums";
var R34_ALBUMS_MAX = 120;
var R34_ALBUM_RULES = [
  { id: "compilation", label: "Compilation", sortNatural: false, re: /(?:^|[^a-z0-9])compilations?(?:$|[^a-z0-9])/i },
  { id: "collection", label: "Collection", sortNatural: false, re: /(?:^|[^a-z0-9])collections?(?:$|[^a-z0-9])/i },
  { id: "family_guy", label: "Family Guy", sortNatural: true, re: /(?:^|[^a-z0-9])family[\s_-]+guy(?:$|[^a-z0-9])/i },
  { id: "family_rules", label: "Family Rules", sortNatural: true, re: /(?:^|[^a-z0-9])family[\s_-]+rules(?:$|[^a-z0-9])/i },
];
var GENERIC_PREFIX_WORDS = {
  "3d": 1, "sfm": 1, "mmd": 1, "cgi": 1, "blender": 1, "hentai": 1, "anime": 1,
  "animation": 1, "animated": 1, "hot": 1, "sexy": 1, "cute": 1, "new": 1, "best": 1,
  "big": 1, "huge": 1, "real": 1, "step": 1, "my": 1, "the": 1, "a": 1, "an": 1,
  "pov": 1, "futa": 1, "milf": 1, "teen": 1, "blonde": 1, "brunette": 1, "asian": 1,
  "ebony": 1, "anal": 1, "oral": 1, "hardcore": 1, "rough": 1, "sweet": 1, "little": 1,
  "part": 1, "episode": 1, "ep": 1, "vol": 1, "volume": 1, "chapter": 1, "compilation": 1, "collection": 1,
};

function r34AlbumKey(link) {
  var s = String(link || "").trim();
  var m = s.match(/\/video\/(\d+)/);
  if (m) return "v:" + m[1];
  return s.replace(/\/+$/, "");
}

function extractSameNameKey(title) {
  var clean = String(title || "")
    .replace(/\s+\d{1,2}:\d{2}\s*$/, "")
    .replace(/\s+\d+\s*min\s*$/i, "")
    .trim();
  if (!clean) return null;

  var sepMatch = clean.match(/^(.+?)\s*(?:\s[-–—|]\s|:\s)\s*(.+)$/);
  if (sepMatch) {
    var rawPrefix = sepMatch[1].trim();
    var normPrefix = rawPrefix.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    var pWords = normPrefix ? normPrefix.split(" ") : [];
    if (
      (pWords.length >= 2 && !GENERIC_PREFIX_WORDS[pWords[0]]) ||
      (pWords.length === 1 && pWords[0].length >= 4 && !GENERIC_PREFIX_WORDS[pWords[0]])
    ) {
      return { key: "sep:" + normPrefix, label: rawPrefix };
    }
  }

  var words = clean.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 3 && !GENERIC_PREFIX_WORDS[words[0]] && !GENERIC_PREFIX_WORDS[words[1]]) {
    var rawWords = clean.split(/\s+/);
    var label = rawWords.slice(0, 2).join(" ").replace(/[-–—:]+$/, "").trim();
    return { key: "w2:" + words[0] + " " + words[1], label: label };
  }

  return null;
}

async function saveR34Albums(kvStore, entries) {
  if (!entries.length || !kvStore || typeof kvStore.get !== "function" || typeof kvStore.set !== "function") {
    return;
  }
  try {
    var raw = await kvStore.get(R34_ALBUMS_KV_KEY);
    var map = {};
    if (raw) {
      var parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        map = parsed;
      }
    }
    var now = Date.now();
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      map[entry.key] = {
        albumType: entry.albumType,
        label: entry.label,
        title: entry.title,
        image: entry.image,
        items: entry.items,
        ts: now + i,
      };
    }
    var keys = Object.keys(map);
    if (keys.length > R34_ALBUMS_MAX) {
      keys.sort(function (a, b) {
        return ((map[a] && map[a].ts) || 0) - ((map[b] && map[b].ts) || 0);
      });
      var dropCount = keys.length - R34_ALBUMS_MAX;
      for (var d = 0; d < dropCount; d++) {
        delete map[keys[d]];
      }
    }
    await kvStore.set(R34_ALBUMS_KV_KEY, JSON.stringify(map));
  } catch (e) {}
}

function buildAlbumCard(albumType, label, items, kvEntries) {
  var first = items[0];
  var cleanLabel = decodeHtmlEntities(label || "Videos");
  var cleanTitle = decodeHtmlEntities(first.title || cleanLabel);
  var badge = cleanLabel && cleanLabel.length <= 16 ? cleanLabel + " · " + items.length : items.length + " videos";
  kvEntries.push({
    key: r34AlbumKey(first.link),
    albumType: albumType,
    label: cleanLabel,
    title: cleanTitle,
    image: first.image,
    items: items.map(function (it) {
      return { title: decodeHtmlEntities(it.title), link: it.link, image: it.image };
    }),
  });
  return {
    title: cleanTitle,
    link: first.link,
    image: first.image,
    tag: first.tag,
    _dur: first._dur || 0,
    cornerTag: badge,
  };
}

async function groupRule34Posts(posts, kvStore) {
  var input = Array.isArray(posts) ? posts : [];
  if (input.length === 0) return [];

  var ruleBuckets = {};
  var itemBucket = [];
  for (var i = 0; i < input.length; i++) {
    var p = input[i];
    var title = (p && p.title) || "";
    var matchedId = null;
    if (p && p.link) {
      for (var r = 0; r < R34_ALBUM_RULES.length; r++) {
        if (R34_ALBUM_RULES[r].re.test(title)) {
          matchedId = R34_ALBUM_RULES[r].id;
          break;
        }
      }
    }
    if (matchedId) {
      if (!ruleBuckets[matchedId]) ruleBuckets[matchedId] = [];
      ruleBuckets[matchedId].push(p);
      itemBucket.push(matchedId);
    } else {
      itemBucket.push(null);
    }
  }

  var albumsByType = {};
  var kvEntries = [];
  for (var r2 = 0; r2 < R34_ALBUM_RULES.length; r2++) {
    var rule = R34_ALBUM_RULES[r2];
    var list = ruleBuckets[rule.id];
    if (list && list.length >= 2) {
      var ordered = rule.sortNatural
        ? list.slice().sort(function (a, b) { return naturalCompare(a.title, b.title); })
        : list;
      albumsByType[rule.id] = buildAlbumCard(rule.id, rule.label, ordered, kvEntries);
    }
  }

  var intermediate = [];
  var emittedPlaceholder = {};
  for (var j = 0; j < input.length; j++) {
    var bucket = itemBucket[j];
    if (bucket && albumsByType[bucket]) {
      if (!emittedPlaceholder[bucket]) {
        emittedPlaceholder[bucket] = true;
        intermediate.push({ __r34Album: bucket });
      }
      continue;
    }
    intermediate.push(input[j]);
  }

  var afterSeries = groupSeriesPosts(intermediate);

  var nameGroups = {};
  var nameKeysByIdx = [];
  for (var k = 0; k < afterSeries.length; k++) {
    var card = afterSeries[k];
    if (!card || card.__r34Album || /\b\d+\s+parts$/i.test(card.cornerTag || "") || !card.link) {
      nameKeysByIdx.push(null);
      continue;
    }
    var extracted = extractSameNameKey(card.title);
    if (extracted) {
      if (!nameGroups[extracted.key]) {
        nameGroups[extracted.key] = { label: extracted.label, items: [] };
      }
      nameGroups[extracted.key].items.push(card);
      nameKeysByIdx.push(extracted.key);
    } else {
      nameKeysByIdx.push(null);
    }
  }

  var nameAlbumCards = {};
  for (var nk in nameGroups) {
    if (nameGroups[nk].items.length >= 2) {
      var sortedItems = nameGroups[nk].items.slice().sort(function (a, b) {
        return naturalCompare(a.title, b.title);
      });
      nameAlbumCards[nk] = buildAlbumCard("series_name", nameGroups[nk].label, sortedItems, kvEntries);
    }
  }

  await saveR34Albums(kvStore, kvEntries);

  var finalOut = [];
  var emittedName = {};
  for (var m = 0; m < afterSeries.length; m++) {
    var cur = afterSeries[m];
    if (cur && cur.__r34Album && albumsByType[cur.__r34Album]) {
      finalOut.push(albumsByType[cur.__r34Album]);
      continue;
    }
    var nKey = nameKeysByIdx[m];
    if (nKey && nameAlbumCards[nKey]) {
      if (!emittedName[nKey]) {
        emittedName[nKey] = true;
        finalOut.push(nameAlbumCards[nKey]);
      }
      continue;
    }
    finalOut.push(cur);
  }
  return finalOut;
}

export const getPosts = async function (params) {
  if (!params) return [];
  var posts = await getPostsImpl(params);
  // The 2-minute minimum is a 3D-mode rule (see the only3D setting).
  // Normal mode shows every video the site lists: applying it here hid
  // ~65% of the feed (23 cards -> 8 posts on the live homepage).
  return groupRule34Posts(posts || [], params.providerContext && params.providerContext.kvStore);
};

const getSearchPostsImpl = async function (params) {
  if (!params) return [];
  var searchQuery = params.searchQuery;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;

  if (!providerContext || !providerContext.axios || !providerContext.cheerio) return [];
  var axios = providerContext.axios;
  var cheerio = providerContext.cheerio;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  var baseUrl = await getBase(kvStore, axios);
  var rawQ = String(searchQuery || "").trim();
  if (!rawQ) return [];
  var normQuery = rawQ.toLowerCase().replace(/\s+/g, " ");
  var slugQuery = slugifySearchWord(rawQ);
  var cleanQuery = encodeURIComponent(slugQuery || rawQ.replace(/\s+/g, "-"));

  var threeDOn = await is3DOn(kvStore);

  if (threeDOn) {
    var deadSearchQuals = {};
    return getPooledSearchPage({
      kvStore: kvStore,
      query: "r34_3d_v3:" + normQuery,
      page: page,
      terms: R34_3D_QUALIFIERS,
      shouldStop: function () {
        return !!(signal && signal.aborted);
      },
      shouldRetireTerm: function (qual) {
        return !!deadSearchQuals[qual];
      },
      fetchTermPage: function (qual, sp) {
        var targetUrl = buildQuoted3DSearchUrl(baseUrl, slugQuery || normQuery.replace(/\s+/g, "-"), qual, sp);
        return parseVideoGrid({
          url: targetUrl,
          baseUrl: baseUrl,
          axios: axios,
          cheerio: cheerio,
          commonHeaders: commonHeaders,
          signal: signal,
          kvStore: kvStore,
          minDuration: 120,
          onNotFound: function () {
            deadSearchQuals[qual] = true;
          },
        });
      },
    });
  }

  var notFoundNormal = false;
  var fetchSitePage = function (sp) {
    var targetUrl =
      sp > 1
        ? baseUrl + "/search/" + cleanQuery + "/" + sp + "/"
        : baseUrl + "/search/" + cleanQuery + "/";
    return parseVideoGrid({
      url: targetUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
      onNotFound: function () {
        notFoundNormal = true;
      },
    });
  };

  return getPooledSearchPage({
    kvStore: kvStore,
    query: "r34_v2:" + normQuery,
    page: page,
    shouldStop: function () {
      return notFoundNormal || !!(signal && signal.aborted);
    },
    fetchSitePage: fetchSitePage,
  });
};

export const getSearchPosts = async function (params) {
  if (!params) return [];
  var posts = await getSearchPostsImpl(params);
  // Same as getPosts: the 2-minute minimum is 3D-only.
  return groupRule34Posts(posts || [], params.providerContext && params.providerContext.kvStore);
};
