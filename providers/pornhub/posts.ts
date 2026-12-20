import { Post, ProviderContext } from "../types";
import config from "../categories.config.json";
import {
  is3DOn,
  read3DCache,
  warm3DInBackground,
  getBucketPosts,
  intersectWithPool,
  poolTitleSearch,
  poolCategorySearch,
  searchTermsFor,
  titleMatchesAnyKeyword,
  classifyRelation,
  dedupePosts,
  dedupeAcrossPages,
  keepLongEnough,
  getPooledCategoryPage,
  getPooledSearchPage,
  THREE_D_KEYWORD_STRINGS,
} from "../threeD";
import { groupSeriesPosts } from "../series";

"use strict";

var URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://www.pornhub.org";
var API_BASE_URL = "https://www.pornhub.com/webmasters";
var memoryCache = { data: null, expiresAt: 0 };
// Persistent base-URL cache key (kvStore survives sandbox re-evaluation;
// module-level memoryCache does not, so without this every category
// fetch paid a ~350ms urls.json round-trip before it even started).
var BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";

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
  let cleanUrl = url.trim();

  // 1. If it contains an original master poster image (e.g. /original/<uuid>.jpg or /original/<uuid>.png),
  // strip any /plain/... resizing parameters or tokens and serve the master image directly from ei.phncdn.com.
  const origMatch = cleanUrl.match(
    /(?:https?:\/\/[^\/]+)?(\/(?:c\d+\/)?videos\/\d+\/\d+\/\d+\/original\/[^\/?#]+\.(?:jpe?g|png|webp))/i
  );
  if (origMatch && origMatch[1]) {
    return "https://ei.phncdn.com" + origMatch[1];
  }

  // 2. If it's already on unblocked Fastly (pix-fl) with a valid token or Edgecast (pix-egi, ei), preserve it!
  // NEVER rewrite signed vts frames to ei.phncdn.com (doing so causes HTTP 410 Gone).
  if (
    cleanUrl.includes("pix-egi.phncdn.com") ||
    cleanUrl.includes("ei.phncdn.com") ||
    (cleanUrl.includes("pix-fl.phncdn.com") && cleanUrl.includes("hdnea="))
  ) {
    return cleanUrl;
  }

  // 3. Only rewrite pix-cdn77 -> pix-fl if it already carries an hdnea token;
  // untokenized pix-cdn77 URLs return HTTP 470 on pix-fl and must be resolved via video_by_id.
  if (cleanUrl.includes("pix-cdn77.phncdn.com") && cleanUrl.includes("hdnea=")) {
    return cleanUrl.replace("pix-cdn77.phncdn.com", "pix-fl.phncdn.com");
  }

  return cleanUrl;
}

function extractViewkey(link: string): string | null {
  const m = String(link || "").match(/viewkey=([a-zA-Z0-9]+)/i);
  return m ? m[1] : null;
}

// "17:16" / "1:02:33" -> seconds. The Webmasters API returns duration
// as an H:MM:SS string.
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
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        var cleanCustom = custom.trim().replace(/\/+$/, "");
        if (cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  var now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    var cachedEntry = memoryCache.data["pornhub"];
    if (cachedEntry && cachedEntry.url) {
      return cachedEntry.url.replace(/\/+$/, "");
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      var cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        var cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          return String(cached.url).replace(/\/+$/, "");
        }
      }
    } catch (e) {}
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      var learned = await kvStore.get("pornhub_learnedDomain");
      if (learned && typeof learned === "string" && learned.startsWith("http")) {
        return learned.replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  memoryCache.data = { pornhub: { url: DEFAULT_BASE_URL } };
  memoryCache.expiresAt = now + 300000;
  if (axios) {
    axios
      .get(URLS_ENDPOINT, { timeout: 2500 })
      .then(function (res) {
        if (res.data && typeof res.data === "object") {
          memoryCache.data = res.data;
          memoryCache.expiresAt = Date.now() + 3600000;
          var entry = res.data["pornhub"];
          if (entry && entry.url && kvStore && typeof kvStore.set === "function") {
            var cleanUrl = String(entry.url).replace(/\/+$/, "");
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

// One Webmasters API search page. The API is a clean JSON feed —
// 30 videos per page, no cookies, no age gate, no HTML scraping —
// so pagination just works (the HTML search 404s on page 2+ behind
// an age-verification interstitial). Returns Post objects in the same
// shape as the other video providers (link/title/image/tag/_dur/
// cornerTag). The API search is full-text AND, so a combined
// "<term> 3d" search only returns videos matching both.
async function searchApi(query, page, opts) {
  var axios = opts.axios;
  var commonHeaders = opts.commonHeaders;
  var signal = opts.signal;
  var baseUrl = (opts && opts.baseUrl) || DEFAULT_BASE_URL;

  var candidateBases = [
    "https://www.pornhub.org",
    baseUrl,
    "https://de.pornhub.com",
    "https://www.pornhub.com",
    "https://www.pornhub.net",
  ]
    .filter(function (b, idx, arr) {
      return b && arr.indexOf(b) === idx;
    })
    .slice(0, 5);

  var queryPart = query
    ? "search=" + encodeURIComponent(query) + "&page=" + Math.max(1, page || 1) + "&thumbsize=large_hd"
    : "ordering=mostviewed&period=weekly&page=" + Math.max(1, page || 1) + "&thumbsize=large_hd";

  var winner = await new Promise(function (resolve) {
    var resolved = false;
    var pending = candidateBases.length;
    if (pending === 0) {
      resolve(null);
      return;
    }

    var attemptMirror = function (curBase, attempt) {
      if (resolved || (signal && signal.aborted)) {
        pending--;
        if (pending === 0 && !resolved) resolve(null);
        return;
      }
      var apiUrl = curBase + "/webmasters/search?" + queryPart;
      axios
        .get(apiUrl, {
          timeout: 4500,
          headers: Object.assign({}, commonHeaders, {
            Accept: "application/json, text/plain, */*",
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
            "Sec-CH-UA": '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
            "Sec-CH-UA-Mobile": "?0",
            "Sec-CH-UA-Platform": '"Windows"',
            Referer: curBase + "/",
            Cookie: "platform=pc; bs=0",
          }),
          signal: signal,
          maxRedirects: 5,
        })
        .then(function (res) {
          if (resolved) return;
          if (res.request && res.request.responseURL && opts.kvStore) {
            try {
              var u = new URL(res.request.responseURL);
              var origin = u.origin.replace(/\/+$/, "");
              if (origin && origin.startsWith("http") && origin !== baseUrl && !origin.includes("pornhub.org")) {
                Promise.resolve(opts.kvStore.set("pornhub_learnedDomain", origin)).catch(function () {});
              }
            } catch (e) {}
          }
          var data = res.data;
          if (typeof data === "string") {
            try {
              data = JSON.parse(data);
            } catch (e) {
              pending--;
              if (pending === 0 && !resolved) resolve(null);
              return;
            }
          }
          var vids = (data && data.videos) || [];
          if (!Array.isArray(vids) || (vids.length === 0 && !query)) {
            pending--;
            if (pending === 0 && !resolved) resolve(null);
            return;
          }
          resolved = true;
          resolve(vids);
        })
        .catch(function (err) {
          if (resolved) return;
          var status = err && err.response && err.response.status;
          if (!(signal && signal.aborted) && (!status || status >= 500 || status === 429) && attempt < 2) {
            setTimeout(function () {
              attemptMirror(curBase, attempt + 1);
            }, status === 429 ? 500 : 200);
            return;
          }
          pending--;
          if (pending === 0 && !resolved) resolve(null);
        });
    };

    for (var bi = 0; bi < candidateBases.length; bi++) {
      attemptMirror(candidateBases[bi], 1);
    }
  });

  if (!winner) return [];

  var videos = winner;
  {
    {
      {
        var posts = [];
        var seen = {};
        for (var i = 0; i < videos.length; i++) {
          var v = videos[i] || {};
          var link = v.url || "";
          if (!link || seen[link]) continue;
          seen[link] = true;
          var title = String(v.title || "").trim();
          if (!title) continue;

          var image = "";

          // Collect all candidate thumbnail URLs from the video payload
          var candidates = [v.thumb, v.default_thumb];
          if (v.thumbs && Array.isArray(v.thumbs)) {
            for (var ti = 0; ti < v.thumbs.length; ti++) {
              if (v.thumbs[ti] && v.thumbs[ti].src) candidates.push(v.thumbs[ti].src);
            }
          }

          // 1. First priority: look for a master poster (/original/<uuid>.jpg)
          for (var ci = 0; ci < candidates.length; ci++) {
            var cand = candidates[ci];
            if (cand && typeof cand === "string" && cand.includes("/original/")) {
              var up = upgradePornhubImageUrl(cand);
              if (up && up.includes("ei.phncdn.com")) {
                image = up;
                break;
              }
            }
          }

          // 2. Second priority: high-definition frame from unblocked pix-fl, pix-egi, or ei
          if (!image) {
            for (var ci2 = 0; ci2 < candidates.length; ci2++) {
              var cand2 = candidates[ci2];
              if (cand2 && typeof cand2 === "string") {
                var up2 = upgradePornhubImageUrl(cand2);
                if (
                  up2 &&
                  (up2.includes("ei.phncdn.com") ||
                    up2.includes("pix-egi.phncdn.com") ||
                    (up2.includes("pix-fl.phncdn.com") && up2.includes("hdnea=")))
                ) {
                  image = up2;
                  break;
                }
              }
            }
          }

          // 3. Fallback
          if (!image) {
            image = upgradePornhubImageUrl(v.default_thumb || v.thumb || "");
          }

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

        // Parallel resolution of any posts whose thumbnails are on blocked pix-cdn77
        var cdn77NeedsFix = [];
        for (var pi = 0; pi < posts.length; pi++) {
          var p = posts[pi];
          if (p.image && p.image.includes("pix-cdn77.phncdn.com") && !p.image.includes("ei.phncdn.com")) {
            var vk = extractViewkey(p.link);
            if (vk) {
              cdn77NeedsFix.push({ post: p, viewkey: vk });
            }
          }
        }
        if (cdn77NeedsFix.length > 0) {
          await Promise.all(
            cdn77NeedsFix.slice(0, 30).map(async function (item) {
              try {
                var fixUrl =
                  "https://de.pornhub.com/webmasters/video_by_id?id=" +
                  item.viewkey +
                  "&thumbsize=large_hd";
                var fixRes = await axios.get(fixUrl, {
                  headers: {
                    Accept: "application/json, text/plain, */*",
                    "User-Agent":
                      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
                    Referer: "https://de.pornhub.com/",
                    Cookie: "platform=pc; bs=0",
                  },
                  timeout: 3000,
                });
                var vData = fixRes.data && fixRes.data.video;
                if (vData) {
                  var vCandidates = [vData.default_thumb, vData.thumb];
                  if (vData.thumbs && Array.isArray(vData.thumbs)) {
                    for (var vi = 0; vi < vData.thumbs.length; vi++) {
                      if (vData.thumbs[vi] && vData.thumbs[vi].src) vCandidates.push(vData.thumbs[vi].src);
                    }
                  }
                  for (var vci = 0; vci < vCandidates.length; vci++) {
                    var vCand = vCandidates[vci];
                    if (vCand && typeof vCand === "string") {
                      var vUp = upgradePornhubImageUrl(vCand);
                      if (
                        vUp &&
                        (vUp.includes("ei.phncdn.com") ||
                          vUp.includes("pix-fl.phncdn.com") ||
                          vUp.includes("pix-egi.phncdn.com"))
                      ) {
                        item.post.image = vUp;
                        break;
                      }
                    }
                  }
                }
              } catch (e) {}
            })
          );
        }

        return posts;
      }
    }
  }
}

function getCategory(filter) {
  return config.categories.find(function (category) {
    return category.filter === filter;
  });
}

// 3D-only mode: the sweep searches each 3D keyword on PornHub (the
// Webmasters API) and the shared engine buckets the results into the
// 10 categories. See providers/threeD.ts for the full design.
function build3DContext(opts) {
  return {
    kvStore: opts.kvStore,
    fetchGrid: function (keyword) {
      return searchApi(keyword, 1, opts);
    },
    // Phase 2 of the sweep: "<term> 3d" + "<term> sfm" for MULTIPLE
    // terms per category — the plain word, the step- form, then the
    // cousin form. The API search is full-text AND, so these results
    // are trustworthy directly — the site matched both the category
    // and 3D. PornHub's own phrases are the XVideos phrases (plain
    // words with spaces); the R34 tag forms (underscores) would not
    // match here. Results are INTERLEAVED round-robin across terms
    // so the first term's videos do not fill page 1 alone.
    fetchCategory3D: async function (filter, pool) {
      var terms = searchTermsFor(filter, "xvideos", 3);
      if (terms.length === 0) return [];
      // All term x keyword searches in parallel — sequential took too
      // long. The API search is full-text AND, so these results are
      // trustworthy directly.
      var perTerm = await Promise.all(
        terms.map(async function (term) {
          var termResults = [];
          for (var ki = 0; ki < 2; ki++) {
            var kw = ki === 0 ? "3d" : "sfm";
            var grid = await searchApi(term + " " + kw, 1, opts);
            (grid || []).forEach(function (p) {
              termResults.push(p);
            });
          }
          return termResults;
        })
      );
      var out = [];
      var maxLen = 0;
      for (var t = 0; t < perTerm.length; t++) maxLen = Math.max(maxLen, perTerm[t].length);
      for (var i = 0; i < maxLen; i++) {
        for (var t2 = 0; t2 < perTerm.length; t2++) {
          if (perTerm[t2][i]) out.push(perTerm[t2][i]);
        }
      }
      return out;
    },
    // Phase 2b of the sweep: the relation pool. Most relation videos
    // carry an incest or family tag, so search "taboo 3d" /
    // "taboo sfm" / "stepfamily 3d" / "stepfamily sfm" / "family 3d" /
    // "family sfm" / "cousin 3d" / "cousin sfm" and classify each hit
    // by its relation words (title only — the API carries no tags).
    // The API search is full-text AND, so a hit here is incest,
    // family or cousin content by the site's own index; a hit with no
    // specific relation word in the title belongs to Incest.
    fetchRelationPool: async function (pool) {
      var queries = ["taboo 3d", "taboo sfm", "stepfamily 3d", "stepfamily sfm", "family 3d", "family sfm", "cousin 3d", "cousin sfm"];
      var groups = await Promise.all(
        queries.map(function (q) {
          return searchApi(q, 1, opts);
        })
      );
      var out = {};
      groups.forEach(function (g) {
        (g || []).forEach(function (p) {
          if (!p || !p.link) return;
          if (!titleMatchesAnyKeyword(p.title) && classifyRelation(p.title, "").length === 0) return;
          var filters = classifyRelation(p.title, "");
          if (filters.length === 0) filters = ["incest"];
          filters.forEach(function (f) {
            if (!out[f]) out[f] = [];
            out[f].push(p);
          });
        });
      });
      return out;
    },
  };
}

// 3D-only mode, FAST path (user, 2026-11-18): the cached pool bucket
// is tried first (instant when warm); when the pool is cold or the
// bucket is empty, a DIRECT combined API search ("<relation> 3d" /
// "<relation> sfm", or "3d" / "sfm" for the homepage) returns real 3D
// videos on-demand for pageNum in under a second.
async function get3DPostsForFilter(ctx, filter, page, apiOpts) {
  var kvStore = ctx && ctx.kvStore;
  if (filter === "homepage" || !filter) {
    return getPooledSearchPage({
      kvStore: kvStore,
      query: "pornhub_3d_home",
      page: page,
      terms: THREE_D_KEYWORD_STRINGS,
      fetchTermPage: function (term, sp) {
        return searchApi(term, sp, apiOpts);
      },
    });
  }

  var category = getCategory(filter);
  var queries = category && category.xvideosQueries ? category.xvideosQueries : [];
  if (queries.length === 0) {
    queries = [filter.replace(/^rel_/, "")];
  }
  var catTerms = [];
  for (var qi = 0; qi < queries.length; qi++) {
    var rawQ = String(queries[qi]).replace(/\+/g, " ").trim();
    if (rawQ) {
      catTerms.push(rawQ + " 3d");
      catTerms.push(rawQ + " animation");
    }
  }
  return getPooledSearchPage({
    kvStore: kvStore,
    query: "pornhub_3d_cat_" + filter,
    page: page,
    terms: catTerms,
    fetchTermPage: function (term, sp) {
      return searchApi(term, sp, apiOpts);
    },
  });
}

const getPostsImpl = async function (params) {
  var filter = params.filter;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;

  if (!providerContext || !providerContext.axios) return [];
  var axios = providerContext.axios;
  var cheerio = providerContext.cheerio;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  var baseUrl = await getBase(kvStore, axios);
  var category = getCategory(filter);

  var apiOpts = {
    axios: axios,
    commonHeaders: commonHeaders,
    signal: signal,
    baseUrl: baseUrl,
    kvStore: kvStore,
  };

  // 3D-only mode ("3D content only" toggle in the provider settings):
  // fast native 3D category routing with direct pageNum support.
  var threeDContext = build3DContext({
    axios: axios,
    cheerio: cheerio,
    commonHeaders: commonHeaders,
    signal: signal,
    kvStore: kvStore,
  });
  if (await is3DOn(kvStore)) {
    return await get3DPostsForFilter(threeDContext, filter, page, apiOpts);
  } else if (page <= 1) {
    warm3DInBackground(threeDContext);
  }

  if (category && category.mode === "keep_existing") {
    // Family: the site's own "family" search, most relevant first.
    var famPosts = await searchApi("family", page, apiOpts);
    return dedupeAcrossPages(kvStore, "pornhub:family", famPosts, page);
  }

  if (category && category.mode === "random_feed") {
    // General homepage sequential feed: page 1, 2, 3... till the last page!
    var homePosts = await searchApi("", page, apiOpts);
    return dedupeAcrossPages(kvStore, "pornhub:homepage", homePosts, page);
  }

  if (category && category.mode === "multi_query") {
    var queries = Array.isArray(category.xvideosQueries) ? category.xvideosQueries : [];
    if (queries.length === 0) {
      return [];
    }

    // High performance category loading: deduplicate distinct terms and
    // query top 3 distinct terms in parallel rotating by term-page (tp).
    // This completes in ~500ms rather than stalling mobile connections with 18 sequential calls.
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
      if (selected.length < batchSize && distinctQueries.length > selected.length) {
        selected = selected.concat(distinctQueries.slice(0, batchSize - selected.length));
      }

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
      return dedupePosts(keepLongEnough(merged));
    };

    return getPooledCategoryPage({
      kvStore: kvStore,
      filter: "pornhub_" + filter,
      page: page,
      fetchTermPage: fetchTermPage,
    });
  }

  return [];
};

export const getPosts = async function (params) {
  var posts = await getPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(posts || []));
};

const getSearchPostsImpl = async function (params) {
  var searchQuery = params.searchQuery;
  var page = params.page;
  var signal = params.signal;
  var providerContext = params.providerContext;

  if (!providerContext || !providerContext.axios) return [];
  var axios = providerContext.axios;
  var cheerio = providerContext.cheerio;
  var commonHeaders = providerContext.commonHeaders;
  var kvStore = providerContext.kvStore;

  var baseUrl = await getBase(kvStore, axios);
  var normQuery = String(searchQuery || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!normQuery) return [];

  // 3D-only mode: the verified 3D pool (built once, cached 1h).
  // FAST read only (user, 2026-11-18): read3DCache returns the cached
  // pool instantly or null; when null, the direct "<query> 3d" search
  // below still returns real 3D results, and the sweep is kicked off
  // in the background.
  var threeDOn = await is3DOn(kvStore);

  var apiOpts = {
    axios: axios,
    commonHeaders: commonHeaders,
    signal: signal,
    baseUrl: baseUrl,
    kvStore: kvStore,
  };

  if (threeDOn) {
    var terms = THREE_D_KEYWORD_STRINGS.map(function (kw) {
      return normQuery + " " + kw;
    });
    return getPooledSearchPage({
      kvStore: kvStore,
      query: "pornhub_3d:" + normQuery,
      page: page,
      terms: terms,
      fetchTermPage: function (term, sp) {
        return searchApi(term, sp, apiOpts);
      },
    });
  }

  // General content: sequential site search from page 1 till last page
  var fetchSitePage = function (sp) {
    return searchApi(searchQuery, sp, apiOpts);
  };

  return getPooledSearchPage({
    kvStore: kvStore,
    query: "pornhub:" + normQuery,
    page: page,
    fetchSitePage: fetchSitePage,
  });
};

export const getSearchPosts = async function (params) {
  var posts = await getSearchPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(posts || []));
};
