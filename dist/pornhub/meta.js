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

// providers/pornhub/meta.ts
var meta_exports = {};
__export(meta_exports, {
  getMeta: () => getMeta,
  upgradePornhubImageUrl: () => upgradePornhubImageUrl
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

// providers/pornhub/meta.ts
var DEFAULT_BASE_URL = "https://www.pornhub.org";
var BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";
var PORNHUB_HOST_RE = /(?:^|\.)pornhub\.(?:org|com|net)$/i;
var memoryCache = { data: null, expiresAt: 0 };
function decodeHtmlEntities2(input) {
  if (input == null) return "";
  let s = typeof input === "string" ? input : String(input);
  if (s.indexOf("&") === -1) return s;
  for (let pass = 0; pass < 2; pass++) {
    const next = decodeHtmlEntities(s);
    if (next === s) break;
    s = next;
  }
  return s;
}
async function getBase(kvStore) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      const validCustom = normalizeValidOrigin(custom);
      if (validCustom) {
        return validCustom;
      }
    } catch (e) {
    }
  }
  const now = Date.now();
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learned = await kvStore.get("pornhub_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: PORNHUB_HOST_RE });
      if (validLearned) {
        return validLearned;
      }
    } catch (e) {
    }
  }
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["pornhub"];
    const validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: PORNHUB_HOST_RE
    });
    if (validMem) {
      return validMem;
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validCached = normalizeValidOrigin(String(cached.url), {
            allowedHostRe: PORNHUB_HOST_RE
          });
          if (validCached) {
            return validCached;
          }
        }
      }
    } catch (e) {
    }
  }
  return DEFAULT_BASE_URL;
}
function getDistinctMirrors(baseUrl) {
  const list = [baseUrl, DEFAULT_BASE_URL, "https://rt.pornhub.com"];
  const out = [];
  for (const item of list) {
    const valid = normalizeValidOrigin(item, { allowedHostRe: PORNHUB_HOST_RE }) || normalizeValidOrigin(item);
    if (valid && out.indexOf(valid) === -1) out.push(valid);
  }
  return out.slice(0, 3);
}
function parseViews(text) {
  const t = String(text || "").replace(/views?/i, "").trim();
  const m = t.match(/([\d.,]+)\s*([KMB])?/i);
  if (!m) return 0;
  let numStr = m[1];
  const suffix = m[2] ? m[2].toUpperCase() : "";
  if (suffix) {
    if (numStr.indexOf(",") !== -1 && numStr.indexOf(".") === -1) {
      numStr = numStr.replace(",", ".");
    } else {
      numStr = numStr.replace(/,/g, "");
    }
  } else {
    if (/^\d{1,3}(?:\.\d{3})+$/.test(numStr)) {
      numStr = numStr.replace(/\./g, "");
    } else if (/^\d{1,3}(?:,\d{3})+$/.test(numStr)) {
      numStr = numStr.replace(/,/g, "");
    } else {
      numStr = numStr.replace(/[.,]/g, "");
    }
  }
  let n = parseFloat(numStr) || 0;
  if (suffix === "K") n *= 1e3;
  if (suffix === "M") n *= 1e6;
  if (suffix === "B") n *= 1e9;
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
function normalizePageUrl(rawLink, baseUrl) {
  return normalizeSafeHttpUrl(rawLink, baseUrl);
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
async function fetchVideoById(viewkey, axios, candidateBases, commonHeaders, signal) {
  const thumbSizes = ["large_hd", "large", "medium"];
  let fallbackVideo = null;
  for (const base of candidateBases) {
    for (const ts of thumbSizes) {
      if (signal && signal.aborted) return fallbackVideo;
      try {
        const apiUrl = `${base}/webmasters/video_by_id?id=${encodeURIComponent(viewkey)}&thumbsize=${ts}`;
        const res = await raceWithTimeout(
          axios.get(apiUrl, {
            headers: buildDesktopHeaders(commonHeaders, {
              Accept: "application/json",
              Referer: `${base}/`
            }),
            signal,
            timeout: 4500
          }),
          4500,
          signal
        );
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
        if (isAbortError(e, signal)) return fallbackVideo;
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
      apiVideo = await fetchVideoById(viewkey, axios, candidateBases, commonHeaders, signal);
    }
    let title = apiVideo ? decodeHtmlEntities2(apiVideo.title || "").trim() : "";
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
      tags = apiVideo.tags.map((t) => decodeHtmlEntities2(typeof t === "string" ? t : t?.tag_name || "").trim()).filter(Boolean);
    }
    if (apiVideo && Array.isArray(apiVideo.categories)) {
      apiVideo.categories.forEach((c) => {
        const catName = decodeHtmlEntities2(typeof c === "string" ? c : c?.category || "").trim();
        if (catName && !tags.includes(catName)) tags.push(catName);
      });
    }
    const cast = [];
    if (apiVideo && Array.isArray(apiVideo.pornstars)) {
      apiVideo.pornstars.forEach((p) => {
        const name = decodeHtmlEntities2(typeof p === "string" ? p : p?.pornstar_name || "").trim();
        if (name && !cast.includes(name)) cast.push(name);
      });
    }
    let views = apiVideo ? parseInt(apiVideo.views, 10) || 1e3 : 1e3;
    let rawRating = apiVideo ? parseFloat(apiVideo.rating) || 0 : 0;
    let durationSec = apiVideo ? parseApiDuration(apiVideo.duration) : 600;
    if (!apiVideo && !(signal && signal.aborted)) {
      let pathPart = viewkey ? `/view_video.php?viewkey=${viewkey}` : safeWebUrl;
      if (!viewkey && /^https?:\/\//i.test(safeWebUrl)) {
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
          const res = await raceWithTimeout(
            axios.get(targetUrl, {
              headers: buildDesktopHeaders(commonHeaders, {
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9",
                Referer: `${curBase}/`,
                Cookie: "platform=pc; bs=0"
              }),
              signal,
              timeout: 4500,
              maxRedirects: 3
            }),
            4500,
            signal
          );
          const html = res && typeof res.data === "string" ? res.data : "";
          if (html.length > 500) {
            const $ = cheerio.load(html);
            const htmlTitle = decodeHtmlEntities2($("h1").first().text()).trim() || decodeHtmlEntities2($("title").first().text().replace(/- Pornhub\.com/i, "")).trim();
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
              const t = decodeHtmlEntities2($(el).text()).trim();
              if (t && !tags.includes(t) && tags.length < 30) tags.push(t);
            });
            break;
          }
        } catch (e) {
          if (isAbortError(e, signal)) break;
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
    const finalImage = image || "";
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
      let seriesTimer = null;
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
          new Promise((resolve) => {
            seriesTimer = setTimeout(() => resolve([]), 1500);
          })
        ]);
      } catch (e) {
        seriesParts = [];
      } finally {
        if (seriesTimer) clearTimeout(seriesTimer);
      }
      if (seriesParts.length >= 2) {
        const cleanBaseTitle = decodeHtmlEntities2(parsed.base || finalTitle).trim();
        const firstImage = seriesParts[0] && seriesParts[0].image || finalImage;
        const cleanFirstImage = upgradePornhubImageUrl(firstImage);
        return {
          title: cleanBaseTitle,
          synopsis: `${cleanBaseTitle} \u2014 ${seriesParts.length} parts. ${cast.length > 0 ? "Starring " + cast.join(", ") + "." : ""}`,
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
                title: decodeHtmlEntities2(p.title || "Part").trim(),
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
      image: "",
      poster: "",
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
