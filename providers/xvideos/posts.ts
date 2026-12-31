import { Post, ProviderContext } from "../types";
import config from "../categories.config.json";
import {
  is3DOn,
  dedupeAcrossPages,
  keepLongEnough,
  getPooledCategoryPage,
  getPooledSearchPage,
  THREE_D_KEYWORD_STRINGS,
} from "../threeD";
import { groupSeriesPosts } from "../series";
import {
  buildDesktopHeaders,
  decodeHtmlEntities,
  extractFinalUrl,
  isAbortError,
  normalizeSafeHttpUrl,
  normalizeValidOrigin,
  raceWithTimeout,
} from "../http";

"use strict";

var URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://www.xvideos.com";
var XVIDEOS_HOST_RE = /(?:^|\.)xvideos\d*\.com$/i;
var memoryCache = { data: null as any, expiresAt: 0 };
var BASE_CACHE_KEY = "xvideos_baseUrlCacheV1";

function formatDuration(totalSeconds: number): string {
  var s = Math.max(0, Math.floor(totalSeconds || 0));
  if (!s) return "";
  var h = Math.floor(s / 3600);
  var m = Math.floor((s % 3600) / 60);
  var sec = s % 60;
  var mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return (h > 0 ? h + ":" + mm : mm) + ":" + String(sec).padStart(2, "0");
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
      var learned = await kvStore.get("xvideos_learnedDomain");
      var validLearned = normalizeValidOrigin(learned, { allowedHostRe: XVIDEOS_HOST_RE });
      if (validLearned) {
        return { baseUrl: validLearned, hasOverride: false };
      }
    } catch (e) {}
  }

  if (memoryCache.data && now < memoryCache.expiresAt) {
    var cachedEntry = memoryCache.data["xvideos"];
    var validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: XVIDEOS_HOST_RE,
    });
    if (validMem) {
      return { baseUrl: validMem, hasOverride: false };
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      var cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        var cached =
          typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          var validCached = normalizeValidOrigin(String(cached.url), {
            allowedHostRe: XVIDEOS_HOST_RE,
          });
          if (validCached) {
            return { baseUrl: validCached, hasOverride: false };
          }
        }
      }
    } catch (e) {}
  }

  // Never block cold start on urls.json; refresh opportunistically in background.
  memoryCache.data = { xvideos: { url: DEFAULT_BASE_URL } };
  memoryCache.expiresAt = now + 300000;
  if (axios && typeof axios.get === "function") {
    raceWithTimeout(axios.get(URLS_ENDPOINT, { timeout: 2500 }), 2500)
      .then(function (res: any) {
        if (res && res.data && typeof res.data === "object") {
          memoryCache.data = res.data;
          memoryCache.expiresAt = Date.now() + 3600000;
          var entry = res.data["xvideos"];
          var cleanEntry = normalizeValidOrigin(entry && entry.url, {
            allowedHostRe: XVIDEOS_HOST_RE,
          });
          if (cleanEntry && kvStore && typeof kvStore.set === "function") {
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

  return { baseUrl: DEFAULT_BASE_URL, hasOverride: false };
}

async function updateLearnedDomain(
  res: any,
  baseUrl: string,
  kvStore: any,
  hasOverride: boolean
): Promise<void> {
  if (hasOverride || !kvStore || typeof kvStore.set !== "function") return;
  try {
    var finalUrl = extractFinalUrl(res, "");
    if (finalUrl) {
      var origin = normalizeValidOrigin(finalUrl, { allowedHostRe: XVIDEOS_HOST_RE });
      if (origin && origin !== baseUrl) {
        await Promise.resolve(kvStore.set("xvideos_learnedDomain", origin)).catch(function () {});
      }
    }
  } catch (e) {}
}

function interleavePosts(groups: any[][]): any[] {
  var result: any[] = [];
  var maxLength = groups.reduce(function (max, group) {
    return Math.max(max, Array.isArray(group) ? group.length : 0);
  }, 0);

  for (var i = 0; i < maxLength; i++) {
    for (var g = 0; g < groups.length; g++) {
      if (groups[g] && groups[g][i]) {
        result.push(groups[g][i]);
      }
    }
  }

  var seen = new Set<string>();
  return result.filter(function (post) {
    if (!post || !post.link) return false;
    if (seen.has(post.link)) return false;
    seen.add(post.link);
    return true;
  });
}

function isPlaceholderImage(url: string): boolean {
  if (!url) return true;
  var lower = url.toLowerCase();
  return (
    lower.startsWith("data:") ||
    lower.startsWith("javascript:") ||
    lower.indexOf("lightbox-blank.gif") !== -1 ||
    lower.indexOf("/blank.gif") !== -1
  );
}

function isAvifImage(url: string): boolean {
  return /\.avif(?:\?|$)/i.test(url);
}

function pickCardImage(img: any, activeBase: string): string {
  var candidates: string[] = [];
  var pushCandidate = function (raw: any) {
    if (!raw || typeof raw !== "string") return;
    var cleaned = decodeHtmlEntities(raw).trim().replace(/THUMBNUM/g, "1");
    if (!cleaned || isPlaceholderImage(cleaned)) return;
    if (cleaned.startsWith("//")) cleaned = "https:" + cleaned;
    var safe = normalizeSafeHttpUrl(cleaned, activeBase);
    if (safe && candidates.indexOf(safe) === -1) {
      candidates.push(safe);
    }
  };

  var dataSrc = img.attr("data-src");
  var dataSrcset = img.attr("data-srcset") || "";
  var srcset = img.attr("srcset") || "";
  var src = img.attr("src");

  pushCandidate(dataSrc);
  var srcsetAll = [dataSrcset, srcset];
  for (var s = 0; s < srcsetAll.length; s++) {
    var list = srcsetAll[s].split(",");
    for (var i = 0; i < list.length; i++) {
      var token = list[i].trim().split(/\s+/)[0];
      pushCandidate(token);
    }
  }
  pushCandidate(src);

  for (var c = 0; c < candidates.length; c++) {
    if (!isAvifImage(candidates[c])) return candidates[c];
  }
  return candidates[0] || "";
}

function isValidGridHtml(html: string): boolean {
  if (!html) return false;
  if (html.indexOf("thumb-block") !== -1) return true;
  if (
    /captcha|cloudflare|just a moment|access denied|attention required|verify you are human/i.test(
      html
    )
  ) {
    return false;
  }
  return /we\s+found\s+0\s+results|no\s+results\s+found|no\s+videos?\s+found|0\s+results|class=["'][^"']*no-results/i.test(
    html
  );
}

async function parseVideoGrid(options: any): Promise<any[] | null> {
  var url = options.url;
  var baseUrl = options.baseUrl;
  var axios = options.axios;
  var cheerio = options.cheerio;
  var commonHeaders = options.commonHeaders;
  var signal = options.signal;
  var kvStore = options.kvStore;
  var hasOverride = !!options.hasOverride;
  var minDuration = typeof options.minDuration === "number" ? options.minDuration : 0;

  if (signal && signal.aborted) return null;

  var candidateBases = [baseUrl, DEFAULT_BASE_URL, "https://www.xvideos3.com", "https://www.xvideos2.com"];
  var seenBases: Record<string, boolean> = {};
  var uniqueBases: string[] = [];
  for (var b = 0; b < candidateBases.length; b++) {
    var cb = String(candidateBases[b] || "").replace(/\/+$/, "");
    if (cb && !seenBases[cb]) {
      seenBases[cb] = true;
      uniqueBases.push(cb);
    }
  }

  try {
    var res: any = null;
    var validHtml = "";
    var lastErr: any = null;
    var activeBase = baseUrl;
    for (var bi = 0; bi < uniqueBases.length; bi++) {
      if (signal && signal.aborted) return null;
      var currentBase = uniqueBases[bi];
      var targetUrl = url;
      try {
        var parsedTarget = new URL(url);
        targetUrl = currentBase + parsedTarget.pathname + parsedTarget.search;
      } catch (e) {}

      for (var attempt = 0; attempt < 2; attempt++) {
        if (signal && signal.aborted) return null;
        try {
          var reqHeaders = buildDesktopHeaders(commonHeaders, {
            Referer: currentBase + "/",
            Origin: currentBase,
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          });
          var candidateRes: any = await raceWithTimeout(
            axios.get(targetUrl, {
              timeout: 6000,
              headers: reqHeaders,
              signal: signal,
              maxRedirects: 5,
            }),
            6000,
            signal
          );
          var candidateHtml =
            candidateRes && typeof candidateRes.data === "string"
              ? candidateRes.data
              : "";
          if (candidateRes && candidateRes.status === 200 && isValidGridHtml(candidateHtml)) {
            res = candidateRes;
            validHtml = candidateHtml;
            activeBase = currentBase;
            break;
          }
          // Non-grid or block/captcha HTML — try next mirror instead of breaking.
          break;
        } catch (e: any) {
          lastErr = e;
          if (isAbortError(e, signal)) return null;
          var status = e && e.response && e.response.status;
          var code = e && e.code;
          if ((status === 429 || code === "ECONNRESET" || code === "ETIMEDOUT") && attempt === 0) {
            await new Promise(function (resolve) {
              setTimeout(resolve, status === 429 ? 900 : 250);
            });
            continue;
          }
          break;
        }
      }
      if (res && validHtml) break;
    }
    if (!res || !validHtml) {
      if (lastErr) {
        console.error("XVideos posts error:", lastErr && lastErr.message ? lastErr.message : lastErr);
      }
      return null;
    }

    await updateLearnedDomain(res, activeBase, kvStore, hasOverride);

    var $ = cheerio.load(validHtml);
    var posts: any[] = [];
    var seenVideoIds = new Set<string>();

    $(".thumb-block").each(function (_: any, element: any) {
      var $el = $(element);
      var titleLink = $el.find("p.title a, .thumb-under p.title a, .title a").first();
      var rawTitle = titleLink.attr("title") || "";
      if (!rawTitle) {
        var cloned = titleLink.clone();
        cloned.find("span").remove();
        rawTitle = cloned.text().trim();
      }
      rawTitle = decodeHtmlEntities(rawTitle).trim();

      var rawHref =
        titleLink.attr("href") ||
        $el.find(".thumb-inside a").first().attr("href") ||
        $el.find("a").first().attr("href") ||
        "";

      if (!rawHref) return;

      if (!rawTitle || /^(?:1080p?|720p?|480p?|4k|hd|cc|sd)(?:\s*(?:cc|hd))*$/i.test(rawTitle.trim())) {
        var parts = rawHref.split("/").filter(Boolean);
        var slug = parts[parts.length - 1] || "";
        try {
          rawTitle = decodeURIComponent(slug.replace(/[_-]+/g, " "));
        } catch (e) {
          rawTitle = slug.replace(/[_-]+/g, " ");
        }
      }

      var idMatch = rawHref.match(/\/video(?:\.([a-zA-Z0-9_-]+)|\/([0-9]+))/i);
      var videoId = idMatch ? (idMatch[1] || idMatch[2]) : rawHref;

      if (seenVideoIds.has(videoId)) return;
      seenVideoIds.add(videoId);

      var img = $el.find("img").first();
      var image = pickCardImage(img, activeBase);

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
      if (minDuration > 0 && durationSec > 0 && durationSec < minDuration) return;
      var hdTag = $el.find(".video-hd-mark").first().text().trim();
      var durationText = formatDuration(durationSec) || duration || undefined;
      var cornerTag = durationText
        ? hdTag
          ? durationText + " • " + hdTag
          : durationText
        : hdTag || undefined;

      var absoluteLink = normalizeSafeHttpUrl(rawHref, activeBase);
      if (!absoluteLink) return;

      posts.push({
        title: rawTitle,
        link: absoluteLink,
        image: image,
        tag: durationText,
        _dur: durationSec,
        cornerTag: cornerTag,
      });
    });

    return posts;
  } catch (err: any) {
    if (!isAbortError(err, signal)) {
      console.error("XVideos posts error:", err && err.message ? err.message : err);
    }
    return null;
  }
}

function getCategory(filter: string) {
  return config.categories.find(function (category) {
    return category.filter === filter;
  });
}

async function get3DPostsForFilter(ctx: any, filter: string, page: number) {
  var baseUrl = ctx.baseUrl;
  var axios = ctx.axios;
  var cheerio = ctx.cheerio;
  var commonHeaders = ctx.commonHeaders;
  var signal = ctx.signal;
  var kvStore = ctx.kvStore;
  var hasOverride = ctx.hasOverride;

  if (filter === "homepage" || !filter) {
    return getPooledSearchPage({
      kvStore: kvStore,
      query: "xvideos_3d_home",
      page: page,
      minDuration: 120,
      terms: THREE_D_KEYWORD_STRINGS,
      shouldStop: function () {
        return !!(signal && signal.aborted);
      },
      fetchTermPage: function (term: string, sp: number) {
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
          hasOverride: hasOverride,
          minDuration: 120,
        });
      },
    });
  }

  var category = getCategory(filter);
  var queries = category && category.xvideosQueries ? category.xvideosQueries : [];
  if (queries.length === 0) {
    queries = [String(filter).replace(/^rel_/, "")];
  }

  var catTerms: string[] = [];
  for (var qi = 0; qi < queries.length; qi++) {
    var rawQ = String(queries[qi]).replace(/\+/g, " ").trim();
    if (rawQ) {
      catTerms.push(rawQ + " 3d");
      catTerms.push(rawQ + " animation");
    }
  }

  return getPooledSearchPage({
    kvStore: kvStore,
    query: "xvideos_3d_cat_" + filter,
    page: page,
    minDuration: 120,
    terms: catTerms,
    shouldStop: function () {
      return !!(signal && signal.aborted);
    },
    fetchTermPage: function (term: string, sp: number) {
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
        hasOverride: hasOverride,
        minDuration: 120,
      });
    },
  });
}

const getPostsImpl = async function (params: any): Promise<{ posts: any[]; threeDOn: boolean }> {
  if (!params || !params.providerContext || !params.providerContext.axios) {
    return { posts: [], threeDOn: false };
  }
  var filter = params.filter;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;

  if (signal && signal.aborted) return { posts: [], threeDOn: false };

  var axios = providerContext.axios;
  var cheerio = providerContext.cheerio;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  var baseInfo = await getBase(kvStore, axios);
  var baseUrl = baseInfo.baseUrl;
  var hasOverride = baseInfo.hasOverride;
  var category = getCategory(filter);

  var threeDOn = await is3DOn(kvStore);
  if (threeDOn) {
    var threeDContext = {
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
      hasOverride: hasOverride,
    };
    return {
      posts: (await get3DPostsForFilter(threeDContext, filter, page)) || [],
      threeDOn: true,
    };
  }

  if (category && category.mode === "keep_existing") {
    var pNum = page > 1 ? page - 1 : 0;
    var fUrl =
      pNum > 0
        ? baseUrl + "/?k=family&sort=length&p=" + pNum
        : baseUrl + "/?k=family&sort=length";
    var famPosts = (await parseVideoGrid({
      url: fUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
      hasOverride: hasOverride,
      minDuration: 0,
    })) || [];
    return {
      posts: await dedupeAcrossPages(kvStore, "xvideos:family", famPosts, page),
      threeDOn: false,
    };
  }

  if (category && category.mode === "random_feed") {
    var targetUrl = page <= 1 ? baseUrl + "/" : baseUrl + "/new/" + (page - 1) + "/";
    var homePosts = (await parseVideoGrid({
      url: targetUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
      hasOverride: hasOverride,
      minDuration: 0,
    })) || [];
    return {
      posts: await dedupeAcrossPages(kvStore, "xvideos:homepage", homePosts, page),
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
      var termResults: any[][] = [];
      for (var b = 0; b < queries.length; b += 2) {
        if (signal && signal.aborted) break;
        var batch = queries.slice(b, b + 2);
        var batchRes = await Promise.all(
          batch.map(function (query) {
            var qUrl =
              baseUrl +
              "/?k=" +
              encodeURIComponent(String(query).replace(/\+/g, " ")) +
              "&p=" +
              pageIndex;
            return parseVideoGrid({
              url: qUrl,
              baseUrl: baseUrl,
              axios: axios,
              cheerio: cheerio,
              commonHeaders: commonHeaders,
              signal: signal,
              kvStore: kvStore,
              hasOverride: hasOverride,
              minDuration: 0,
            });
          })
        );
        for (var bi = 0; bi < batchRes.length; bi++) {
          if (batchRes[bi]) termResults.push(batchRes[bi] as any[]);
        }
        if (b + 2 < queries.length && !(signal && signal.aborted)) {
          await new Promise(function (r) {
            setTimeout(r, 120);
          });
        }
      }
      return interleavePosts(termResults);
    };
    return {
      posts: await getPooledCategoryPage({
        kvStore: kvStore,
        filter: filter,
        page: page,
        minDuration: 0,
        fetchTermPage: fetchTermPage,
      }),
      threeDOn: false,
    };
  }

  if (filter === "/family/" || filter === "/family") {
    var fpNum = page > 1 ? page - 1 : 0;
    var ffUrl =
      fpNum > 0
        ? baseUrl + "/?k=family&sort=length&p=" + fpNum
        : baseUrl + "/?k=family&sort=length";
    var familyDirect = (await parseVideoGrid({
      url: ffUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
      hasOverride: hasOverride,
      minDuration: 0,
    })) || [];
    return { posts: familyDirect, threeDOn: false };
  }

  var fallbackUrl: string;
  if (!filter || filter === "homepage" || filter === "/?home=1" || filter === "/") {
    fallbackUrl = page <= 1 ? baseUrl + "/" : baseUrl + "/new/" + (page - 1) + "/";
  } else if (filter.startsWith("/c/")) {
    var cleanFilter = filter.replace(/\/+$/, "");
    fallbackUrl =
      page <= 1
        ? baseUrl + cleanFilter + "/"
        : baseUrl + cleanFilter + "/" + (page - 1) + "/";
  } else if (filter.includes("?")) {
    var qPageIndex = Math.max(0, page - 1);
    var normQFilter = filter.startsWith("/") ? filter : "/" + filter;
    fallbackUrl = baseUrl + normQFilter + "&p=" + qPageIndex;
  } else {
    var fPageIndex = Math.max(0, page - 1);
    var normFilter = filter.startsWith("/") ? filter : "/" + filter;
    if (!normFilter.endsWith("/")) normFilter += "/";
    fallbackUrl =
      fPageIndex > 0 ? baseUrl + normFilter + fPageIndex + "/" : baseUrl + normFilter;
  }

  var fallbackPosts = (await parseVideoGrid({
    url: fallbackUrl,
    baseUrl: baseUrl,
    axios: axios,
    cheerio: cheerio,
    commonHeaders: commonHeaders,
    signal: signal,
    kvStore: kvStore,
    hasOverride: hasOverride,
    minDuration: 0,
  })) || [];
  return {
    posts: await dedupeAcrossPages(kvStore, "xvideos:" + (filter || "homepage"), fallbackPosts, page),
    threeDOn: false,
  };
};

export const getPosts = async function (params: any): Promise<Post[]> {
  var res = await getPostsImpl(params);
  var list = res.posts || [];
  return groupSeriesPosts(res.threeDOn ? keepLongEnough(list) : list);
};

const getSearchPostsImpl = async function (params: any): Promise<{ posts: any[]; threeDOn: boolean }> {
  if (!params || !params.providerContext || !params.providerContext.axios) {
    return { posts: [], threeDOn: false };
  }
  var searchQuery = params.searchQuery;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;

  if (signal && signal.aborted) return { posts: [], threeDOn: false };

  var trimmedQuery = String(searchQuery || "").trim();
  if (!trimmedQuery) return { posts: [], threeDOn: false };

  var axios = providerContext.axios;
  var cheerio = providerContext.cheerio;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  var baseInfo = await getBase(kvStore, axios);
  var baseUrl = baseInfo.baseUrl;
  var hasOverride = baseInfo.hasOverride;
  var normQuery = trimmedQuery.toLowerCase().replace(/\s+/g, " ");

  var threeDOn = await is3DOn(kvStore);

  if (threeDOn) {
    var terms = THREE_D_KEYWORD_STRINGS.map(function (kw) {
      return normQuery + " " + kw;
    });
    return {
      posts: await getPooledSearchPage({
        kvStore: kvStore,
        query: "3d:" + normQuery,
        page: page,
        minDuration: 120,
        terms: terms,
        shouldStop: function () {
          return !!(signal && signal.aborted);
        },
        fetchTermPage: function (term: string, sp: number) {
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
            hasOverride: hasOverride,
            minDuration: 120,
          });
        },
      }),
      threeDOn: true,
    };
  }

  var fetchSitePage = function (sp: number) {
    var pageIndex = Math.max(0, sp - 1);
    var targetUrl =
      baseUrl + "/?k=" + encodeURIComponent(trimmedQuery) + "&sort=length&p=" + pageIndex;
    return parseVideoGrid({
      url: targetUrl,
      baseUrl: baseUrl,
      axios: axios,
      cheerio: cheerio,
      commonHeaders: commonHeaders,
      signal: signal,
      kvStore: kvStore,
      hasOverride: hasOverride,
      minDuration: 0,
    });
  };

  return {
    posts: await getPooledSearchPage({
      kvStore: kvStore,
      query: normQuery,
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
  var res = await getSearchPostsImpl(params);
  var list = res.posts || [];
  return groupSeriesPosts(res.threeDOn ? keepLongEnough(list) : list);
};
