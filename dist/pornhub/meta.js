// @vega-provider pornhub
// @vega-version 2.4.16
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

// providers/pornhub/meta.ts
var meta_exports = {};
__export(meta_exports, {
  getMeta: () => getMeta,
  upgradePornhubImageUrl: () => upgradePornhubImageUrl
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

// providers/pornhub/meta.ts
var DEFAULT_BASE_URL = "https://www.pornhub.org";
var BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";
var HTTP_ORIGIN_RE = /^https?:\/\//i;
var memoryCache = { data: null, expiresAt: 0 };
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
  larr: "\u2190",
  rarr: "\u2192",
  uarr: "\u2191",
  darr: "\u2193",
  Agrave: "\xC0",
  Aacute: "\xC1",
  Acirc: "\xC2",
  Atilde: "\xC3",
  Auml: "\xC4",
  Ccedil: "\xC7",
  Egrave: "\xC8",
  Eacute: "\xC9",
  Ecirc: "\xCA",
  Iacute: "\xCD",
  Ntilde: "\xD1",
  Oacute: "\xD3",
  Ouml: "\xD6",
  Uacute: "\xDA",
  Uuml: "\xDC",
  agrave: "\xE0",
  aacute: "\xE1",
  acirc: "\xE2",
  atilde: "\xE3",
  auml: "\xE4",
  ccedil: "\xE7",
  egrave: "\xE8",
  eacute: "\xE9",
  ecirc: "\xEA",
  iacute: "\xED",
  ntilde: "\xF1",
  oacute: "\xF3",
  ouml: "\xF6",
  uacute: "\xFA",
  uuml: "\xFC",
  szlig: "\xDF"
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
    const cachedEntry = memoryCache.data["pornhub"];
    if (cachedEntry && cachedEntry.url && HTTP_ORIGIN_RE.test(String(cachedEntry.url))) {
      return String(cachedEntry.url).trim().replace(/\/+$/, "");
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && HTTP_ORIGIN_RE.test(String(cached.url)) && cached.expiresAt > now) {
          return String(cached.url).trim().replace(/\/+$/, "");
        }
      }
    } catch (e) {
    }
    try {
      const learned = await kvStore.get("pornhub_learnedDomain");
      if (learned && typeof learned === "string" && HTTP_ORIGIN_RE.test(learned.trim())) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {
    }
  }
  return DEFAULT_BASE_URL;
}
function getDistinctMirrors(baseUrl) {
  const list = [baseUrl, DEFAULT_BASE_URL, "https://de.pornhub.com"];
  const out = [];
  for (const item of list) {
    const b = String(item || "").trim().replace(/\/+$/, "");
    if (b && HTTP_ORIGIN_RE.test(b) && out.indexOf(b) === -1) out.push(b);
  }
  return out.slice(0, 2);
}
function parseViews(text) {
  const t = String(text || "").replace(/views?/i, "").trim();
  const m = t.match(/([\d.,]+)\s*([KM])?/i);
  if (!m) return 0;
  let n = parseFloat(m[1].replace(/,/g, "")) || 0;
  if (m[2] && m[2].toUpperCase() === "K") n *= 1e3;
  if (m[2] && m[2].toUpperCase() === "M") n *= 1e6;
  return Math.round(n);
}
function parseApiDuration(text) {
  const parts = String(text || "").split(":").map((p) => parseInt(p, 10) || 0);
  if (parts.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < parts.length; i++) s = s * 60 + parts[i];
  return s;
}
function upgradePornhubImageUrl(url) {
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
  if (cleanUrl.includes("pix-egi.phncdn.com") || cleanUrl.includes("ei.phncdn.com") || cleanUrl.includes("pix-fl.phncdn.com") && cleanUrl.includes("hdnea=")) {
    return cleanUrl;
  }
  if (cleanUrl.includes("pix-cdn77.phncdn.com") && cleanUrl.includes("hdnea=")) {
    return cleanUrl.replace("pix-cdn77.phncdn.com", "pix-fl.phncdn.com");
  }
  return cleanUrl;
}
function extractViewkey(link) {
  const m = String(link || "").match(/viewkey=([a-zA-Z0-9]+)/i);
  return m ? m[1] : null;
}
function normalizePageUrl(rawLink, baseUrl) {
  const s = String(rawLink || "").trim();
  if (!s) return "";
  if (s.startsWith("//")) return "https:" + s;
  if (HTTP_ORIGIN_RE.test(s)) return s;
  return `${baseUrl.replace(/\/+$/, "")}${s.startsWith("/") ? "" : "/"}${s}`;
}
function hasGoodMetaThumb(video) {
  if (!video) return false;
  const list = [video.default_thumb, video.thumb];
  if (Array.isArray(video.thumbs)) {
    for (const t of video.thumbs) if (t && t.src) list.push(t.src);
  }
  for (const c of list) {
    if (c && typeof c === "string") {
      const up = upgradePornhubImageUrl(c);
      if (up && (up.includes("ei.phncdn.com") || up.includes("pix-egi.phncdn.com") || up.includes("pix-fl.phncdn.com") && up.includes("hdnea="))) {
        return true;
      }
    }
  }
  return false;
}
async function fetchVideoById(viewkey, axios, candidateBases, signal) {
  const thumbSizes = ["large_hd", "large", "medium", "large_hd"];
  let fallbackVideo = null;
  for (const base of candidateBases) {
    for (const ts of thumbSizes) {
      if (signal && signal.aborted) return fallbackVideo;
      try {
        const apiUrl = `${base}/webmasters/video_by_id?id=${encodeURIComponent(viewkey)}&thumbsize=${ts}`;
        const res = await axios.get(apiUrl, {
          headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0"
          },
          signal,
          timeout: 4500
        });
        let data = res && res.data;
        if (typeof data === "string") {
          try {
            data = JSON.parse(data);
          } catch (e) {
            data = null;
          }
        }
        if (data && data.video) {
          if (hasGoodMetaThumb(data.video)) return data.video;
          if (!fallbackVideo) fallbackVideo = data.video;
        }
      } catch (e) {
        if (signal && signal.aborted) return fallbackVideo;
        const status = e && e.response && e.response.status;
        if (status === 404 || status === 410) return null;
        break;
      }
    }
    if (fallbackVideo && hasGoodMetaThumb(fallbackVideo)) return fallbackVideo;
  }
  return fallbackVideo;
}
var getMeta = async function(params) {
  const { link, signal, providerContext } = params || {};
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || {};
  if (!axios || !cheerio || !link) {
    return { title: "PornHub Video", type: "movie", linkList: [] };
  }
  if (signal && signal.aborted) {
    return { title: "PornHub Video", type: "movie", linkList: [] };
  }
  const baseUrl = await getBase(kvStore);
  const viewkey = extractViewkey(link);
  const safeWebUrl = normalizePageUrl(link, baseUrl);
  const candidateBases = getDistinctMirrors(baseUrl);
  try {
    let apiVideo = null;
    if (viewkey) {
      apiVideo = await fetchVideoById(viewkey, axios, candidateBases, signal);
    }
    let title = apiVideo ? decodeHtmlEntities(apiVideo.title || "").trim() : "";
    let image = "";
    if (apiVideo) {
      const metaCandidates = [apiVideo.default_thumb, apiVideo.thumb];
      if (apiVideo.thumbs && Array.isArray(apiVideo.thumbs)) {
        for (const t of apiVideo.thumbs) {
          if (t && t.src) metaCandidates.push(t.src);
        }
      }
      for (const c of metaCandidates) {
        if (c && typeof c === "string" && c.includes("/original/")) {
          const up = upgradePornhubImageUrl(c);
          if (up && up.includes("ei.phncdn.com")) {
            image = up;
            break;
          }
        }
      }
      if (!image) {
        for (const c of metaCandidates) {
          if (c && typeof c === "string") {
            const up = upgradePornhubImageUrl(c);
            if (up && (up.includes("ei.phncdn.com") || up.includes("pix-egi.phncdn.com") || up.includes("pix-fl.phncdn.com") && up.includes("hdnea="))) {
              image = up;
              break;
            }
          }
        }
      }
      if (!image) {
        image = upgradePornhubImageUrl(apiVideo.default_thumb || apiVideo.thumb || "");
      }
    }
    let tags = [];
    if (apiVideo && Array.isArray(apiVideo.tags)) {
      tags = apiVideo.tags.map((t) => decodeHtmlEntities(t.tag_name || t).trim()).filter(Boolean);
    }
    if (apiVideo && Array.isArray(apiVideo.categories)) {
      apiVideo.categories.forEach((c) => {
        const catName = decodeHtmlEntities(c.category || c).trim();
        if (catName && !tags.includes(catName)) tags.push(catName);
      });
    }
    const cast = [];
    if (apiVideo && Array.isArray(apiVideo.pornstars)) {
      apiVideo.pornstars.forEach((p) => {
        const name = decodeHtmlEntities(p.pornstar_name || p).trim();
        if (name && !cast.includes(name)) cast.push(name);
      });
    }
    let views = apiVideo ? parseInt(apiVideo.views, 10) || 1e3 : 1e3;
    let rawRating = apiVideo ? parseFloat(apiVideo.rating) || 0 : 0;
    let durationSec = apiVideo ? parseApiDuration(apiVideo.duration) : 600;
    if (!apiVideo && !(signal && signal.aborted)) {
      let pathPart = viewkey ? `/view_video.php?viewkey=${viewkey}` : safeWebUrl;
      if (!viewkey && HTTP_ORIGIN_RE.test(safeWebUrl)) {
        try {
          const u = new URL(safeWebUrl);
          pathPart = u.pathname + u.search;
        } catch (e) {
        }
      }
      let notFound = false;
      for (const curBase of candidateBases) {
        if (signal && signal.aborted) break;
        const targetUrl = `${curBase}${pathPart.startsWith("/") ? "" : "/"}${pathPart}`;
        try {
          const res = await axios.get(targetUrl, {
            headers: {
              ...commonHeaders || {},
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
              Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
              "Accept-Language": "en-US,en;q=0.9",
              Referer: `${curBase}/`,
              Cookie: "platform=pc; bs=0"
            },
            signal,
            timeout: 4500,
            maxRedirects: 3
          });
          const html = res && typeof res.data === "string" ? res.data : "";
          if (html.length > 500) {
            const $ = cheerio.load(html);
            const htmlTitle = decodeHtmlEntities($("h1").first().text()).trim() || decodeHtmlEntities($("title").first().text().replace(/- Pornhub\.com/i, "")).trim();
            if (htmlTitle && htmlTitle !== "Video" && htmlTitle !== "Page Not Found") {
              title = htmlTitle;
            }
            const ogImg = $('meta[property="og:image"]').attr("content") || $('meta[name="twitter:image"]').attr("content");
            if (ogImg) image = upgradePornhubImageUrl(ogImg);
            const pageViews = parseViews($(".views").first().text());
            if (pageViews > 0) views = pageViews;
            const durMeta = $('meta[property="video:duration"]').attr("content");
            if (durMeta) {
              const d = parseInt(durMeta, 10) || 0;
              if (d > 0) durationSec = d;
            }
            $('a[href*="/video/tag/"], a[href*="/categories/"]').each((_, el) => {
              const t = decodeHtmlEntities($(el).text()).trim();
              if (t && !tags.includes(t) && tags.length < 30) tags.push(t);
            });
            break;
          }
        } catch (e) {
          const st = e && e.response && e.response.status;
          if (st === 404 || st === 410) {
            notFound = true;
            break;
          }
        }
      }
      if (notFound && !title) {
        return {
          title: "Not Found",
          synopsis: "Video not found on PornHub.",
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
    }
    const finalTitle = title || (viewkey ? `PornHub Video ${viewkey}` : "PornHub Video");
    const finalImage = image || "https://ci.phncdn.com/www-static/images/pornhub_logo_straight.svg";
    const durationMin = Math.floor((durationSec || 600) / 60);
    const durationRemSec = (durationSec || 600) % 60;
    const durFormatted = `${durationMin}m ${durationRemSec}s`;
    let synopsis = `${finalTitle} \u2022 ${durFormatted}.`;
    if (cast.length > 0) synopsis += ` Starring ${cast.join(", ")}.`;
    if (tags.length > 0) synopsis += ` Tags: ${tags.slice(0, 8).join(", ")}.`;
    const ratingStr = rawRating > 0 ? (rawRating > 10 ? (rawRating / 10).toFixed(1) : rawRating.toFixed(1)) + "/10" : "7.2/10";
    const parsed = parsePartTitle(finalTitle);
    if (parsed && parsed.partNum != null && isExplicitSeriesTitle(finalTitle) && !(signal && signal.aborted)) {
      let seriesParts = [];
      try {
        seriesParts = await Promise.race([
          fetchSeriesParts({
            axios,
            cheerio,
            baseUrl,
            site: "pornhub",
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
        const firstImage = seriesParts[0] && seriesParts[0].image || finalImage;
        const cleanFirstImage = upgradePornhubImageUrl(firstImage);
        return {
          title: decodeHtmlEntities(parsed.base || finalTitle),
          synopsis: `${parsed.base} \u2014 ${seriesParts.length} parts. ${cast.length > 0 ? "Starring " + cast.join(", ") + "." : ""}`,
          image: cleanFirstImage,
          poster: cleanFirstImage,
          imdbId: "",
          type: "series",
          tags,
          cast,
          rating: ratingStr,
          views,
          duration: durationSec,
          webUrl: safeWebUrl,
          linkList: [
            {
              title: "Parts",
              directLinks: seriesParts.map((p) => ({
                title: decodeHtmlEntities(p.title || "Part"),
                link: normalizePageUrl(p.link || "", baseUrl),
                type: "movie"
              }))
            }
          ]
        };
      }
    }
    return {
      title: finalTitle,
      synopsis,
      image: finalImage,
      poster: finalImage,
      imdbId: "",
      type: "movie",
      tags,
      cast,
      rating: ratingStr,
      views,
      duration: durationSec,
      webUrl: safeWebUrl,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: finalTitle || "Watch",
              link: safeWebUrl,
              type: "movie"
            }
          ]
        }
      ]
    };
  } catch (err) {
    const fallbackTitle = viewkey ? `PornHub Video ${viewkey}` : "PornHub Video";
    return {
      title: fallbackTitle,
      synopsis: `Watch ${fallbackTitle} on PornHub.`,
      image: "https://ci.phncdn.com/www-static/images/pornhub_logo_straight.svg",
      poster: "https://ci.phncdn.com/www-static/images/pornhub_logo_straight.svg",
      imdbId: "",
      type: "movie",
      tags: [],
      cast: [],
      rating: "7.0/10",
      views: 1e3,
      duration: 600,
      webUrl: safeWebUrl,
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
