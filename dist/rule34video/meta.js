// @vega-provider rule34video
// @vega-version 2.4.13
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
function isExplicitSeriesTitle(title) {
  var clean = stripTrailingDuration(title);
  if (!clean) return false;
  return /[-–—:]?\s*\b(?:part|pt\.?|volume|vol\.?|episode|ep\.?|chapter|ch\.?|season|book|bk\.?)\s*\d+/i.test(clean);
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
  var cleanBase = String(baseUrl || "").replace(/\/+$/, "");
  if (!cleanBase || signal && signal.aborted) return [];
  var searchUrl;
  if (site === "xvideos") {
    searchUrl = cleanBase + "/?k=" + encodeURIComponent(baseTitle) + "&p=0";
  } else if (site === "pornhub") {
    searchUrl = cleanBase + "/webmasters/search?search=" + encodeURIComponent(baseTitle) + "&thumbsize=large_hd";
  } else if (site === "rule34video") {
    searchUrl = cleanBase + "/search/" + encodeURIComponent(baseTitle.trim().replace(/\s+/g, "-")) + "/";
  } else {
    return [];
  }
  var reqHeaders = buildDesktopHeaders(commonHeaders, {
    Referer: cleanBase + "/"
  });
  var posts = [];
  try {
    var res = null;
    var lastErr = null;
    for (var attempt = 0; attempt < 2; attempt++) {
      if (signal && signal.aborted) return [];
      try {
        res = await raceWithTimeout(
          axios.get(searchUrl, {
            headers: reqHeaders,
            timeout: 1e4,
            signal
          }),
          1e4,
          signal
        );
        lastErr = null;
        break;
      } catch (e) {
        if (isAbortError(e, signal)) return [];
        lastErr = e;
        if (attempt === 0) {
          await new Promise(function(resolve) {
            setTimeout(resolve, 600);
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
      if (vids.length >= 30 && !(signal && signal.aborted)) {
        try {
          var res2 = await raceWithTimeout(
            axios.get(searchUrl + "&page=2", {
              headers: reqHeaders,
              timeout: 8e3,
              signal
            }),
            8e3,
            signal
          );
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
      if (typeof res.data !== "string" || !res.data) return [];
      var $ = cheerio.load(res.data);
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
          var imgCandidates = [img.attr("data-src"), img.attr("data-srcset"), img.attr("src")];
          var rawImg = "";
          for (var ic = 0; ic < imgCandidates.length; ic++) {
            var cand = String(imgCandidates[ic] || "").split(",")[0].trim().split(/\s+/)[0];
            if (!cand || cand.indexOf("data:") === 0 || cand.indexOf("lightbox-blank.gif") !== -1) continue;
            rawImg = cand;
            break;
          }
          var image = rawImg ? normalizeSafeHttpUrl(rawImg.replace(/THUMBNUM/g, "1"), cleanBase) : "";
          var durText = $el.find(".duration, .video-duration").first().text().trim();
          var durSec3 = 0;
          var mm = durText.match(/(\d+)\s*min/i);
          var ss = durText.match(/(\d+)\s*sec/i);
          var hh = durText.match(/(\d+)\s*(?:h|hr|hrs|hour|hours)\b/i);
          if (hh) durSec3 += parseInt(hh[1], 10) * 3600;
          if (mm) durSec3 += parseInt(mm[1], 10) * 60;
          if (ss) durSec3 += parseInt(ss[1], 10);
          var absXvLink = normalizeSafeHttpUrl(rawHref, cleanBase);
          if (!absXvLink) return;
          posts.push({
            title: rawTitle,
            link: absXvLink,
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
          if (image && image.indexOf("data:") === 0) image = "";
          var absR34Link = normalizeSafeHttpUrl(rawHref, cleanBase);
          if (!absR34Link) return;
          if (!image) {
            image = r34PreviewFromLink(absR34Link, cleanBase) || "";
          } else {
            image = normalizeSafeHttpUrl(image, cleanBase);
          }
          var durText = $el.find(".time").first().text().trim();
          var durSec3 = 0;
          var dm = durText.match(/(\d+):(\d{1,2}):(\d{2})/) || durText.match(/(\d+):(\d{2})/);
          if (dm && dm.length === 4) {
            durSec3 = parseInt(dm[1], 10) * 3600 + parseInt(dm[2], 10) * 60 + parseInt(dm[3], 10);
          } else if (dm && dm.length === 3) {
            durSec3 = parseInt(dm[1], 10) * 60 + parseInt(dm[2], 10);
          }
          posts.push({
            title: rawTitle,
            link: absR34Link,
            image,
            _dur: durSec3
          });
        });
      }
    }
  } catch (e) {
    return [];
  }
  var seen = /* @__PURE__ */ Object.create(null);
  var kept = [];
  for (var i = 0; i < posts.length; i++) {
    var p = posts[i];
    var dedupeKey = String(p.link || "").replace(/\/+$/, "").toLowerCase();
    if (!dedupeKey || seen[dedupeKey]) continue;
    var parsed = parsePartTitle(p.title);
    if (parsed && parsed.baseKey === baseKey && parsed.partNum != null) {
      seen[dedupeKey] = true;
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
var R34_HOST_RE = /(?:^|\.)rule34video\./i;
var memoryCache = { data: null, expiresAt: 0 };
function isDdosChallengeHtml(html) {
  if (!html) return false;
  if (/item\s+thumb|data-video-card-id|flashvars|vp-tags/i.test(html)) return false;
  return /ddos-guard|access denied\.|checking your browser/i.test(html.slice(0, 1200));
}
function buildProxyUrl(targetUrl, baseUrl) {
  return RELAY_BASE + "/api/proxy?referer=" + encodeURIComponent(baseUrl + "/") + "&origin=" + encodeURIComponent(baseUrl) + "&url=" + encodeURIComponent(targetUrl);
}
function cleanSiteTitle(t) {
  return decodeHtmlEntities(t).replace(/\s*-\s*Rule34video(\.com)?\s*$/i, "").trim();
}
function normalizeUrl(raw, baseUrl) {
  const s = decodeHtmlEntities(raw).trim().replace(/\\\//g, "/");
  if (!s || s === "#") return "";
  return normalizeSafeHttpUrl(s, baseUrl);
}
function normalizeThumbUrl(raw, baseUrl) {
  const u = normalizeUrl(raw, baseUrl);
  if (!u) return "";
  if (/^http:\/\//i.test(u)) {
    return "https://" + u.slice(7);
  }
  return u;
}
async function getBase(kvStore) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string") {
        const cleanCustom = normalizeValidOrigin(custom);
        if (cleanCustom && cleanCustom.indexOf("vega-tv.vercel.app") === -1) {
          return cleanCustom;
        }
      }
    } catch (e) {
    }
  }
  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["rule34video"];
    const valid = cachedEntry && normalizeValidOrigin(String(cachedEntry.url || ""));
    if (valid && valid.indexOf("vega-tv.vercel.app") === -1) {
      return valid;
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get("rule34video_baseUrlCacheV1");
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        const valid = cached && cached.expiresAt > now ? normalizeValidOrigin(String(cached.url || "")) : "";
        if (valid && valid.indexOf("vega-tv.vercel.app") === -1) {
          return valid;
        }
      }
    } catch (e) {
    }
    try {
      const learned = await kvStore.get("rule34video_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: R34_HOST_RE });
      if (validLearned && validLearned.indexOf("vega-tv.vercel.app") === -1) {
        return validLearned;
      }
    } catch (e) {
    }
  }
  return DEFAULT_BASE_URL;
}
async function updateLearnedDomain(res, baseUrl, kvStore) {
  try {
    const body = res && typeof res.data === "string" ? res.data : "";
    if (!body || !/item\s+thumb|data-video-card-id|flashvars/i.test(body)) return;
    const finalUrl = extractFinalUrl(res, "");
    if (!finalUrl) return;
    const origin = normalizeValidOrigin(finalUrl, { allowedHostRe: R34_HOST_RE });
    if (origin && origin !== baseUrl && origin.indexOf("vega-tv.vercel.app") === -1 && kvStore && typeof kvStore.set === "function") {
      await Promise.resolve(kvStore.set("rule34video_learnedDomain", origin)).catch(() => {
      });
    }
  } catch (e) {
  }
}
function matchQualityRank(text) {
  if (!text) return 0;
  if (/(?:^|[^0-9a-z])(?:2160p?|4k)(?:[^0-9a-z]|$)/i.test(text) || /_2160\./i.test(text) || /_4k\b/i.test(text)) return 2160;
  if (/(?:^|[^0-9a-z])(?:1440p?|2k)(?:[^0-9a-z]|$)/i.test(text) || /_1440\./i.test(text)) return 1440;
  if (/(?:^|[^0-9a-z])1080p?(?:[^0-9a-z]|$)/i.test(text) || /_1080\./i.test(text)) return 1080;
  if (/(?:^|[^0-9a-z])720p?(?:[^0-9a-z]|$)/i.test(text) || /_720\./i.test(text)) return 720;
  if (/(?:^|[^0-9a-z])480p?(?:[^0-9a-z]|$)/i.test(text) || /_480\./i.test(text)) return 480;
  if (/(?:^|[^0-9a-z])360p?(?:[^0-9a-z]|$)/i.test(text) || /_360\./i.test(text)) return 360;
  return 0;
}
function sanitizeUrlForQuality(rawUrl) {
  const s = String(rawUrl || "").toLowerCase();
  let pathname = "";
  try {
    pathname = new URL(s).pathname;
  } catch (e) {
    pathname = s.split("?")[0].split("#")[0];
  }
  return pathname.replace(/\/\d{5,}(?=\/|$)/g, "/");
}
function detectQualityFromPlayer(html, $) {
  const candidates = [];
  for (const m of html.matchAll(/["']?\bvideo_(?:alt_)?url\d*_text\b["']?\s*:\s*['"]([^'"]+)['"]/g)) {
    candidates.push(String(m[1] || "").toLowerCase());
  }
  for (const m of html.matchAll(/["']?\bvideo_(?:alt_)?url\d*\b["']?\s*:\s*['"](https?:\/\/[^'"]+)['"]/g)) {
    candidates.push(sanitizeUrlForQuality(m[1]));
  }
  $("a.tag_item_download, a[href*='download=true']").each((_, el) => {
    const href = String($(el).attr("href") || "");
    const txt = String($(el).text() || "").toLowerCase();
    candidates.push(txt, sanitizeUrlForQuality(href));
  });
  let best = 0;
  for (const c of candidates) {
    const rank = matchQualityRank(c);
    if (rank > best) best = rank;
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
    const validItems = storedAlbum.items.filter((item) => item && item.link);
    if (validItems.length >= 2) {
      const firstImage = normalizeThumbUrl(storedAlbum.image || "", baseUrl) || `${baseUrl}/apple-touch-icon.png`;
      return {
        title: decodeHtmlEntities(storedAlbum.title || label),
        synopsis: `${label} album \u2014 ${validItems.length} videos.`,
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
            directLinks: validItems.map((item) => ({
              title: decodeHtmlEntities(item.title || "Video"),
              link: normalizeUrl(item.link, baseUrl) || item.link,
              type: "movie"
            }))
          }
        ]
      };
    }
  }
  if (signal && signal.aborted) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }
  try {
    const reqHeaders = buildDesktopHeaders(commonHeaders, {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Upgrade-Insecure-Requests": "1",
      Referer: baseUrl + "/"
    });
    let res = null;
    let html = "";
    let needProxy = false;
    let directErr = null;
    try {
      res = await raceWithTimeout(
        axios.get(url, {
          headers: reqHeaders,
          signal,
          timeout: 12e3,
          maxRedirects: 5
        }),
        1e4,
        signal
      );
      html = res && typeof res.data === "string" ? res.data : "";
      if (isDdosChallengeHtml(html)) needProxy = true;
    } catch (eDirect) {
      directErr = eDirect;
      const st = eDirect && eDirect.response && eDirect.response.status;
      if (st === 404 || st === 410 || isAbortError(eDirect, signal)) throw eDirect;
      if (st === 403 || st === 503) needProxy = true;
      else throw eDirect;
    }
    if (needProxy && !(signal && signal.aborted)) {
      try {
        const pRes = await raceWithTimeout(
          axios.get(buildProxyUrl(url, baseUrl), {
            signal,
            timeout: 12e3,
            maxRedirects: 3
          }),
          1e4,
          signal
        );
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
    await updateLearnedDomain(res, baseUrl, kvStore);
    if (!html || isDdosChallengeHtml(html)) {
      return { title: "Rule34Video", type: "movie", linkList: [] };
    }
    const $ = cheerio.load(html);
    if (url.includes("/tags/") || url.includes("/categories/")) {
      const directLinks = [];
      const seenIds = /* @__PURE__ */ new Set();
      let firstImage = "";
      $(".item.thumb, [data-video-card-id]").each((_, element) => {
        const $el = $(element);
        const linkEl = $el.find("a.th, a[href*='/video/']").first();
        const rawHref = linkEl.attr("href") || "";
        const rawTitle = decodeHtmlEntities(
          linkEl.attr("title") || $el.find("img.thumb").attr("alt") || linkEl.text() || ""
        ).replace(/\s+/g, " ").trim();
        if (!rawHref || !rawTitle) return;
        if (/^advertisement$/i.test(rawTitle) || /\/d\.php\?/i.test(rawHref) || !/\/video\/\d+/i.test(rawHref)) return;
        const idM = rawHref.match(/\/video\/(\d+)/i);
        const vid = idM ? idM[1] : rawHref;
        if (seenIds.has(vid)) return;
        seenIds.add(vid);
        const abs = normalizeUrl(rawHref, baseUrl);
        if (!abs) return;
        if (!firstImage) {
          const imgEl = $el.find("img.thumb, img").first();
          const imgCandidates = [
            imgEl.attr("data-rd-src"),
            imgEl.attr("data-original"),
            imgEl.attr("data-src"),
            imgEl.attr("src"),
            imgEl.attr("data-rd-jpg")
          ];
          for (const c of imgCandidates) {
            const normImg = normalizeThumbUrl(c || "", baseUrl);
            if (normImg) {
              firstImage = normImg;
              break;
            }
          }
        }
        directLinks.push({
          title: rawTitle,
          link: abs,
          type: "movie"
        });
      });
      const tagTitle = (decodeHtmlEntities($("h1").first().text()) || cleanSiteTitle($("title").text()) || "Tag Playlist").replace(/\s+/g, " ").trim();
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
    const title = (decodeHtmlEntities($("h1").first().text()) || decodeHtmlEntities($("meta[property='og:title']").attr("content")) || cleanSiteTitle($("title").text()) || "Video").replace(/\s+/g, " ").trim();
    const noPlayerEl = $(".no-player").first();
    const noPlayerMsg = (noPlayerEl.find(".message").first().text() || noPlayerEl.text() || "").replace(/\s+/g, " ").trim();
    if (noPlayerEl.length > 0 && !/["']?\bvideo_(?:alt_)?url\d*\b["']?\s*:/i.test(html)) {
      return {
        title: title !== "Video" ? title : "Unavailable",
        synopsis: noPlayerMsg || "This video is currently unavailable.",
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
    const thumbMatch = html.match(/"thumbnailUrl"\s*:\s*"([^"]+)"/i);
    let image = normalizeThumbUrl(thumbMatch && thumbMatch[1] || "", baseUrl);
    if (!image) {
      const idMatch = url.match(/\/video\/(\d+)/);
      if (idMatch) {
        const vid = parseInt(idMatch[1], 10);
        const bucket = Math.floor(vid / 1e3) * 1e3;
        image = `${baseUrl}/contents/videos_screenshots/${bucket}/${vid}/336x189/1.jpg`;
      }
    }
    const quality = detectQualityFromPlayer(html, $);
    const tags = [];
    const seenTagLower = /* @__PURE__ */ new Set();
    const addTag = (raw) => {
      const t = decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
      const k = t.toLowerCase();
      if (t && k !== "tags" && !seenTagLower.has(k)) {
        seenTagLower.add(k);
        tags.push(t);
      }
    };
    const fvCatsM = html.match(/["']?\bvideo_categories\b["']?\s*:\s*['"]([^'"]+)['"]/i);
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
    if (durMatch && (durMatch[1] || durMatch[2] || durMatch[3])) {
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
        seriesParts = await raceWithTimeout(
          fetchSeriesParts({
            axios,
            cheerio,
            baseUrl,
            site: "rule34video",
            baseTitle: parsed.base,
            commonHeaders,
            signal
          }),
          1500,
          signal
        );
      } catch (e) {
        seriesParts = [];
      }
      if (seriesParts.length >= 2) {
        const firstImage = normalizeThumbUrl(seriesParts[0] && seriesParts[0].image || "", baseUrl) || image;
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
    if (isAbortError(err, signal)) {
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
      synopsis: "Unable to load video from Rule34Video.",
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
};
