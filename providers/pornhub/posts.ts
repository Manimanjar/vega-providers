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
import {
  buildDesktopHeaders,
  decodeHtmlEntities as baseDecodeHtmlEntities,
  extractFinalUrl,
  isAbortError,
  normalizeSafeHttpUrl,
  normalizeValidOrigin,
  raceWithTimeout,
} from "../http";

"use strict";

var URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://www.pornhub.org";
var PORNHUB_HOST_RE = /(?:^|\.)pornhub\.(?:org|com|net)$/i;
var memoryCache = { data: null as any, expiresAt: 0 };
var BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";

function decodeHtmlEntities(input: any): string {
  if (input == null) return "";
  var s = typeof input === "string" ? input : String(input);
  if (s.indexOf("&") === -1) return s;
  for (var pass = 0; pass < 2; pass++) {
    var next = baseDecodeHtmlEntities(s);
    if (next === s) break;
    s = next;
  }
  return s;
}

function formatDuration(totalSeconds: number): string {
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

  const qIdx = cleanUrl.indexOf("?");
  const queryPart = qIdx !== -1 ? cleanUrl.slice(qIdx).split("#")[0] : "";
  const hasTokenParam = /[?&](?:hdnea|token|sig|signature|expires)=/i.test(queryPart);

  const origMatch = cleanUrl.match(
    /(?:https?:\/\/[^\/]+)?(\/(?:c\d+\/)?videos\/\d+\/\d+\/\d+\/original\/[^\/?#]+\.(?:jpe?g|png|webp))/i
  );
  if (origMatch && origMatch[1]) {
    return "https://ei.phncdn.com" + origMatch[1] + (hasTokenParam ? queryPart : "");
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

  return normalizeSafeHttpUrl(cleanUrl) || cleanUrl;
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
  return normalizeSafeHttpUrl(s, baseUrl);
}

function dedupeByViewkey(posts: any[]): any[] {
  var seen: Record<string, boolean> = {};
  var out: any[] = [];
  var arr = Array.isArray(posts) ? posts : [];
  for (var i = 0; i < arr.length; i++) {
    var p = arr[i];
    if (!p || !p.link) continue;
    var vk = extractViewkey(p.link);
    var key = vk
      ? "vk:" + vk.toLowerCase()
      : String(p.link).split("#")[0].replace(/\/+$/, "").toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    out.push(p);
  }
  return out;
}

function parseApiDuration(text: any): number {
  var parts = String(text || "").split(":").map(function (p) {
    return parseInt(p, 10) || 0;
  });
  if (parts.length === 0) return 0;
  var s = 0;
  for (var i = 0; i < parts.length; i++) s = s * 60 + parts[i];
  return s;
}

async function getBase(kvStore: any, axios: any): Promise<{ baseUrl: string; hasOverride: boolean }> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var custom = await kvStore.get("baseUrlOverride");
      var validCustom = normalizeValidOrigin(custom);
      if (validCustom) {
        return { baseUrl: validCustom, hasOverride: true };
      }
    } catch (e) {}
  }

  var now = Date.now();
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var learned = await kvStore.get("pornhub_learnedDomain");
      var validLearned = normalizeValidOrigin(learned, { allowedHostRe: PORNHUB_HOST_RE });
      if (validLearned) {
        return { baseUrl: validLearned, hasOverride: false };
      }
    } catch (e) {}
  }

  if (memoryCache.data && now < memoryCache.expiresAt) {
    var cachedEntry = memoryCache.data["pornhub"];
    var validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: PORNHUB_HOST_RE,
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
            allowedHostRe: PORNHUB_HOST_RE,
          });
          if (validCached) {
            return { baseUrl: validCached, hasOverride: false };
          }
        }
      }
    } catch (e) {}
  }

  memoryCache.data = { pornhub: { url: DEFAULT_BASE_URL } };
  memoryCache.expiresAt = now + 300000;
  if (axios && typeof axios.get === "function") {
    raceWithTimeout(axios.get(URLS_ENDPOINT, { timeout: 2500 }), 2500)
      .then(function (res: any) {
        if (res && res.data && typeof res.data === "object") {
          memoryCache.data = res.data;
          memoryCache.expiresAt = Date.now() + 3600000;
          var entry = res.data["pornhub"];
          var cleanUrl = normalizeValidOrigin(entry && entry.url, {
            allowedHostRe: PORNHUB_HOST_RE,
          });
          if (cleanUrl && kvStore && typeof kvStore.set === "function") {
            Promise.resolve(
              kvStore.set(BASE_CACHE_KEY, JSON.stringify({ url: cleanUrl, expiresAt: Date.now() + 3600000 }))
            ).catch(function () {});
          }
        }
      })
      .catch(function () {});
  }

  return { baseUrl: DEFAULT_BASE_URL, hasOverride: false };
}

function getDistinctMirrors(baseUrl: string): string[] {
  var list = [baseUrl, DEFAULT_BASE_URL, "https://rt.pornhub.com"];
  var out: string[] = [];
  for (var i = 0; i < list.length; i++) {
    var valid =
      normalizeValidOrigin(list[i], { allowedHostRe: PORNHUB_HOST_RE }) ||
      normalizeValidOrigin(list[i]);
    if (valid && out.indexOf(valid) === -1) out.push(valid);
  }
  return out.slice(0, 3);
}

function isGoodThumb(url: string): boolean {
  return !!(
    url &&
    (url.includes("ei.phncdn.com") ||
      url.includes("pix-egi.phncdn.com") ||
      (url.includes("pix-fl.phncdn.com") && url.includes("hdnea=")))
  );
}

function pickBestThumb(v: any): string {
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

// Primary-first API search with fallback to distinct mirrors.
// Returns `null` on transient network/timeout/parse failure so pooled callers
// never retire terms or cache an empty result for 1 hour.
async function searchApi(query: string, page: number, opts: any): Promise<any[] | null> {
  var axios = opts.axios;
  var commonHeaders = opts.commonHeaders;
  var signal = opts.signal;
  var baseUrl = (opts && opts.baseUrl) || DEFAULT_BASE_URL;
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
    queryPart =
      "tags[]=" +
      encodeURIComponent(filterTag) +
      "&search=" +
      encodeURIComponent(query) +
      "&page=" +
      Math.max(1, page || 1) +
      "&thumbsize=large_hd";
  } else if (filterTag) {
    queryPart =
      "tags[]=" +
      encodeURIComponent(filterTag) +
      "&page=" +
      Math.max(1, page || 1) +
      "&thumbsize=large_hd";
  } else if (query) {
    queryPart =
      "search=" +
      encodeURIComponent(query) +
      "&page=" +
      Math.max(1, page || 1) +
      "&thumbsize=large_hd";
  } else {
    queryPart =
      "ordering=mostviewed&period=weekly&page=" +
      Math.max(1, page || 1) +
      "&thumbsize=large_hd";
  }

  var winner: any[] | null = null;
  var gotLegitEmpty = false;
  var activeOrigin = baseUrl;

  for (var mi = 0; mi < mirrors.length && winner === null && !gotLegitEmpty; mi++) {
    if (signal && signal.aborted) return null;
    var curBase = mirrors[mi];
    var apiUrl = curBase + "/webmasters/search?" + queryPart;
    for (var attempt = 0; attempt < 2; attempt++) {
      if (signal && signal.aborted) return null;
      try {
        var res: any = await raceWithTimeout(
          axios.get(apiUrl, {
            timeout: 5000,
            headers: buildDesktopHeaders(commonHeaders, {
              Accept: "application/json",
              Referer: curBase + "/",
            }),
            signal: signal,
            maxRedirects: 5,
          }),
          5000,
          signal
        );
        var finalUrl = extractFinalUrl(res, apiUrl);
        if (finalUrl) {
          var origin = normalizeValidOrigin(finalUrl, { allowedHostRe: PORNHUB_HOST_RE });
          if (origin) {
            activeOrigin = origin;
            if (!hasOverride && origin !== baseUrl && kvStore && typeof kvStore.set === "function") {
              await Promise.resolve(kvStore.set("pornhub_learnedDomain", origin)).catch(function () {});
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
        // Code 2001 = legitimate "No videos found" from PornHub Webmasters API.
        // Do not retry or switch mirror on genuine empty.
        if (String(data.code) === "2001") {
          gotLegitEmpty = true;
          winner = [];
          break;
        }
        if (data.code) {
          if (attempt === 0) {
            await new Promise(function (r) { setTimeout(r, 300); });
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
      } catch (err: any) {
        if (isAbortError(err, signal)) return null;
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

  // Network/timeout/parse failure: DO NOT call onEmpty(), return null.
  if (winner === null) {
    return null;
  }
  if (winner.length === 0) {
    if (gotLegitEmpty && opts && typeof opts.onEmpty === "function") {
      opts.onEmpty();
    }
    return [];
  }

  var posts: any[] = [];
  var seen: Record<string, boolean> = {};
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
    if (minDuration > 0 && durationSec > 0 && durationSec < minDuration) continue;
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

  // Resolve blocked pix-cdn77 thumbnails in small batches (<= 4-thread pool).
  var cdn77NeedsFix: { post: any; viewkey: string }[] = [];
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
              var fixRes: any = await raceWithTimeout(
                axios.get(fixUrl, {
                  headers: buildDesktopHeaders(commonHeaders, {
                    Accept: "application/json",
                    Referer: fixBase + "/",
                  }),
                  signal: signal,
                  timeout: 5000,
                }),
                5000,
                signal
              );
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
            } catch (e: any) {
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

function getCategory(filter: string) {
  return config.categories.find(function (category) {
    return category.filter === filter;
  });
}

var PH_3D_TAG_RE = /^(3d|3d[\s-]?animation|3d[\s-]?hentai|3d[\s-]?porn|3d[\s-]?cgi|3d[\s-]?sex|3d[\s-]?cartoon|3d[\s-]?model|3d[\s-]?art|3dx|sfm|source[\s-]?filmmaker|s2fm|blender|mmd|mikumikudance|cgi|koikatsu|honey[\s-]?select|virt[\s-]?a[\s-]?mate|vam|daz|daz3d|daz[\s-]?3d|unreal[\s-]?engine)$/i;
var PH_3D_TITLE_RE = /\b(3d|sfm|source filmmaker|s2fm|blender|mmd|cgi|koikatsu|honey select|virt-?a-?mate|vam|daz3d|daz 3d|3dx|being a dik|treasure of nadia|lust epidemic|milfy city|freshwomen|wild life|subverse)\b/i;

function isReal3DVideo(v: any, decodedTitle: string): boolean {
  var title = decodedTitle || String((v && v.title) || "");
  if (PH_3D_TITLE_RE.test(title)) return true;
  var tags = v && Array.isArray(v.tags) ? v.tags : [];
  for (var i = 0; i < tags.length; i++) {
    var tName = String((tags[i] && tags[i].tag_name) || tags[i] || "").trim();
    if (PH_3D_TAG_RE.test(tName)) return true;
  }
  return false;
}

function matchesVideoCategory(v: any, decodedTitle: string, re: RegExp): boolean {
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

var PH_3D_CAT_SPECS: Record<string, { re: RegExp; terms: string[] }> = {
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

function run3DSpecTerm(
  term: string,
  sp: number,
  apiOpts: any,
  catRe: RegExp | null,
  onEmpty?: () => void
) {
  var opts = Object.assign({}, apiOpts, {
    filter3D: true,
    minDuration: 120,
    filterCatRe: catRe || null,
    onEmpty: onEmpty || null,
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

async function get3DPostsForFilter(filter: string, page: number, apiOpts: any) {
  var kvStore = apiOpts && apiOpts.kvStore;
  var signal = apiOpts && apiOpts.signal;

  if (filter === "homepage" || !filter) {
    return getPooledSearchPage({
      kvStore: kvStore,
      query: "pornhub_3d_home_v2",
      page: page,
      minDuration: 120,
      terms: PH_3D_HOME_TAGS.map(function (t) { return "tag:" + t; }),
      shouldStop: function () {
        return !!(signal && signal.aborted);
      },
      fetchTermPage: function (term: string, sp: number) {
        return run3DSpecTerm(term, sp, apiOpts, null);
      },
    });
  }

  var spec = PH_3D_CAT_SPECS[filter];
  var catTerms = spec
    ? spec.terms
    : ["tag:3d:" + filter.replace(/^rel_/, ""), "search:" + filter.replace(/^rel_/, "") + " 3d"];
  var catRe = spec ? spec.re : null;

  var deadCatTerms: Record<string, boolean> = {};
  return getPooledSearchPage({
    kvStore: kvStore,
    query: "pornhub_3d_cat_v3_" + filter,
    page: page,
    minDuration: 120,
    terms: catTerms,
    shouldStop: function () {
      return !!(signal && signal.aborted);
    },
    shouldRetireTerm: function (term: string) {
      return !!deadCatTerms[term];
    },
    fetchTermPage: function (term: string, sp: number) {
      return run3DSpecTerm(term, sp, apiOpts, catRe, function () {
        deadCatTerms[term] = true;
      });
    },
  });
}

const getPostsImpl = async function (params: any): Promise<{ posts: any[]; threeDOn: boolean }> {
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
    axios: axios,
    commonHeaders: commonHeaders,
    signal: signal,
    baseUrl: baseUrl,
    kvStore: kvStore,
    hasOverride: hasOverride,
    minDuration: 0,
  };

  if (await is3DOn(kvStore)) {
    return {
      posts: (await get3DPostsForFilter(filter, page, apiOpts)) || [],
      threeDOn: true,
    };
  }

  if (category && category.mode === "keep_existing") {
    var famPosts = (await searchApi("family", page, apiOpts)) || [];
    return {
      posts: await dedupeAcrossPages(kvStore, "pornhub:family", dedupeByViewkey(famPosts), page),
      threeDOn: false,
    };
  }

  if (category && category.mode === "random_feed") {
    var homePosts = (await searchApi("", page, apiOpts)) || [];
    return {
      posts: await dedupeAcrossPages(kvStore, "pornhub:homepage", dedupeByViewkey(homePosts), page),
      threeDOn: false,
    };
  }

  if (category && category.mode === "multi_query") {
    var queries = Array.isArray(category.xvideosQueries) ? category.xvideosQueries : [];
    if (queries.length === 0) {
      return { posts: [], threeDOn: false };
    }

    var fetchTermPage = async function (tp: number) {
      var pageIndex = Math.max(0, tp - 1);
      var distinctQueries: string[] = [];
      var seenTerms: Record<string, boolean> = {};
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

      var merged: any[] = [];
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
        kvStore: kvStore,
        filter: "pornhub_v2_" + filter,
        page: page,
        minDuration: 0,
        fetchTermPage: fetchTermPage,
      }),
      threeDOn: false,
    };
  }

  return { posts: [], threeDOn: false };
};

export const getPosts = async function (params: any): Promise<Post[]> {
  if (!params) return [];
  var res = await getPostsImpl(params);
  var list = dedupeByViewkey(res.posts || []);
  return groupSeriesPosts(res.threeDOn ? keepLongEnough(list) : list);
};

function buildQueryFilterRe(normQuery: string): RegExp | null {
  var hasNonAscii = /[^\u0000-\u007f]/.test(normQuery);
  var qWords: string[];
  if (hasNonAscii) {
    // Skip ASCII stripping for non-Latin scripts.
    qWords = normQuery
      .replace(/[\s,.;:!?'"()\[\]{}\/\\|@#$%^&*+=<>~`_-]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(function (w) { return w.length >= 2; });
  } else {
    qWords = normQuery
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(function (w) { return w.length >= 2; });
  }
  if (qWords.length === 0) return null;
  var lookaheads = qWords
    .map(function (w) {
      var esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return hasNonAscii ? "(?=.*" + esc + ")" : "(?=.*\\b" + esc + "\\b)";
    })
    .join("");
  return new RegExp(lookaheads, "i");
}

const getSearchPostsImpl = async function (params: any): Promise<{ posts: any[]; threeDOn: boolean }> {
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
    axios: axios,
    commonHeaders: commonHeaders,
    signal: signal,
    baseUrl: baseUrl,
    kvStore: kvStore,
    hasOverride: hasOverride,
    minDuration: 0,
  };

  if (threeDOn) {
    var queryFilterRe = buildQueryFilterRe(normQuery);
    var sTerms = [
      "search:" + normQuery,
      "tag:3d:" + normQuery,
      "search:" + normQuery + " 3d",
      "search:" + normQuery + " sfm",
      "search:" + normQuery + " blender",
    ];
    var deadSearchTerms: Record<string, boolean> = {};
    var plainSearchEmpty = false;
    return {
      posts: await getPooledSearchPage({
        kvStore: kvStore,
        query: "pornhub_3d_v3:" + normQuery,
        page: page,
        minDuration: 120,
        terms: sTerms,
        shouldStop: function () {
          return plainSearchEmpty || !!(signal && signal.aborted);
        },
        shouldRetireTerm: function (term: string) {
          return !!deadSearchTerms[term];
        },
        fetchTermPage: function (term: string, sp: number) {
          return run3DSpecTerm(term, sp, apiOpts, queryFilterRe, function () {
            deadSearchTerms[term] = true;
            if (term === "search:" + normQuery && sp === 1) {
              plainSearchEmpty = true;
            }
          });
        },
      }),
      threeDOn: true,
    };
  }

  var fetchSitePage = function (sp: number) {
    return searchApi(normQuery, sp, apiOpts);
  };

  return {
    posts: await getPooledSearchPage({
      kvStore: kvStore,
      query: "pornhub_v2:" + normQuery,
      page: page,
      minDuration: 0,
      shouldStop: function () {
        return !!(signal && signal.aborted);
      },
      fetchSitePage: fetchSitePage,
    }),
    threeDOn: false,
  };
};

export const getSearchPosts = async function (params: any): Promise<Post[]> {
  if (!params) return [];
  var res = await getSearchPostsImpl(params);
  var list = dedupeByViewkey(res.posts || []);
  return groupSeriesPosts(res.threeDOn ? keepLongEnough(list) : list);
};
