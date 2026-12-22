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

// providers/rule34video/posts.ts
var posts_exports = {};
__export(posts_exports, {
  getPosts: () => getPosts,
  getSearchPosts: () => getSearchPosts,
  normalizeRule34ThumbUrl: () => normalizeRule34ThumbUrl,
  upgradeRule34ImageUrl: () => upgradeRule34ImageUrl
});
module.exports = __toCommonJS(posts_exports);

// providers/categories.config.json
var categories_config_default = {
  categories: [
    {
      filter: "homepage",
      mode: "random_feed",
      rule34Tags: [],
      title: "Homepage",
      xvideosQueries: []
    },
    {
      filter: "family",
      mode: "keep_existing",
      rule34Tags: [
        "family",
        "stepfamily",
        "step_family"
      ],
      title: "Family",
      xvideosQueries: [
        "family",
        "stepfamily",
        "step+family"
      ]
    },
    {
      filter: "incest",
      mode: "multi_query",
      rule34Tags: [
        "incest",
        "family",
        "taboo"
      ],
      title: "Incest",
      xvideosQueries: [
        "taboo",
        "stepfamily",
        "taboo+family"
      ]
    },
    {
      filter: "rel_sister",
      mode: "multi_query",
      rule34Tags: [
        "sister",
        "stepsister",
        "cousin",
        "sis",
        "stepsis",
        "older_sister",
        "younger_sister",
        "twin_sister",
        "cousin_sister",
        "cousin_sis",
        "step_sister",
        "sisters",
        "stepsisters",
        "cousins",
        "sister-in-law",
        "step_sister_in_law"
      ],
      title: "Sister",
      xvideosQueries: [
        "sister",
        "stepsister",
        "cousin",
        "stepsis",
        "sis",
        "big+sister",
        "little+sister",
        "twin+sister",
        "cousin+sis",
        "cousin+sister",
        "cousin+stepsis",
        "cousin+step+sister",
        "step+sister",
        "sisters",
        "stepsisters",
        "cousins",
        "sister+in+law",
        "step+sister+in+law"
      ]
    },
    {
      filter: "rel_brother",
      mode: "multi_query",
      rule34Tags: [
        "brother",
        "stepbrother",
        "cousin_brother",
        "bro",
        "stepbro",
        "older_brother",
        "younger_brother",
        "cousin_bro",
        "step_brother",
        "brother-in-law",
        "brothers",
        "stepbrothers"
      ],
      title: "Brother",
      xvideosQueries: [
        "brother",
        "stepbrother",
        "cousin+brother",
        "stepbro",
        "bro",
        "big+brother",
        "younger+brother",
        "cousin+bro",
        "cousin+stepbrother",
        "step+brother",
        "brother+in+law",
        "brothers",
        "stepbrothers"
      ]
    },
    {
      filter: "rel_mom",
      mode: "multi_query",
      rule34Tags: [
        "mother",
        "mom",
        "stepmother",
        "stepmom",
        "mommy",
        "mother_and_son",
        "cousin_mom",
        "cousin_mother",
        "step_mother",
        "step_mom",
        "mother-in-law",
        "moms",
        "mothers",
        "stepmoms",
        "stepmothers"
      ],
      title: "Mom",
      xvideosQueries: [
        "mom",
        "mother",
        "stepmom",
        "stepmother",
        "mommy",
        "mama",
        "cousin+mom",
        "cousin+mother",
        "step+mother",
        "step+mom",
        "mother+in+law",
        "moms",
        "mothers",
        "stepmoms",
        "stepmothers",
        "maa"
      ]
    },
    {
      filter: "rel_daughter",
      mode: "multi_query",
      rule34Tags: [
        "daughter",
        "stepdaughter",
        "father_and_daughter",
        "mother_and_daughter",
        "cousin_daughter",
        "step_daughter",
        "daughter-in-law",
        "in_laws",
        "in_law",
        "daughters",
        "stepdaughters",
        "granddaughter",
        "granddaughters"
      ],
      title: "Daughter",
      xvideosQueries: [
        "daughter",
        "stepdaughter",
        "daddy+daughter",
        "cousin+daughter",
        "step+daughter",
        "daughter+in+law",
        "in+laws",
        "in+law",
        "daughters",
        "stepdaughters",
        "granddaughter",
        "granddaughters"
      ]
    },
    {
      filter: "rel_father",
      mode: "multi_query",
      rule34Tags: [
        "father",
        "dad",
        "stepfather",
        "stepdad",
        "daddy",
        "cousin_dad",
        "cousin_father",
        "step_father",
        "father-in-law",
        "fathers",
        "stepfathers",
        "papa"
      ],
      title: "Father",
      xvideosQueries: [
        "father",
        "dad",
        "stepdad",
        "stepfather",
        "daddy",
        "cousin+dad",
        "cousin+father",
        "step+father",
        "father+in+law",
        "fathers",
        "stepfathers",
        "papa",
        "paa"
      ]
    },
    {
      filter: "rel_aunt",
      mode: "multi_query",
      rule34Tags: [
        "aunt",
        "auntie",
        "aunty",
        "stepaunt",
        "aunt_and_nephew",
        "cousin_aunt",
        "cousin_auntie",
        "step_aunt",
        "aunts"
      ],
      title: "Aunt",
      xvideosQueries: [
        "aunt",
        "auntie",
        "aunty",
        "stepaunt",
        "cousin+aunt",
        "cousin+auntie",
        "step+aunt",
        "aunts",
        "stepaunts"
      ]
    },
    {
      filter: "rel_grandma",
      mode: "multi_query",
      rule34Tags: [
        "grandma",
        "grandmother",
        "granny",
        "grand_mother",
        "grannies",
        "grandmothers",
        "grandmas",
        "step_grandma"
      ],
      title: "Grandma",
      xvideosQueries: [
        "grandma",
        "grandmother",
        "granny",
        "grand+mother",
        "grannies",
        "grandmama",
        "grandmothers",
        "grandmas",
        "step+grandma"
      ]
    },
    {
      filter: "rel_grandpa",
      mode: "multi_query",
      rule34Tags: [
        "grandpa",
        "grandfather",
        "grand_father",
        "grandpas",
        "grandfathers",
        "step_grandpa"
      ],
      title: "Grandpa",
      xvideosQueries: [
        "grandpa",
        "grandfather",
        "grand+father",
        "grandad",
        "grandpapa",
        "grandpas",
        "grandfathers",
        "step+grandpa"
      ]
    },
    {
      filter: "rel_son",
      mode: "multi_query",
      rule34Tags: [
        "son",
        "stepson",
        "step_son",
        "sons",
        "stepsons",
        "grandson",
        "grandsons"
      ],
      title: "Son",
      xvideosQueries: [
        "son",
        "stepson",
        "step+son",
        "sons",
        "stepsons",
        "grandson",
        "grandsons"
      ]
    },
    {
      filter: "rel_other",
      mode: "multi_query",
      rule34Tags: [
        "uncle",
        "niece",
        "nephew",
        "uncles",
        "nieces",
        "nephews",
        "step_uncle",
        "step_nephew",
        "step_niece"
      ],
      title: "Other",
      xvideosQueries: [
        "uncle",
        "niece",
        "nephew",
        "uncles",
        "nieces",
        "nephews",
        "step+uncle",
        "step+nephew",
        "step+niece",
        "grandparent"
      ]
    }
  ]
};

// providers/threeD.ts
var THREE_D_TOGGLE_KEY = "only3D";
var CAT_POOL_META_KEY = "catPoolMetaV1";
var CAT_POOL_KEY = "catPoolV1";
var CAT_POOL_TTL_MS = 36e5;
var CAT_POOL_PAGE_SIZE = 60;
async function kvGetJson(kvStore, key) {
  try {
    if (!kvStore || typeof kvStore.get !== "function") return null;
    var raw = await kvStore.get(key);
    if (!raw) return null;
    var parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (e) {
    return null;
  }
}
async function kvSetJson(kvStore, key, value) {
  try {
    if (!kvStore || typeof kvStore.set !== "function") return false;
    await kvStore.set(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}
var POOL_CHUNK_SIZE = 500;
async function readChunkedPool(kvStore, baseKey) {
  var meta = await kvGetJson(kvStore, baseKey);
  if (!meta || typeof meta !== "object") return null;
  var chunkCount = typeof meta.chunkCount === "number" ? meta.chunkCount : 0;
  var posts = [];
  for (var i = 0; i < chunkCount; i++) {
    var chunk = await kvGetJson(kvStore, baseKey + ":c" + i);
    if (chunk && Array.isArray(chunk.posts)) {
      for (var j = 0; j < chunk.posts.length; j++) {
        posts.push(chunk.posts[j]);
      }
    }
  }
  return { meta, posts };
}
async function writeChunkedPool(kvStore, baseKey, posts, meta) {
  var chunkCount = Math.ceil(posts.length / POOL_CHUNK_SIZE);
  for (var i = 0; i < chunkCount; i++) {
    var slice = posts.slice(i * POOL_CHUNK_SIZE, (i + 1) * POOL_CHUNK_SIZE);
    var ok = await kvSetJson(kvStore, baseKey + ":c" + i, { posts: slice });
    if (!ok) return false;
  }
  var fullMeta = {};
  for (var k in meta) fullMeta[k] = meta[k];
  fullMeta.chunkCount = chunkCount;
  return await kvSetJson(kvStore, baseKey, fullMeta);
}
async function getPoolForTermPage(kvStore, filter, tp, fetchTermPage) {
  var now = Date.now();
  var cached = await kvGetJson(kvStore, CAT_POOL_KEY + ":" + filter + ":" + tp);
  if (cached && cached.tp === tp && Array.isArray(cached.posts) && cached.ts && now - cached.ts < CAT_POOL_TTL_MS) {
    return cached.posts;
  }
  var rawPosts = await fetchTermPage(tp) || [];
  if (rawPosts.length === 0) {
    return [];
  }
  var meta = await kvGetJson(kvStore, CAT_POOL_META_KEY + ":" + filter);
  var freshMeta = meta && meta.ts && now - meta.ts <= CAT_POOL_TTL_MS;
  var sizes = freshMeta && Array.isArray(meta.sizes) ? meta.sizes : [];
  var seenKeys = tp > 1 && freshMeta && Array.isArray(meta.seenKeys) ? meta.seenKeys.slice() : [];
  var seenMap = {};
  for (var si = 0; si < seenKeys.length; si++) {
    seenMap[seenKeys[si]] = true;
  }
  var posts = [];
  for (var pi = 0; pi < rawPosts.length; pi++) {
    var p = rawPosts[pi];
    if (!p || !p.link) continue;
    var k = normalizeLink(p.link);
    if (!k || seenMap[k]) continue;
    seenMap[k] = true;
    seenKeys.push(k);
    posts.push(p);
  }
  if (seenKeys.length > 3e3) {
    seenKeys = seenKeys.slice(-3e3);
  }
  while (sizes.length < tp) sizes.push(0);
  sizes[tp - 1] = posts.length;
  await kvSetJson(kvStore, CAT_POOL_META_KEY + ":" + filter, {
    sizes,
    seenKeys,
    ts: now
  });
  await kvSetJson(kvStore, CAT_POOL_KEY + ":" + filter + ":" + tp, {
    tp,
    posts,
    ts: now
  });
  return posts;
}
async function getPooledCategoryPage(opts) {
  var kvStore = opts.kvStore;
  var filter = opts.filter;
  var page = Math.max(1, opts.page || 1);
  var fetchTermPage = opts.fetchTermPage;
  var minDuration = typeof opts.minDuration === "number" ? opts.minDuration : 120;
  var PAGE = CAT_POOL_PAGE_SIZE;
  var globalStart = (page - 1) * PAGE;
  var now = Date.now();
  try {
    var meta = await kvGetJson(kvStore, CAT_POOL_META_KEY + ":" + filter);
    var sizes = meta && Array.isArray(meta.sizes) ? meta.sizes : [];
    if (!meta || !meta.ts || now - meta.ts > CAT_POOL_TTL_MS) sizes = [];
    var acc = 0;
    var tp = 1;
    var offset = globalStart;
    var found = false;
    for (var i = 0; i < sizes.length; i++) {
      if (globalStart < acc + sizes[i]) {
        tp = i + 1;
        offset = globalStart - acc;
        found = true;
        break;
      }
      acc += sizes[i];
    }
    if (!found) {
      tp = sizes.length + 1;
      offset = globalStart - acc;
    }
    var result = [];
    var remaining = PAGE;
    var curTp = tp;
    var curOffset = offset;
    var guard = 0;
    while (remaining > 0 && guard < 20) {
      guard++;
      var pool = await getPoolForTermPage(kvStore, filter, curTp, fetchTermPage);
      if (!pool || pool.length === 0) break;
      if (curOffset >= pool.length) {
        curOffset -= pool.length;
        curTp++;
        continue;
      }
      var take = pool.slice(curOffset, curOffset + remaining);
      for (var k = 0; k < take.length; k++) result.push(take[k]);
      remaining -= take.length;
      curOffset += take.length;
      if (curOffset >= pool.length) {
        curTp++;
        curOffset = 0;
      } else {
        break;
      }
    }
    return minDuration > 0 ? keepLongEnough(result) : result;
  } catch (e) {
    var fallback = await fetchTermPage(Math.max(1, page)) || [];
    return fallback.slice(0, PAGE);
  }
}
var SEARCH_POOL_KEY = "searchPoolV1";
var SEARCH_POOL_TTL_MS = 36e5;
var SEARCH_POOL_PAGE_SIZE = 60;
async function getPooledSearchPage(opts) {
  var kvStore = opts.kvStore;
  var query = opts.query || "";
  var page = Math.max(1, opts.page || 1);
  var fetchSitePage = opts.fetchSitePage;
  var fetchTermPage = opts.fetchTermPage;
  var shouldStop = opts.shouldStop;
  var shouldRetireTerm = opts.shouldRetireTerm;
  var terms = opts.terms;
  var maxFetchesPerCall = typeof opts.maxFetchesPerCall === "number" && opts.maxFetchesPerCall > 0 ? Math.floor(opts.maxFetchesPerCall) : 0;
  var fetchGapMs = typeof opts.fetchGapMs === "number" && opts.fetchGapMs > 0 ? Math.floor(opts.fetchGapMs) : 0;
  var extraPosts = opts.extraPosts || [];
  var PAGE = SEARCH_POOL_PAGE_SIZE;
  var now = Date.now();
  var key = SEARCH_POOL_KEY + ":" + query;
  try {
    var loaded = await readChunkedPool(kvStore, key);
    var cached = null;
    var pool = [];
    var fetchedPages = 0;
    var curTermIdx = 0;
    var curTermPage = 1;
    var termPages = null;
    var termEmpty = null;
    var termDup = null;
    var termDone = null;
    var nextStart = 0;
    var useTerms = Array.isArray(terms) && terms.length > 0 && typeof fetchTermPage === "function";
    if (loaded && loaded.meta && loaded.meta.ts && now - loaded.meta.ts < SEARCH_POOL_TTL_MS && Array.isArray(loaded.posts) && (!useTerms || loaded.meta.rr === 1)) {
      cached = loaded.meta;
      pool = loaded.posts;
      fetchedPages = loaded.meta.fetchedPages || 0;
      curTermIdx = typeof loaded.meta.curTermIdx === "number" ? loaded.meta.curTermIdx : 0;
      curTermPage = typeof loaded.meta.curTermPage === "number" ? loaded.meta.curTermPage : 1;
      termPages = Array.isArray(loaded.meta.termPages) ? loaded.meta.termPages.slice() : null;
      termEmpty = Array.isArray(loaded.meta.termEmpty) ? loaded.meta.termEmpty.slice() : null;
      termDup = Array.isArray(loaded.meta.termDup) ? loaded.meta.termDup.slice() : null;
      termDone = Array.isArray(loaded.meta.termDone) ? loaded.meta.termDone.slice() : null;
      nextStart = loaded.meta.nextStart || 0;
    }
    if (extraPosts.length > 0) {
      pool = dedupePosts(extraPosts.concat(pool));
    }
    var pageStarts = cached && cached.pageStarts ? cached.pageStarts : {};
    var pageEnds = cached && cached.pageEnds ? cached.pageEnds : {};
    var isFirstServe = pageStarts[page] === void 0 || pageStarts[page] === null;
    var reqStart = isFirstServe ? maxFetchesPerCall > 0 ? nextStart : (page - 1) * PAGE : pageStarts[page];
    var wantEnd = isFirstServe ? maxFetchesPerCall > 0 ? reqStart + PAGE : Math.max(page * PAGE, nextStart + PAGE) : pageEnds[page] !== void 0 && pageEnds[page] !== null ? pageEnds[page] : reqStart + PAGE;
    var fetchesThisCall = 0;
    if (useTerms) {
      var nTerms = terms.length;
      if (!termPages || termPages.length !== nTerms) {
        termPages = [];
        termEmpty = [];
        termDup = [];
        termDone = [];
        for (var ti = 0; ti < nTerms; ti++) {
          termPages.push(1);
          termEmpty.push(0);
          termDup.push(0);
          termDone.push(false);
        }
        curTermIdx = 0;
      }
      var emptyTermStreak = 0;
      while (pool.length < wantEnd) {
        if (typeof shouldStop === "function" && shouldStop()) break;
        if (maxFetchesPerCall > 0 && fetchesThisCall >= maxFetchesPerCall) break;
        var activeIdx = -1;
        for (var step = 0; step < nTerms; step++) {
          var cand = (curTermIdx + step) % nTerms;
          if (!termDone[cand]) {
            activeIdx = cand;
            break;
          }
        }
        if (activeIdx === -1) break;
        if (fetchGapMs > 0 && fetchesThisCall > 0) {
          try {
            await new Promise(function(r) {
              setTimeout(r, fetchGapMs);
            });
          } catch (e) {
          }
          if (typeof shouldStop === "function" && shouldStop()) break;
        }
        var currentTerm = terms[activeIdx];
        var reqPage = termPages[activeIdx];
        var pagePosts = [];
        fetchesThisCall++;
        try {
          pagePosts = await fetchTermPage(currentTerm, reqPage) || [];
        } catch (e) {
          pagePosts = [];
        }
        var retireNow = pagePosts.length === 0 && typeof shouldRetireTerm === "function" && shouldRetireTerm(currentTerm, reqPage);
        if (pagePosts.length === 0 && !retireNow && !(typeof shouldStop === "function" && shouldStop()) && !(maxFetchesPerCall > 0 && fetchesThisCall >= maxFetchesPerCall)) {
          fetchesThisCall++;
          try {
            await new Promise(function(r) {
              setTimeout(r, 400);
            });
            pagePosts = await fetchTermPage(currentTerm, reqPage) || [];
          } catch (e) {
            pagePosts = [];
          }
          retireNow = pagePosts.length === 0 && typeof shouldRetireTerm === "function" && shouldRetireTerm(currentTerm, reqPage);
        }
        if (typeof shouldStop === "function" && shouldStop()) break;
        termPages[activeIdx] = reqPage + 1;
        curTermIdx = (activeIdx + 1) % nTerms;
        if (pagePosts.length === 0) {
          termEmpty[activeIdx]++;
          if (retireNow || reqPage === 1 || termEmpty[activeIdx] >= 2) {
            termDone[activeIdx] = true;
            emptyTermStreak++;
            if (pool.length === 0 && emptyTermStreak >= 4) break;
          }
          continue;
        }
        termEmpty[activeIdx] = 0;
        emptyTermStreak = 0;
        var before = pool.length;
        pool = dedupePosts(pool.concat(pagePosts));
        if (pool.length === before) {
          termDup[activeIdx]++;
          if (termDup[activeIdx] >= 8) {
            termDone[activeIdx] = true;
          }
        } else {
          termDup[activeIdx] = 0;
        }
      }
    } else if (typeof fetchSitePage === "function") {
      var emptyStreak = 0;
      var dupStreak = 0;
      while (pool.length < wantEnd) {
        if (typeof shouldStop === "function" && shouldStop()) break;
        var sp = fetchedPages + 1;
        var pagePosts = [];
        try {
          pagePosts = await fetchSitePage(sp) || [];
        } catch (e) {
          pagePosts = [];
        }
        if (pagePosts.length === 0 && !(typeof shouldStop === "function" && shouldStop())) {
          try {
            await new Promise(function(r) {
              setTimeout(r, 400);
            });
            pagePosts = await fetchSitePage(sp) || [];
          } catch (e) {
            pagePosts = [];
          }
        }
        fetchedPages = sp;
        if (typeof shouldStop === "function" && shouldStop()) break;
        if (pagePosts.length === 0) {
          emptyStreak++;
          if (emptyStreak >= 3) break;
          continue;
        }
        emptyStreak = 0;
        var before = pool.length;
        pool = dedupePosts(pool.concat(pagePosts));
        if (pool.length === before) {
          dupStreak++;
          if (dupStreak >= 8) break;
        } else {
          dupStreak = 0;
        }
      }
    }
    var start;
    var end;
    if (isFirstServe) {
      start = reqStart;
      end = start + PAGE;
      pageStarts[page] = start;
    } else {
      start = pageStarts[page];
      end = pageEnds[page] !== void 0 && pageEnds[page] !== null ? pageEnds[page] : start + PAGE;
    }
    var slice = pool.slice(start, end);
    if (isFirstServe && slice.length > 0) {
      pageEnds[page] = start + slice.length;
      if (start + slice.length > nextStart) {
        nextStart = start + slice.length;
      }
    } else if (isFirstServe && slice.length === 0) {
      delete pageStarts[page];
    }
    await writeChunkedPool(kvStore, key, pool, {
      rr: useTerms ? 1 : 0,
      fetchedPages,
      curTermIdx,
      curTermPage,
      termPages,
      termEmpty,
      termDup,
      termDone,
      nextStart,
      pageStarts,
      pageEnds,
      ts: now
    });
    return keepLongEnough(slice);
  } catch (e) {
    if (typeof fetchSitePage === "function") {
      var fallback = await fetchSitePage(page) || [];
      return fallback.slice(0, PAGE);
    }
    return [];
  }
}
var THREE_D_KEYWORDS = [
  { kw: "3d", tier: 1 },
  { kw: "animation", tier: 1 },
  { kw: "gameplay", tier: 1 },
  { kw: "walkthrough", tier: 1 },
  { kw: "cg", tier: 1 },
  { kw: "cgi", tier: 1 },
  { kw: "sfm", tier: 1 },
  { kw: "mmd", tier: 1 },
  { kw: "blender", tier: 1 },
  { kw: "daz3d", tier: 1 },
  { kw: "vfx", tier: 2 },
  { kw: "sfx", tier: 2 },
  { kw: "fx", tier: 2 },
  { kw: "3d animation", tier: 1 },
  { kw: "3d cartoon", tier: 1 },
  { kw: "3d hentai", tier: 1 },
  { kw: "cartoon", tier: 3 }
];
var THREE_D_KEYWORD_STRINGS = THREE_D_KEYWORDS.map(function(k) {
  return k.kw;
});
var is3DOn = async function(kvStore) {
  if (!kvStore || typeof kvStore.get !== "function") return false;
  try {
    var raw = await kvStore.get(THREE_D_TOGGLE_KEY);
    return raw === true || raw === 1 || raw === "true" || raw === "1";
  } catch (e) {
    return false;
  }
};
function normalizeLink(link) {
  if (!link || typeof link !== "string") return "";
  try {
    var u = new URL(link);
    var path = u.pathname.replace(/\/+$/, "");
    return (u.protocol + "//" + u.host.toLowerCase() + path + u.search).toLowerCase();
  } catch (e) {
    return String(link).split("#")[0].replace(/\/+$/, "").toLowerCase();
  }
}
function normalizeText(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
function buildCategoryTerms() {
  var out = [];
  var categories = categories_config_default && categories_config_default.categories || [];
  for (var i = 0; i < categories.length; i++) {
    var c = categories[i];
    var terms = [];
    var seen = {};
    var push = function(t) {
      var n = normalizeText(String(t).replace(/\+/g, " "));
      if (n && !seen[n]) {
        seen[n] = true;
        terms.push(n);
      }
      var words = n ? n.split(" ") : [];
      if (words.length > 0) {
        var last = words[words.length - 1];
        var plural = null;
        if (last.length >= 3 && last.charAt(last.length - 1) !== "s") {
          if (last.charAt(last.length - 1) === "y" && last.length >= 2 && "aeiou".indexOf(last.charAt(last.length - 2)) === -1) {
            plural = last.slice(0, -1) + "ies";
          } else {
            plural = last + "s";
          }
        }
        if (plural) {
          words[words.length - 1] = plural;
          var pn = words.join(" ");
          if (!seen[pn]) {
            seen[pn] = true;
            terms.push(pn);
          }
        }
      }
    };
    (c.xvideosQueries || []).forEach(push);
    (c.rule34Tags || []).forEach(push);
    if (c.filter === "family") {
      push("family");
      push("stepfamily");
      push("step family");
    }
    if (c.filter === "rel_mom") {
      push("milf");
    }
    if (c.filter === "incest") {
      push("incest");
      push("family");
      push("stepfamily");
      push("step family");
    }
    if (c.filter === "rel_sister") {
      push("bigsis");
      push("big sis");
      push("lilsis");
      push("lil sis");
      push("little sis");
      push("step sis");
      push("cousin");
      push("cousin sis");
      push("cousin sister");
      push("cousin stepsis");
      push("cousin step sister");
      push("cousin stepsister");
      push("cousin step sis");
    }
    if (c.filter === "rel_brother") {
      push("bigbro");
      push("big bro");
      push("lilbro");
      push("lil bro");
      push("little bro");
      push("step bro");
      push("cousin brother");
      push("cousin bro");
      push("cousin stepbrother");
      push("cousin step brother");
      push("cousin stepbro");
      push("cousin step bro");
    }
    if (c.filter === "rel_mom") {
      push("cousin mom");
      push("cousin mother");
      push("cousin stepmom");
      push("cousin stepmother");
    }
    if (c.filter === "rel_daughter") {
      push("cousin daughter");
      push("cousin stepdaughter");
    }
    if (c.filter === "rel_father") {
      push("cousin dad");
      push("cousin father");
      push("cousin stepdad");
      push("cousin stepfather");
      push("cousin daddy");
    }
    if (c.filter === "rel_aunt") {
      push("cousin aunt");
      push("cousin auntie");
      push("cousin aunty");
      push("cousin stepaunt");
    }
    var xvPrimary = c.filter === "family" ? "family" : c.xvideosQueries && c.xvideosQueries[0] || "";
    var r34Primary = c.filter === "family" ? "family" : c.rule34Tags && c.rule34Tags[0] || "";
    out.push({
      filter: c.filter,
      title: c.title,
      terms,
      xvPrimary: String(xvPrimary).replace(/\+/g, " "),
      r34Primary: String(r34Primary)
    });
  }
  return out;
}
var CATEGORY_TERMS = buildCategoryTerms();
function dedupePosts(posts) {
  var seen = {};
  var out = [];
  for (var i = 0; i < posts.length; i++) {
    var p = posts[i];
    if (!p || !p.link) continue;
    var key = normalizeLink(p.link);
    if (!key || seen[key]) continue;
    seen[key] = true;
    out.push(p);
  }
  return out;
}
async function dedupeAcrossPages(kvStore, key, posts, page) {
  var clean = dedupePosts(posts || []);
  if (!kvStore || typeof kvStore.get !== "function" || typeof kvStore.set !== "function") {
    return clean;
  }
  var pNum = Math.max(1, page || 1);
  var storeKey = "seenPageLinksV1:" + key;
  var now = Date.now();
  try {
    if (pNum === 1) {
      var keys1 = clean.map(function(x) {
        return normalizeLink(x.link);
      }).filter(Boolean);
      await kvSetJson(kvStore, storeKey, { keys: keys1.slice(-2500), ts: now });
      return clean;
    }
    var saved = await kvGetJson(kvStore, storeKey);
    var prevKeys = saved && Array.isArray(saved.keys) && saved.ts && now - saved.ts < CAT_POOL_TTL_MS ? saved.keys : [];
    var seenMap = {};
    for (var i = 0; i < prevKeys.length; i++) {
      seenMap[prevKeys[i]] = true;
    }
    var fresh = [];
    var newKeys = prevKeys.slice();
    for (var j = 0; j < clean.length; j++) {
      var item = clean[j];
      var k = normalizeLink(item.link);
      if (!k || seenMap[k]) continue;
      seenMap[k] = true;
      newKeys.push(k);
      fresh.push(item);
    }
    if (fresh.length > 0) {
      await kvSetJson(kvStore, storeKey, { keys: newKeys.slice(-2500), ts: now });
    }
    return fresh;
  } catch (e) {
    return clean;
  }
}
function parsePostDurationSeconds(p) {
  if (!p) return 0;
  if (typeof p._dur === "number" && p._dur > 0) return p._dur;
  var text = String(p.tag || p.cornerTag || "");
  if (!text) return 0;
  var hms = text.match(/\b(\d+):(\d{1,2}):(\d{2})\b/);
  if (hms) {
    return parseInt(hms[1], 10) * 3600 + parseInt(hms[2], 10) * 60 + parseInt(hms[3], 10);
  }
  var ms = text.match(/\b(\d+):(\d{2})\b/);
  if (ms) {
    return parseInt(ms[1], 10) * 60 + parseInt(ms[2], 10);
  }
  var total = 0;
  var h = text.match(/(\d+)\s*h/i);
  var m = text.match(/(\d+)\s*min/i);
  var s = text.match(/(\d+)\s*sec/i);
  if (h) total += parseInt(h[1], 10) * 3600;
  if (m) total += parseInt(m[1], 10) * 60;
  if (s) total += parseInt(s[1], 10);
  return total;
}
function keepLongEnough(posts) {
  return (posts || []).filter(function(p) {
    var d = parsePostDurationSeconds(p);
    return d === 0 || d >= 120;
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
function groupSeriesPosts(posts) {
  var input = Array.isArray(posts) ? posts : [];
  if (input.length === 0) return [];
  var groups = {};
  var groupOrder = [];
  var singles = [];
  var parsedByIndex = [];
  for (var i = 0; i < input.length; i++) {
    var p = input[i];
    var parsed = p && p.title ? parsePartTitle(p.title) : null;
    parsedByIndex.push(parsed);
    if (parsed && parsed.partNum != null) {
      var key = parsed.baseKey;
      if (!groups[key]) {
        groups[key] = { base: parsed.base, baseKey: key, parts: [], firstIndex: i };
        groupOrder.push(key);
      }
      groups[key].parts.push({
        title: p.title,
        link: p.link,
        image: p.image,
        tag: p.tag,
        cornerTag: p.cornerTag,
        _dur: p._dur || 0,
        partNum: parsed.partNum,
        partLabel: parsed.partLabel,
        subtitle: parsed.subtitle,
        index: i
      });
    } else {
      singles.push({ post: p, index: i, parsed });
    }
  }
  var liveGroups = {};
  for (var g = 0; g < groupOrder.length; g++) {
    var grp = groups[groupOrder[g]];
    if (grp.parts.length >= 2) {
      liveGroups[grp.baseKey] = grp;
    } else {
      for (var q = 0; q < grp.parts.length; q++) {
        var solo = grp.parts[q];
        singles.push({ post: input[solo.index], index: solo.index, parsed: parsedByIndex[solo.index] });
      }
    }
  }
  var attached = {};
  var remainingSingles = [];
  for (var s = 0; s < singles.length; s++) {
    var entry = singles[s];
    var post = entry.post;
    var titleNorm = normalizeBase(post && post.title);
    var joined = null;
    var joinLabel = null;
    if (titleNorm) {
      for (var k in liveGroups) {
        var lg = liveGroups[k];
        if (titleNorm === lg.baseKey) continue;
        if (titleNorm.indexOf(lg.baseKey + " ") === 0) {
          var rest = titleNorm.slice(lg.baseKey.length).trim();
          var restWords = rest ? rest.split(" ").length : 0;
          if (restWords >= 1 && restWords <= 6) {
            joined = lg;
            joinLabel = entry.parsed && entry.parsed.partLabel ? entry.parsed.partLabel : rest.split(" ").map(function(w) {
              return w.charAt(0).toUpperCase() + w.slice(1);
            }).join(" ");
            break;
          }
        }
      }
    }
    if (joined) {
      joined.parts.push({
        title: post.title,
        link: post.link,
        image: post.image,
        tag: post.tag,
        cornerTag: post.cornerTag,
        _dur: post._dur || 0,
        partNum: null,
        partLabel: joinLabel,
        subtitle: "",
        index: entry.index
      });
      attached[entry.index] = true;
    } else {
      remainingSingles.push(entry);
    }
  }
  var out = [];
  var emittedGroups = {};
  var singleByIndex = {};
  for (var r = 0; r < remainingSingles.length; r++) {
    singleByIndex[remainingSingles[r].index] = remainingSingles[r].post;
  }
  for (var i2 = 0; i2 < input.length; i2++) {
    if (singleByIndex[i2] !== void 0) {
      out.push(singleByIndex[i2]);
      continue;
    }
    if (attached[i2]) continue;
    var parsed2 = parsedByIndex[i2];
    if (parsed2 && parsed2.partNum != null && liveGroups[parsed2.baseKey]) {
      var lg2 = liveGroups[parsed2.baseKey];
      if (emittedGroups[lg2.baseKey]) continue;
      emittedGroups[lg2.baseKey] = true;
      var sorted = sortParts(lg2.parts);
      var first = sorted[0];
      var card = {
        title: first.title,
        link: first.link,
        image: first.image,
        tag: first.tag,
        _dur: first._dur || 0,
        cornerTag: sorted.length + " parts"
      };
      out.push(card);
      continue;
    }
    out.push(input[i2]);
  }
  return out;
}

// providers/rule34video/posts.ts
var URLS_ENDPOINT = "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://rule34video.com";
var RELAY_BASE = "https://vega-tv.vercel.app";
var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var memoryCache = { data: null, expiresAt: 0 };
var BASE_CACHE_KEY = "rule34video_baseUrlCacheV1";
var HTTP_ORIGIN_RE = /^https?:\/\//i;
function isDdosChallengeHtml(html) {
  if (!html || typeof html !== "string") return false;
  if (/item\s+thumb|data-video-card-id|flashvars/i.test(html)) return false;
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
  var s = String(input == null ? "" : input);
  if (s.indexOf("&") === -1) return s;
  for (var pass = 0; pass < 2; pass++) {
    var next = s.replace(/&(#x[0-9a-f]+|#\d+|[a-zA-Z]+);/g, function(full, ent) {
      if (ent.charAt(0) === "#") {
        var cp = ent.charAt(1) === "x" || ent.charAt(1) === "X" ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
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
function formatDuration(totalSeconds) {
  var s = Math.max(0, Math.floor(totalSeconds || 0));
  if (!s) return "";
  var h = Math.floor(s / 3600);
  var m = Math.floor(s % 3600 / 60);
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
function normalizeRule34ThumbUrl(url, baseUrl) {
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
function upgradeRule34ImageUrl(url, baseUrl) {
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
    } catch (e) {
    }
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
        var cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && HTTP_ORIGIN_RE.test(String(cached.url)) && cached.expiresAt > Date.now()) {
          return String(cached.url).trim().replace(/\/+$/, "");
        }
      }
    } catch (e) {
    }
    try {
      var learned = await kvStore.get("rule34video_learnedDomain");
      if (learned && typeof learned === "string" && /^https:\/\//i.test(learned.trim()) && learned.indexOf("vega-tv.vercel.app") === -1) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {
    }
  }
  memoryCache.data = { rule34video: { url: DEFAULT_BASE_URL } };
  memoryCache.expiresAt = now + 3e5;
  if (axios && typeof axios.get === "function") {
    axios.get(URLS_ENDPOINT, { timeout: 2500 }).then(function(res) {
      if (res && res.data && typeof res.data === "object") {
        memoryCache.data = res.data;
        memoryCache.expiresAt = Date.now() + 36e5;
        var entry = res.data["rule34video"];
        if (entry && entry.url && HTTP_ORIGIN_RE.test(String(entry.url)) && kvStore && typeof kvStore.set === "function") {
          var cleanEntry = String(entry.url).trim().replace(/\/+$/, "");
          Promise.resolve(
            kvStore.set(
              BASE_CACHE_KEY,
              JSON.stringify({ url: cleanEntry, expiresAt: Date.now() + 36e5 })
            )
          ).catch(function() {
          });
        }
      }
    }).catch(function() {
    });
  }
  return DEFAULT_BASE_URL;
}
function updateLearnedDomain(res, baseUrl, kvStore) {
  try {
    var body = res && typeof res.data === "string" ? res.data : "";
    if (!body || !/item\s+thumb|data-video-card-id|flashvars|rule34video/i.test(body)) return;
    var finalUrl = res && res.request && (res.request.responseURL || res.request.res && res.request.res.responseUrl) || res && res.config && res.config.url;
    if (finalUrl && typeof finalUrl === "string" && /^https:\/\//i.test(finalUrl)) {
      var parsed = new URL(finalUrl);
      var origin = parsed.origin;
      if (origin && /^https:\/\//i.test(origin) && origin !== baseUrl && origin.indexOf("vega-tv.vercel.app") === -1 && kvStore && typeof kvStore.set === "function") {
        Promise.resolve(kvStore.set("rule34video_learnedDomain", origin)).catch(function() {
        });
      }
    }
  } catch (e) {
  }
}
function normalizeLink2(rawHref, baseUrl) {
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
    if (ax[i] === void 0) return -1;
    if (bx[i] === void 0) return 1;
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
  var maxLength = groups.reduce(function(max, group) {
    return Math.max(max, group.length);
  }, 0);
  for (var i = 0; i < maxLength; i++) {
    for (var g = 0; g < groups.length; g++) {
      if (groups[g][i]) {
        result.push(groups[g][i]);
      }
    }
  }
  var seen = /* @__PURE__ */ new Set();
  return result.filter(function(post) {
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
            timeout: 12e3,
            headers: Object.assign({}, commonHeaders || {}, {
              "User-Agent": CHROME_UA,
              Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
              "Accept-Language": "en-US,en;q=0.9",
              "Upgrade-Insecure-Requests": "1",
              Referer: baseUrl + "/"
            }),
            signal,
            maxRedirects: 5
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
          if (status === 403 || status === 503) {
            blockedByDdos = true;
            break;
          }
          if (status === 429) break;
          if (attempt === 0) {
            await new Promise(function(r) {
              setTimeout(r, 350);
            });
          }
        }
      }
      if (notFoundHit && ui === 0 && urlsToTry.length === 1) return [];
      if (blockedByDdos && !res && !(signal && signal.aborted)) {
        try {
          var proxyRes = await axios.get(buildProxyUrl(urlsToTry[ui], baseUrl), {
            timeout: 12e3,
            signal,
            maxRedirects: 3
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
    var seenVideoIds = /* @__PURE__ */ new Set();
    $(".item.thumb, [data-video-card-id]").each(function(_, element) {
      var $el = $(element);
      var linkEl = $el.find('a.th, a[href*="/video/"]').first();
      var rawHref = linkEl.attr("href") || "";
      var rawTitle = decodeHtmlEntities(
        linkEl.attr("title") || $el.find("img.thumb").attr("alt") || linkEl.text() || ""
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
        img.attr("data-rd-jpg")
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
        var dParts = duration.split(":").map(function(part) {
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
      var durationText = formatDuration(durationSec) || (duration && duration !== "0:00" ? duration : void 0);
      var cornerTag = durationText ? isHd ? durationText + " \u2022 HD" : durationText : isHd ? "HD" : void 0;
      var absoluteLink = normalizeLink2(rawHref, baseUrl);
      if (!absoluteLink) return;
      if (!image) {
        var vid2 = parseInt(videoId, 10);
        if (!isNaN(vid2) && vid2 > 0) {
          var bucket2 = Math.floor(vid2 / 1e3) * 1e3;
          image = baseUrl + "/contents/videos_screenshots/" + bucket2 + "/" + vid2 + "/preview.jpg";
        }
      }
      posts.push({
        title: rawTitle,
        link: absoluteLink,
        image,
        tag: durationText,
        _dur: durationSec,
        cornerTag
      });
    });
    posts.sort(function(a, b) {
      return compareTitle(a.title || "", b.title || "");
    });
    return posts;
  } catch (err) {
    if (signal && signal.aborted || err && (err.name === "AbortError" || err.code === "ERR_CANCELED")) return [];
    console.error("Rule34Video posts error:", err && err.message ? err.message : err);
    return [];
  }
}
function getCategory(filter) {
  return categories_config_default.categories.find(function(category) {
    return category.filter === filter;
  });
}
var R34_3D_HOMEPAGE_HUBS = [
  "/categories/3d/",
  "/categories/blender/",
  "/categories/mmd/",
  "/tags/sfm/",
  "/tags/cgi/",
  "/tags/koikatsu/",
  "/tags/source-filmmaker/",
  "/tags/virt-a-mate/"
];
var R34_3D_QUALIFIERS = ["3d", "sfm", "blender", "mmd", "cgi", "koikatsu"];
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
  rel_other: ["uncle|3d", "niece|3d", "nephew|3d", "uncle|cgi", "niece|cgi", "uncle|mmd", "uncle|koikatsu", "niece|koikatsu", "nephew|koikatsu"]
};
function slugifySearchWord(word) {
  return String(word || "").trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
function buildQuoted3DSearchUrl(baseUrl, slug, qual, sp) {
  var q1 = encodeURIComponent('"' + slug + '"');
  var q2 = encodeURIComponent('"' + qual + '"');
  return sp > 1 ? baseUrl + "/search/" + q1 + "+" + q2 + "/" + sp + "/" : baseUrl + "/search/" + q1 + "+" + q2 + "/";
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
      kvStore,
      query: "r34_3d_home_v3",
      page,
      terms: R34_3D_HOMEPAGE_HUBS,
      shouldStop: function() {
        return !!(signal && signal.aborted);
      },
      shouldRetireTerm: function(hubPath) {
        return !!deadHubs[hubPath];
      },
      fetchTermPage: function(hubPath, sp) {
        var cleanHub = hubPath.replace(/\/+$/, "");
        var targetUrl = sp > 1 ? baseUrl + cleanHub + "/" + sp + "/" : baseUrl + cleanHub + "/";
        return parseVideoGrid({
          url: targetUrl,
          baseUrl,
          axios,
          cheerio,
          commonHeaders,
          signal,
          kvStore,
          minDuration: 120,
          onNotFound: function() {
            deadHubs[hubPath] = true;
          }
        });
      }
    });
  }
  var catTerms = R34_3D_VERIFIED_TERMS[filter];
  if (!catTerms || catTerms.length === 0) {
    var fallbackSlug = slugifySearchWord(filter);
    catTerms = fallbackSlug ? R34_3D_QUALIFIERS.map(function(q) {
      return fallbackSlug + "|" + q;
    }) : [];
  }
  if (catTerms.length === 0) return [];
  var deadCatTerms = {};
  return getPooledSearchPage({
    kvStore,
    query: "r34_3d_cat_v3_" + filter,
    page,
    terms: catTerms,
    shouldStop: function() {
      return !!(signal && signal.aborted);
    },
    shouldRetireTerm: function(term) {
      return !!deadCatTerms[term];
    },
    fetchTermPage: function(term, sp) {
      var parts = term.split("|");
      var targetUrl = buildQuoted3DSearchUrl(baseUrl, parts[0], parts[1], sp);
      return parseVideoGrid({
        url: targetUrl,
        baseUrl,
        axios,
        cheerio,
        commonHeaders,
        signal,
        kvStore,
        minDuration: 120,
        onNotFound: function() {
          deadCatTerms[term] = true;
        }
      });
    }
  });
}
var getPostsImpl = async function(params) {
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
    baseUrl,
    axios,
    cheerio,
    commonHeaders,
    signal,
    kvStore
  };
  if (await is3DOn(kvStore)) {
    return await get3DPostsForFilter(threeDContext, filter, page) || [];
  }
  if (category && category.mode === "keep_existing") {
    var famRawTags = Array.isArray(category.rule34Tags) && category.rule34Tags.length > 0 ? category.rule34Tags : ["family", "stepfamily", "step-family"];
    var famSeen = {};
    var famTags = [];
    for (var fi = 0; fi < famRawTags.length; fi++) {
      var fNorm = slugifySearchWord(famRawTags[fi]);
      if (fNorm && !famSeen[fNorm]) {
        famSeen[fNorm] = true;
        famTags.push(fNorm);
      }
    }
    var fetchFamPage = async function(tp) {
      var fRes = await Promise.all(
        famTags.map(function(tag) {
          var sUrl = tp > 1 ? baseUrl + "/search/" + encodeURIComponent(tag) + "/" + tp + "/" : baseUrl + "/search/" + encodeURIComponent(tag) + "/";
          return parseVideoGrid({
            url: sUrl,
            baseUrl,
            axios,
            cheerio,
            commonHeaders,
            signal,
            kvStore
          });
        })
      );
      var fMerged = interleavePosts(fRes);
      fMerged.sort(function(a, b) {
        return compareTitle(a.title || "", b.title || "");
      });
      return fMerged;
    };
    return getPooledCategoryPage({
      kvStore,
      filter: "rule34video_v2_family",
      page,
      minDuration: 0,
      fetchTermPage: fetchFamPage
    });
  }
  if (category && category.mode === "random_feed") {
    var targetUrl = page <= 1 ? baseUrl + "/" : baseUrl + "/latest-updates/" + page + "/";
    var homePosts = await parseVideoGrid({
      url: targetUrl,
      baseUrl,
      axios,
      cheerio,
      commonHeaders,
      signal,
      kvStore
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
    var fetchTermPage = async function(tp) {
      var tagResults = [];
      for (var b = 0; b < tags.length; b += 4) {
        if (signal && signal.aborted) break;
        var batch = tags.slice(b, b + 4);
        var batchRes = await Promise.all(
          batch.map(function(tag) {
            var cleanTag = encodeURIComponent(tag);
            var searchUrl = tp > 1 ? baseUrl + "/search/" + cleanTag + "/" + tp + "/" : baseUrl + "/search/" + cleanTag + "/";
            return parseVideoGrid({
              url: searchUrl,
              baseUrl,
              axios,
              cheerio,
              commonHeaders,
              signal,
              kvStore
            });
          })
        );
        for (var bi = 0; bi < batchRes.length; bi++) tagResults.push(batchRes[bi]);
        if (b + 4 < tags.length && !(signal && signal.aborted)) {
          await new Promise(function(r) {
            setTimeout(r, 120);
          });
        }
      }
      var merged = interleavePosts(tagResults);
      merged.sort(function(a, b2) {
        return compareTitle(a.title || "", b2.title || "");
      });
      return merged;
    };
    return getPooledCategoryPage({
      kvStore,
      filter: "rule34video_v2_" + filter,
      page,
      minDuration: 0,
      fetchTermPage
    });
  }
  if (filter === "/family/" || filter === "/family") {
    var familyUrl2 = page > 1 ? baseUrl + "/search/family/" + page + "/" : baseUrl + "/search/family/";
    var famPosts2 = await parseVideoGrid({
      url: familyUrl2,
      baseUrl,
      axios,
      cheerio,
      commonHeaders,
      signal,
      kvStore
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
    baseUrl,
    axios,
    cheerio,
    commonHeaders,
    signal,
    kvStore
  });
  return dedupeAcrossPages(kvStore, "rule34video:" + (cleanFilter || "homepage"), fallbackPosts, page);
};
var R34_ALBUMS_KV_KEY = "r34_albums";
var R34_ALBUMS_MAX = 120;
var R34_ALBUM_RULES = [
  { id: "compilation", label: "Compilation", sortNatural: false, re: /(?:^|[^a-z0-9])compilations?(?:$|[^a-z0-9])/i },
  { id: "collection", label: "Collection", sortNatural: false, re: /(?:^|[^a-z0-9])collections?(?:$|[^a-z0-9])/i },
  { id: "family_guy", label: "Family Guy", sortNatural: true, re: /(?:^|[^a-z0-9])family[\s_-]+guy(?:$|[^a-z0-9])/i },
  { id: "family_rules", label: "Family Rules", sortNatural: true, re: /(?:^|[^a-z0-9])family[\s_-]+rules(?:$|[^a-z0-9])/i }
];
var GENERIC_PREFIX_WORDS = {
  "3d": 1,
  "sfm": 1,
  "mmd": 1,
  "cgi": 1,
  "blender": 1,
  "hentai": 1,
  "anime": 1,
  "animation": 1,
  "animated": 1,
  "hot": 1,
  "sexy": 1,
  "cute": 1,
  "new": 1,
  "best": 1,
  "big": 1,
  "huge": 1,
  "real": 1,
  "step": 1,
  "my": 1,
  "the": 1,
  "a": 1,
  "an": 1,
  "pov": 1,
  "futa": 1,
  "milf": 1,
  "teen": 1,
  "blonde": 1,
  "brunette": 1,
  "asian": 1,
  "ebony": 1,
  "anal": 1,
  "oral": 1,
  "hardcore": 1,
  "rough": 1,
  "sweet": 1,
  "little": 1,
  "part": 1,
  "episode": 1,
  "ep": 1,
  "vol": 1,
  "volume": 1,
  "chapter": 1,
  "compilation": 1,
  "collection": 1
};
function r34AlbumKey(link) {
  var s = String(link || "").trim();
  var m = s.match(/\/video\/(\d+)/);
  if (m) return "v:" + m[1];
  return s.replace(/\/+$/, "");
}
function extractSameNameKey(title) {
  var clean = String(title || "").replace(/\s+\d{1,2}:\d{2}\s*$/, "").replace(/\s+\d+\s*min\s*$/i, "").trim();
  if (!clean) return null;
  var sepMatch = clean.match(/^(.+?)\s*(?:\s[-–—|]\s|:\s)\s*(.+)$/);
  if (sepMatch) {
    var rawPrefix = sepMatch[1].trim();
    var normPrefix = rawPrefix.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    var pWords = normPrefix ? normPrefix.split(" ") : [];
    if (pWords.length >= 2 && !GENERIC_PREFIX_WORDS[pWords[0]] || pWords.length === 1 && pWords[0].length >= 4 && !GENERIC_PREFIX_WORDS[pWords[0]]) {
      return { key: "sep:" + normPrefix, label: rawPrefix };
    }
  }
  var words = clean.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 3 && !GENERIC_PREFIX_WORDS[words[0]] && !GENERIC_PREFIX_WORDS[words[1]]) {
    var rawWords = clean.split(/\s+/);
    var label = rawWords.slice(0, 2).join(" ").replace(/[-–—:]+$/, "").trim();
    return { key: "w2:" + words[0] + " " + words[1], label };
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
        ts: now + i
      };
    }
    var keys = Object.keys(map);
    if (keys.length > R34_ALBUMS_MAX) {
      keys.sort(function(a, b) {
        return (map[a] && map[a].ts || 0) - (map[b] && map[b].ts || 0);
      });
      var dropCount = keys.length - R34_ALBUMS_MAX;
      for (var d = 0; d < dropCount; d++) {
        delete map[keys[d]];
      }
    }
    await kvStore.set(R34_ALBUMS_KV_KEY, JSON.stringify(map));
  } catch (e) {
  }
}
function buildAlbumCard(albumType, label, items, kvEntries) {
  var first = items[0];
  var cleanLabel = decodeHtmlEntities(label || "Videos");
  var cleanTitle = decodeHtmlEntities(first.title || cleanLabel);
  var badge = cleanLabel && cleanLabel.length <= 16 ? cleanLabel + " \xB7 " + items.length : items.length + " videos";
  kvEntries.push({
    key: r34AlbumKey(first.link),
    albumType,
    label: cleanLabel,
    title: cleanTitle,
    image: first.image,
    items: items.map(function(it) {
      return { title: decodeHtmlEntities(it.title), link: it.link, image: it.image };
    })
  });
  return {
    title: cleanTitle,
    link: first.link,
    image: first.image,
    tag: first.tag,
    _dur: first._dur || 0,
    cornerTag: badge
  };
}
async function groupRule34Posts(posts, kvStore) {
  var input = Array.isArray(posts) ? posts : [];
  if (input.length === 0) return [];
  var ruleBuckets = {};
  var itemBucket = [];
  for (var i = 0; i < input.length; i++) {
    var p = input[i];
    var title = p && p.title || "";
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
      var ordered = rule.sortNatural ? list.slice().sort(function(a, b) {
        return naturalCompare(a.title, b.title);
      }) : list;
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
      var sortedItems = nameGroups[nk].items.slice().sort(function(a, b) {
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
var getPosts = async function(params) {
  if (!params) return [];
  var posts = await getPostsImpl(params);
  return groupRule34Posts(posts || [], params.providerContext && params.providerContext.kvStore);
};
var getSearchPostsImpl = async function(params) {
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
      kvStore,
      query: "r34_3d_v3:" + normQuery,
      page,
      terms: R34_3D_QUALIFIERS,
      shouldStop: function() {
        return !!(signal && signal.aborted);
      },
      shouldRetireTerm: function(qual) {
        return !!deadSearchQuals[qual];
      },
      fetchTermPage: function(qual, sp) {
        var targetUrl = buildQuoted3DSearchUrl(baseUrl, slugQuery || normQuery.replace(/\s+/g, "-"), qual, sp);
        return parseVideoGrid({
          url: targetUrl,
          baseUrl,
          axios,
          cheerio,
          commonHeaders,
          signal,
          kvStore,
          minDuration: 120,
          onNotFound: function() {
            deadSearchQuals[qual] = true;
          }
        });
      }
    });
  }
  var notFoundNormal = false;
  var fetchSitePage = function(sp) {
    var targetUrl = sp > 1 ? baseUrl + "/search/" + cleanQuery + "/" + sp + "/" : baseUrl + "/search/" + cleanQuery + "/";
    return parseVideoGrid({
      url: targetUrl,
      baseUrl,
      axios,
      cheerio,
      commonHeaders,
      signal,
      kvStore,
      onNotFound: function() {
        notFoundNormal = true;
      }
    });
  };
  return getPooledSearchPage({
    kvStore,
    query: "r34_v2:" + normQuery,
    page,
    shouldStop: function() {
      return notFoundNormal || !!(signal && signal.aborted);
    },
    fetchSitePage
  });
};
var getSearchPosts = async function(params) {
  if (!params) return [];
  var posts = await getSearchPostsImpl(params);
  return groupRule34Posts(posts || [], params.providerContext && params.providerContext.kvStore);
};
