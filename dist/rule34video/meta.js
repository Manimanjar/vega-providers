// @vega-provider rule34video
// @vega-version 2.4.12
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

// providers/rule34video/meta.ts
var meta_exports = {};
__export(meta_exports, {
  getMeta: () => getMeta
});
module.exports = __toCommonJS(meta_exports);

// providers/series.ts
function normalizeBase(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
function wordCount(text) {
  var n = normalizeBase(text);
  return n ? n.split(" ").length : 0;
}
function r34PreviewFromLink(link, baseUrl) {
  var m = String(link || "").match(/\/video\/(\d+)/);
  if (!m) return "";
  var vid = parseInt(m[1], 10);
  var bucket = Math.floor(vid / 1e3) * 1e3;
  return baseUrl + "/contents/videos_screenshots/" + bucket + "/" + vid + "/preview.jpg";
}
function stripTrailingDuration(title) {
  return String(title || "").replace(/\s+\d{1,2}:\d{2}\s*$/, "").replace(/\s+\d+\s*min\s*$/i, "").trim();
}
function isYearLike(num) {
  return Number.isInteger(num) && num >= 1900 && num <= 2100;
}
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
    /^(.*?)\s*[-–—:]?\s*(?:\b(?:part|pt\.?|volume|vol\.?|v\.?|episode|ep\.?|chapter|ch\.?|season|s\.?|book|bk\.?)|#)\s*(\d+(?:\.\d+)?)\b\s*(.*)$/i
  );
  if (m) {
    var base1 = m[1].trim().replace(/[-–—:]+$/, "").trim();
    var num1 = parseFloat(m[2]);
    if (base1 && wordCount(base1) >= 2 && num1 < 1e3) {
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
    if (base2 && wordCount(base2) >= 2 && num2 < 1e3 && !isYearLike(num2)) {
      return {
        base: base2,
        baseKey: normalizeBase(base2),
        partNum: num2,
        partLabel: "Part " + m[2],
        subtitle: (m[3] || "").trim()
      };
    }
  }
  m = clean.match(/^(.*?)\s+(\d+(?:\.\d+)?)\s*[-–—]?\s*(.*)$/);
  if (m) {
    var base3 = m[1].trim();
    var num3 = parseFloat(m[2]);
    if (base3 && wordCount(base3) >= 2 && num3 < 1e3 && !isYearLike(num3)) {
      return {
        base: base3,
        baseKey: normalizeBase(base3),
        partNum: num3,
        partLabel: "Part " + m[2],
        subtitle: (m[3] || "").trim()
      };
    }
  }
  return null;
}
function isExplicitSeriesTitle(title) {
  var clean = stripTrailingDuration(title);
  if (!clean) return false;
  return /[-–—:]?\s*(?:\b(?:part|pt\.?|volume|vol\.?|v\.?|episode|ep\.?|chapter|ch\.?|season|s\.?|book|bk\.?)|#)\s*\d+/i.test(clean);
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
async function fetchSeriesParts(opts) {
  var axios = opts.axios;
  var cheerio = opts.cheerio;
  var baseUrl = opts.baseUrl;
  var site = opts.site;
  var baseTitle = opts.baseTitle;
  var commonHeaders = opts.commonHeaders || {};
  var signal = opts.signal;
  if (!axios || !cheerio || !baseUrl || !baseTitle) return [];
  var baseKey = normalizeBase(baseTitle);
  if (!baseKey) return [];
  var searchUrl;
  if (site === "xvideos") {
    searchUrl = baseUrl + "/?k=" + encodeURIComponent(baseTitle) + "&p=0";
  } else if (site === "pornhub") {
    searchUrl = baseUrl + "/webmasters/search?search=" + encodeURIComponent(baseTitle) + "&thumbsize=large_hd";
  } else {
    searchUrl = baseUrl + "/search/" + encodeURIComponent(baseTitle.trim().replace(/\s+/g, "-")) + "/";
  }
  var posts = [];
  try {
    var res = null;
    var lastErr = null;
    for (var attempt = 0; attempt < 2; attempt++) {
      try {
        res = await axios.get(searchUrl, {
          headers: Object.assign({}, commonHeaders, {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            Referer: baseUrl + "/"
          }),
          timeout: 12e3,
          signal
        });
        lastErr = null;
        break;
      } catch (e) {
        lastErr = e;
        if (attempt === 0) {
          await new Promise(function(resolve) {
            setTimeout(resolve, 800);
          });
        }
      }
    }
    if (!res) throw lastErr || new Error("series search failed");
    if (site === "pornhub") {
      var vids = res.data && Array.isArray(res.data.videos) ? res.data.videos : [];
      for (var vi = 0; vi < vids.length; vi++) {
        var v = vids[vi];
        if (!v || !v.title || !v.url) continue;
        var durSec = 0;
        if (typeof v.duration === "number") durSec = v.duration;
        else if (typeof v.duration === "string") {
          var dp = v.duration.split(":").map(function(x) {
            return parseInt(x, 10) || 0;
          });
          if (dp.length === 3) durSec = dp[0] * 3600 + dp[1] * 60 + dp[2];
          else if (dp.length === 2) durSec = dp[0] * 60 + dp[1];
          else if (dp.length === 1) durSec = dp[0];
        }
        var thumb = v.default_thumb || v.thumbs && v.thumbs[0] && v.thumbs[0].src || "";
        posts.push({
          title: v.title,
          link: v.url,
          image: thumb,
          _dur: durSec
        });
      }
      if (vids.length >= 30) {
        try {
          var res2 = await axios.get(searchUrl + "&page=2", {
            headers: Object.assign({}, commonHeaders, {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
              Referer: baseUrl + "/"
            }),
            timeout: 1e4,
            signal
          });
          var vids2 = res2.data && Array.isArray(res2.data.videos) ? res2.data.videos : [];
          for (var vi2 = 0; vi2 < vids2.length; vi2++) {
            var v2 = vids2[vi2];
            if (!v2 || !v2.title || !v2.url) continue;
            var durSec2 = 0;
            if (typeof v2.duration === "number") durSec2 = v2.duration;
            else if (typeof v2.duration === "string") {
              var dp2 = v2.duration.split(":").map(function(x) {
                return parseInt(x, 10) || 0;
              });
              if (dp2.length === 3) durSec2 = dp2[0] * 3600 + dp2[1] * 60 + dp2[2];
              else if (dp2.length === 2) durSec2 = dp2[0] * 60 + dp2[1];
              else if (dp2.length === 1) durSec2 = dp2[0];
            }
            var thumb2 = v2.default_thumb || v2.thumbs && v2.thumbs[0] && v2.thumbs[0].src || "";
            posts.push({
              title: v2.title,
              link: v2.url,
              image: thumb2,
              _dur: durSec2
            });
          }
        } catch (e2) {
        }
      }
    } else {
      var $ = cheerio.load(res.data || "");
      if (site === "xvideos") {
        $(".thumb-block").each(function(_, element) {
          var $el = $(element);
          var titleLink = $el.find("p.title a, .thumb-under p.title a, .title a").first();
          var rawTitle = titleLink.attr("title") || "";
          if (!rawTitle) {
            var cloned = titleLink.clone();
            cloned.find("span").remove();
            rawTitle = cloned.text().trim();
          }
          var rawHref = titleLink.attr("href") || $el.find(".thumb-inside a").first().attr("href") || "";
          if (!rawHref || !rawTitle || !/\/video(?:\.|\/)/i.test(rawHref)) return;
          var img = $el.find("img").first();
          var rawImg = img.attr("data-src") || img.attr("data-srcset") || img.attr("src") || "";
          rawImg = String(rawImg).split(",")[0].trim().split(/\s+/)[0];
          if (rawImg.indexOf("data:") === 0 || rawImg.indexOf("lightbox-blank.gif") !== -1) rawImg = "";
          var image = rawImg.replace(/THUMBNUM/g, "1").replace(/^\/\//, "https://");
          var durText = $el.find(".duration, .video-duration").first().text().trim();
          var durSec3 = 0;
          var mm = durText.match(/(\d+)\s*min/i);
          var ss = durText.match(/(\d+)\s*sec/i);
          var hh = durText.match(/(\d+)\s*h/i);
          if (hh) durSec3 += parseInt(hh[1], 10) * 3600;
          if (mm) durSec3 += parseInt(mm[1], 10) * 60;
          if (ss) durSec3 += parseInt(ss[1], 10);
          posts.push({
            title: rawTitle,
            link: rawHref.startsWith("http") ? rawHref : baseUrl + (rawHref.startsWith("/") ? "" : "/") + rawHref,
            image,
            _dur: durSec3
          });
        });
      } else {
        $(".item.thumb, [data-video-card-id]").each(function(_, element) {
          var $el = $(element);
          var a = $el.find('a.th, a[href*="/video/"]').first();
          var rawHref = a.attr("href") || "";
          var rawTitle = a.attr("title") || $el.find("img.thumb").attr("alt") || "";
          if (!rawHref || !rawTitle) return;
          if (rawHref.indexOf("/video/") === -1 && rawHref.indexOf("/videos/") === -1) return;
          var img = $el.find("img.thumb, img").first();
          var image = img.attr("data-rd-src") || img.attr("data-rd-jpg") || img.attr("data-src") || img.attr("src") || "";
          if (image && image.indexOf("/contents/videos_screenshots/") !== -1) {
            image = image.replace(/\/\d+x\d+\/\d+\.jpg$/i, "/preview.jpg");
          }
          if (!image || image.indexOf("data:") === 0) {
            var idm = String(rawHref).match(/\/video\/(\d+)/);
            if (idm) {
              var vid2 = parseInt(idm[1], 10);
              var bucket2 = Math.floor(vid2 / 1e3) * 1e3;
              image = baseUrl + "/contents/videos_screenshots/" + bucket2 + "/" + vid2 + "/preview.jpg";
            }
          }
          if (!image || image.indexOf("data:") === 0) {
            var absLink = rawHref.startsWith("http") ? rawHref : baseUrl + (rawHref.startsWith("/") ? "" : "/") + rawHref;
            image = r34PreviewFromLink(absLink, baseUrl) || image;
          }
          var durText = $el.find(".time").first().text().trim();
          var durSec3 = 0;
          var parts = durText.split(":").map(function(x) {
            return parseInt(x, 10) || 0;
          });
          if (parts.length === 2) durSec3 = parts[0] * 60 + parts[1];
          else if (parts.length === 3) durSec3 = parts[0] * 3600 + parts[1] * 60 + parts[2];
          posts.push({
            title: rawTitle,
            link: rawHref.startsWith("http") ? rawHref : baseUrl + (rawHref.startsWith("/") ? "" : "/") + rawHref,
            image,
            _dur: durSec3
          });
        });
      }
    }
  } catch (e) {
    return [];
  }
  var seen = {};
  var kept = [];
  for (var i = 0; i < posts.length; i++) {
    var p = posts[i];
    if (!p.link || seen[p.link]) continue;
    var parsed = parsePartTitle(p.title);
    if (parsed && parsed.baseKey === baseKey && parsed.partNum != null) {
      seen[p.link] = true;
      kept.push({
        title: p.title,
        link: p.link,
        image: p.image,
        _dur: p._dur || 0,
        partNum: parsed.partNum,
        partLabel: parsed.partLabel
      });
    } else if (parsed && parsed.baseKey === baseKey && parsed.partNum == null) {
      seen[p.link] = true;
      kept.push({
        title: p.title,
        link: p.link,
        image: p.image,
        _dur: p._dur || 0,
        partNum: null,
        partLabel: parsed.partLabel
      });
    } else {
      var titleNorm = normalizeBase(p.title);
      if (titleNorm.indexOf(baseKey + " ") === 0) {
        var rest = titleNorm.slice(baseKey.length).trim();
        if (rest && rest.split(" ").length <= 6) {
          seen[p.link] = true;
          kept.push({
            title: p.title,
            link: p.link,
            image: p.image,
            _dur: p._dur || 0,
            partNum: null,
            partLabel: rest.split(" ").map(function(w) {
              return w.charAt(0).toUpperCase() + w.slice(1);
            }).join(" ")
          });
        }
      }
    }
  }
  var sorted = sortParts(kept);
  return sorted.slice(0, 200);
}

// providers/rule34video/meta.ts
var DEFAULT_BASE_URL = "https://rule34video.com";
var RELAY_BASE = "https://vega-tv.vercel.app";
var HTTP_ORIGIN_RE = /^https?:\/\//i;
var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var memoryCache = { data: null, expiresAt: 0 };
function isDdosChallengeHtml(html) {
  if (!html) return false;
  if (/item\s+thumb|data-video-card-id|flashvars|vp-tags/i.test(html)) return false;
  return /ddos-guard|access denied\.|checking your browser/i.test(html.slice(0, 1200));
}
function buildProxyUrl(targetUrl, baseUrl) {
  return RELAY_BASE + "/api/proxy?referer=" + encodeURIComponent(baseUrl + "/") + "&origin=" + encodeURIComponent(baseUrl) + "&url=" + encodeURIComponent(targetUrl);
}
var NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "\u2013",
  mdash: "\u2014",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201C",
  rdquo: "\u201D",
  hellip: "\u2026",
  copy: "\xA9",
  reg: "\xAE",
  trade: "\u2122",
  times: "\xD7",
  divide: "\xF7",
  deg: "\xB0",
  middot: "\xB7",
  bull: "\u2022",
  iexcl: "\xA1",
  iquest: "\xBF",
  cent: "\xA2",
  pound: "\xA3",
  yen: "\xA5",
  euro: "\u20AC",
  laquo: "\xAB",
  raquo: "\xBB",
  larr: "\u2190",
  uarr: "\u2191",
  rarr: "\u2192",
  darr: "\u2193",
  harr: "\u2194",
  hearts: "\u2665",
  spades: "\u2660",
  clubs: "\u2663",
  diams: "\u2666",
  Agrave: "\xC0",
  Aacute: "\xC1",
  Acirc: "\xC2",
  Atilde: "\xC3",
  Auml: "\xC4",
  Aring: "\xC5",
  AElig: "\xC6",
  Ccedil: "\xC7",
  Egrave: "\xC8",
  Eacute: "\xC9",
  Ecirc: "\xCA",
  Euml: "\xCB",
  Igrave: "\xCC",
  Iacute: "\xCD",
  Icirc: "\xCE",
  Iuml: "\xCF",
  ETH: "\xD0",
  Ntilde: "\xD1",
  Ograve: "\xD2",
  Oacute: "\xD3",
  Ocirc: "\xD4",
  Otilde: "\xD5",
  Ouml: "\xD6",
  Oslash: "\xD8",
  Ugrave: "\xD9",
  Uacute: "\xDA",
  Ucirc: "\xDB",
  Uuml: "\xDC",
  Yacute: "\xDD",
  THORN: "\xDE",
  szlig: "\xDF",
  agrave: "\xE0",
  aacute: "\xE1",
  acirc: "\xE2",
  atilde: "\xE3",
  auml: "\xE4",
  aring: "\xE5",
  aelig: "\xE6",
  ccedil: "\xE7",
  egrave: "\xE8",
  eacute: "\xE9",
  ecirc: "\xEA",
  euml: "\xEB",
  igrave: "\xEC",
  iacute: "\xED",
  icirc: "\xEE",
  iuml: "\xEF",
  eth: "\xF0",
  ntilde: "\xF1",
  ograve: "\xF2",
  oacute: "\xF3",
  ocirc: "\xF4",
  otilde: "\xF5",
  ouml: "\xF6",
  oslash: "\xF8",
  ugrave: "\xF9",
  uacute: "\xFA",
  ucirc: "\xFB",
  uuml: "\xFC",
  yacute: "\xFD",
  thorn: "\xFE",
  yuml: "\xFF"
};
function decodeHtmlEntities(input) {
  let s = String(input == null ? "" : input);
  if (s.indexOf("&") === -1) return s;
  for (let pass = 0; pass < 2; pass++) {
    const next = s.replace(/&(#x[0-9a-f]+|#\d+|[a-zA-Z]+);/g, (full, ent) => {
      if (ent.charAt(0) === "#") {
        const cp = ent.charAt(1) === "x" || ent.charAt(1) === "X" ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
        if (!isNaN(cp) && cp > 0 && cp <= 1114111) {
          try {
            return String.fromCodePoint(cp);
          } catch (e) {
            return full;
          }
        }
        return full;
      }
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, ent) ? NAMED_ENTITIES[ent] : full;
    });
    if (next === s) break;
    s = next;
  }
  return s;
}
function cleanSiteTitle(t) {
  return decodeHtmlEntities(t).replace(/\s*-\s*Rule34video(\.com)?\s*$/i, "").trim();
}
function normalizeUrl(raw, baseUrl) {
  const s = decodeHtmlEntities(raw).trim().replace(/\\\//g, "/");
  if (!s || s === "#" || /^javascript:/i.test(s) || /^data:/i.test(s)) return "";
  if (HTTP_ORIGIN_RE.test(s)) return s;
  if (s.startsWith("//")) return "https:" + s;
  return `${baseUrl.replace(/\/+$/, "")}${s.startsWith("/") ? "" : "/"}${s}`;
}
function upgradeImage(raw, baseUrl) {
  const u = normalizeUrl(raw, baseUrl);
  if (!u) return "";
  if (u.includes("/contents/videos_screenshots/")) {
    return u.replace(/\/\d+x\d+\/\d+\.jpg$/i, "/preview.jpg");
  }
  return u;
}
async function getBase(kvStore) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string") {
        const cleanCustom = custom.trim().replace(/\/+$/, "");
        if (cleanCustom && HTTP_ORIGIN_RE.test(cleanCustom) && cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {
    }
  }
  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["rule34video"];
    if (cachedEntry && cachedEntry.url && HTTP_ORIGIN_RE.test(String(cachedEntry.url))) {
      return String(cachedEntry.url).trim().replace(/\/+$/, "");
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get("rule34video_baseUrlCacheV1");
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && HTTP_ORIGIN_RE.test(String(cached.url)) && cached.expiresAt > now) {
          return String(cached.url).trim().replace(/\/+$/, "");
        }
      }
    } catch (e) {
    }
    try {
      const learned = await kvStore.get("rule34video_learnedDomain");
      if (learned && typeof learned === "string" && /^https:\/\//i.test(learned.trim()) && learned.indexOf("vega-tv.vercel.app") === -1) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {
    }
  }
  return DEFAULT_BASE_URL;
}
function updateLearnedDomain(res, baseUrl, kvStore) {
  try {
    const body = res && typeof res.data === "string" ? res.data : "";
    if (!body || !/item\s+thumb|data-video-card-id|flashvars|rule34video/i.test(body)) return;
    const finalUrl = res && res.request && (res.request.responseURL || res.request.res && res.request.res.responseUrl) || res && res.config && res.config.url;
    if (finalUrl && typeof finalUrl === "string" && /^https:\/\//i.test(finalUrl)) {
      const origin = new URL(finalUrl).origin;
      if (origin && /^https:\/\//i.test(origin) && origin !== baseUrl && origin.indexOf("vega-tv.vercel.app") === -1 && kvStore && typeof kvStore.set === "function") {
        Promise.resolve(kvStore.set("rule34video_learnedDomain", origin)).catch(() => {
        });
      }
    }
  } catch (e) {
  }
}
function detectQualityFromPlayer(html, $) {
  const candidates = [];
  for (const m of html.matchAll(/(video_(?:alt_)?url\d*_text):\s*['"]([^'"]+)['"]/g)) {
    candidates.push(String(m[2] || "").toLowerCase());
  }
  for (const m of html.matchAll(/(video_(?:alt_)?url\d*):\s*['"](https?:\/\/[^'"]+)['"]/g)) {
    candidates.push(String(m[2] || "").toLowerCase());
  }
  $("a.tag_item_download, a[href*='download=true']").each((_, el) => {
    const href = String($(el).attr("href") || "").toLowerCase();
    const txt = String($(el).text() || "").toLowerCase();
    candidates.push(txt, href);
  });
  let best = 0;
  for (const c of candidates) {
    if (c.includes("2160") || /\b4k\b/.test(c) || c.includes("_4k")) best = Math.max(best, 2160);
    else if (c.includes("1080")) best = Math.max(best, 1080);
    else if (c.includes("720")) best = Math.max(best, 720);
    else if (c.includes("480")) best = Math.max(best, 480);
    else if (c.includes("360")) best = Math.max(best, 360);
  }
  return best > 0 ? best + "p" : "720p";
}
var R34_ALBUMS_KV_KEY = "r34_albums";
function r34AlbumKey(link) {
  const s = String(link || "").trim();
  const m = s.match(/\/video\/(\d+)/);
  if (m) return "v:" + m[1];
  return s.replace(/\/+$/, "");
}
async function getStoredAlbum(kvStore, url, rawLink) {
  if (!kvStore || typeof kvStore.get !== "function") return null;
  try {
    const raw = await kvStore.get(R34_ALBUMS_KV_KEY);
    if (!raw) return null;
    const map = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!map || typeof map !== "object") return null;
    const entry = map[r34AlbumKey(url)] || map[r34AlbumKey(rawLink)];
    if (entry && Array.isArray(entry.items) && entry.items.length >= 2) {
      return entry;
    }
  } catch (e) {
  }
  return null;
}
var getMeta = async function(params) {
  const { link, signal, providerContext } = params || {};
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || {};
  if (!axios || !cheerio || !link) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }
  const baseUrl = await getBase(kvStore);
  const url = normalizeUrl(link, baseUrl);
  if (!url) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }
  const storedAlbum = await getStoredAlbum(kvStore, url, link);
  if (storedAlbum) {
    const label = decodeHtmlEntities(
      storedAlbum.label || (storedAlbum.albumType === "compilation" ? "Compilation" : storedAlbum.albumType === "collection" ? "Collection" : "Videos")
    );
    const firstImage = upgradeImage(storedAlbum.image || "", baseUrl) || `${baseUrl}/apple-touch-icon.png`;
    return {
      title: decodeHtmlEntities(storedAlbum.title || label),
      synopsis: `${label} album \u2014 ${storedAlbum.items.length} videos.`,
      image: firstImage,
      poster: firstImage,
      imdbId: "",
      type: "series",
      tags: [],
      rating: "8.5/10",
      webUrl: url,
      linkList: [
        {
          title: label,
          directLinks: storedAlbum.items.map((item) => ({
            title: decodeHtmlEntities(item.title),
            link: normalizeUrl(item.link, baseUrl) || item.link,
            type: "movie"
          }))
        }
      ]
    };
  }
  if (signal && signal.aborted) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }
  try {
    const reqHeaders = {
      ...commonHeaders || {},
      "User-Agent": CHROME_UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Upgrade-Insecure-Requests": "1",
      Referer: baseUrl + "/"
    };
    let res = null;
    let html = "";
    let needProxy = false;
    let directErr = null;
    try {
      res = await axios.get(url, {
        headers: reqHeaders,
        signal,
        timeout: 12e3,
        maxRedirects: 5
      });
      html = res && typeof res.data === "string" ? res.data : "";
      if (isDdosChallengeHtml(html)) needProxy = true;
    } catch (eDirect) {
      directErr = eDirect;
      const st = eDirect && eDirect.response && eDirect.response.status;
      if (st === 404 || st === 410 || signal && signal.aborted) throw eDirect;
      if (eDirect && (eDirect.name === "AbortError" || eDirect.code === "ERR_CANCELED")) throw eDirect;
      if (st === 403 || st === 503) needProxy = true;
      else throw eDirect;
    }
    if (needProxy && !(signal && signal.aborted)) {
      try {
        const pRes = await axios.get(buildProxyUrl(url, baseUrl), {
          signal,
          timeout: 12e3,
          maxRedirects: 3
        });
        const pHtml = pRes && typeof pRes.data === "string" ? pRes.data : "";
        if (pHtml && !isDdosChallengeHtml(pHtml)) {
          res = pRes;
          html = pHtml;
          directErr = null;
        }
      } catch (eProxy) {
        if (directErr) throw directErr;
      }
    }
    if (directErr) throw directErr;
    updateLearnedDomain(res, baseUrl, kvStore);
    if (!html || isDdosChallengeHtml(html)) {
      return { title: "Rule34Video", type: "movie", linkList: [] };
    }
    const $ = cheerio.load(html);
    if (url.includes("/tags/") || url.includes("/categories/")) {
      const directLinks = [];
      const seenIds = /* @__PURE__ */ new Set();
      $(".item.thumb, [data-video-card-id]").each((_, element) => {
        const $el = $(element);
        const linkEl = $el.find("a.th, a[href*='/video/']").first();
        const rawHref = linkEl.attr("href") || "";
        const rawTitle = decodeHtmlEntities(
          linkEl.attr("title") || $el.find("img.thumb").attr("alt") || linkEl.text() || ""
        ).trim();
        if (!rawHref || !rawTitle) return;
        if (/^advertisement$/i.test(rawTitle) || !/\/video\/\d+/i.test(rawHref)) return;
        const idM = rawHref.match(/\/video\/(\d+)/i);
        const vid = idM ? idM[1] : rawHref;
        if (seenIds.has(vid)) return;
        seenIds.add(vid);
        const abs = normalizeUrl(rawHref, baseUrl);
        if (!abs) return;
        directLinks.push({
          title: rawTitle,
          link: abs,
          type: "movie"
        });
      });
      const tagTitle = (decodeHtmlEntities($("h1").first().text()) || cleanSiteTitle($("title").text()) || "Tag Playlist").replace(/\s+/g, " ").trim();
      const rawFirst = $(".item.thumb img").first();
      const firstCandidates = [
        rawFirst.attr("data-rd-src"),
        rawFirst.attr("data-original"),
        rawFirst.attr("src"),
        rawFirst.attr("data-rd-jpg")
      ];
      let firstImage = "";
      for (const c of firstCandidates) {
        const up = upgradeImage(c || "", baseUrl);
        if (up) {
          firstImage = up;
          break;
        }
      }
      if (!firstImage) firstImage = `${baseUrl}/apple-touch-icon.png`;
      return {
        title: tagTitle,
        synopsis: `Watch ${tagTitle} videos on Rule34Video.`,
        image: firstImage,
        poster: firstImage,
        imdbId: "",
        type: "series",
        tags: [],
        cast: [],
        rating: "8.5/10",
        webUrl: url,
        linkList: [
          {
            title: "Videos",
            directLinks
          }
        ]
      };
    }
    const noPlayerMsg = $(".no-player .message").first().text().replace(/\s+/g, " ").trim();
    if (noPlayerMsg && !/video_(?:alt_)?url\d*\s*:/i.test(html)) {
      return {
        title: "Unavailable",
        synopsis: noPlayerMsg,
        image: "",
        poster: "",
        imdbId: "",
        type: "movie",
        tags: [],
        cast: [],
        rating: "0/10",
        webUrl: url,
        linkList: []
      };
    }
    const title = (decodeHtmlEntities($("h1").first().text()) || decodeHtmlEntities($("meta[property='og:title']").attr("content")) || cleanSiteTitle($("title").text()) || "Video").replace(/\s+/g, " ").trim();
    const thumbMatch = html.match(/"thumbnailUrl"\s*:\s*"([^"]+)"/i);
    let image = upgradeImage(thumbMatch && thumbMatch[1] || "", baseUrl);
    if (!image) {
      const idMatch = url.match(/\/video\/(\d+)/);
      if (idMatch) {
        const vid = parseInt(idMatch[1], 10);
        const bucket = Math.floor(vid / 1e3) * 1e3;
        image = `${baseUrl}/contents/videos_screenshots/${bucket}/${vid}/preview.jpg`;
      }
    }
    const quality = detectQualityFromPlayer(html, $);
    const tags = [];
    const seenTagLower = /* @__PURE__ */ new Set();
    const addTag = (raw) => {
      const t = decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
      const k = t.toLowerCase();
      if (t && t !== "Tags" && !seenTagLower.has(k)) {
        seenTagLower.add(k);
        tags.push(t);
      }
    };
    const fvCatsM = html.match(/\bvideo_categories\s*:\s*['"]([^'"]+)['"]/i);
    if (fvCatsM && fvCatsM[1]) {
      for (const c of fvCatsM[1].split(",")) addTag(c);
    }
    $('.vp-tags a[href*="/tags/"]').each((_, el) => {
      addTag($(el).text());
    });
    let duration = "";
    const durMatch = html.match(
      /"duration":\s*"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?"/i
    );
    if (durMatch) {
      const h = parseInt(durMatch[1] || "0", 10);
      const m = parseInt(durMatch[2] || "0", 10);
      const s = parseInt(durMatch[3] || "0", 10);
      duration = h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
    }
    const synopsisParts = [
      `${title}${duration ? ` \u2014 ${duration}` : ""} \u2022 ${quality}.`
    ];
    if (tags.length > 0) {
      synopsisParts.push(`Tags: ${tags.join(", ")}.`);
    }
    const synopsis = synopsisParts.join(" ");
    const parsed = parsePartTitle(title);
    if (parsed && parsed.partNum != null && isExplicitSeriesTitle(title) && !(signal && signal.aborted)) {
      let seriesParts = [];
      try {
        seriesParts = await Promise.race([
          fetchSeriesParts({
            axios,
            cheerio,
            baseUrl,
            site: "rule34video",
            baseTitle: parsed.base,
            commonHeaders,
            signal
          }),
          new Promise((resolve) => setTimeout(() => resolve([]), 1500))
        ]);
      } catch (e) {
        seriesParts = [];
      }
      if (seriesParts.length >= 2) {
        const firstImage = upgradeImage(seriesParts[0] && seriesParts[0].image || "", baseUrl) || image;
        const seriesSynopsisParts = [
          parsed.base + " \u2014 " + seriesParts.length + " parts \u2022 " + quality + "."
        ];
        if (tags.length > 0) {
          seriesSynopsisParts.push("Tags: " + tags.join(", ") + ".");
        }
        return {
          title: decodeHtmlEntities(parsed.base),
          synopsis: seriesSynopsisParts.join(" "),
          image: firstImage,
          poster: firstImage,
          imdbId: "",
          type: "series",
          tags,
          cast: [],
          rating: "8.5/10",
          webUrl: url,
          linkList: [
            {
              title: "Parts",
              directLinks: seriesParts.map((p) => ({
                title: decodeHtmlEntities(p.title),
                link: p.link,
                type: "movie"
              }))
            }
          ]
        };
      }
    }
    return {
      title,
      synopsis,
      image,
      poster: image,
      imdbId: "",
      type: "movie",
      tags,
      cast: [],
      rating: "8.5/10",
      webUrl: url,
      linkList: [
        {
          title: "Stream Video",
          quality,
          directLinks: [
            {
              title,
              link: url,
              type: "movie"
            }
          ]
        }
      ]
    };
  } catch (err) {
    if (signal && signal.aborted || err && (err.name === "AbortError" || err.code === "ERR_CANCELED")) {
      return { title: "Rule34Video", type: "movie", linkList: [] };
    }
    const status = err && err.response && err.response.status;
    console.error("Rule34Video meta error:", err?.message || err);
    if (status === 404 || status === 410) {
      return {
        title: "Not Found",
        synopsis: "Video not found on Rule34Video.",
        image: "",
        poster: "",
        imdbId: "",
        type: "movie",
        tags: [],
        cast: [],
        rating: "0/10",
        linkList: []
      };
    }
    return {
      title: "Rule34Video",
      synopsis: "Watch video on Rule34Video.",
      image: "",
      poster: "",
      imdbId: "",
      type: "movie",
      tags: [],
      cast: [],
      rating: "8.0/10",
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: "Play",
              link: url,
              type: "movie"
            }
          ]
        }
      ]
    };
  }
};
