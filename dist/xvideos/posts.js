// @vega-provider xvideos
// @vega-version 2.4.20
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

// providers/xvideos/posts.ts
var posts_exports = {};
__export(posts_exports, {
  getPosts: () => getPosts,
  getSearchPosts: () => getSearchPosts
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
    return keepLongEnough(result);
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

// providers/xvideos/posts.ts
var URLS_ENDPOINT = "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://www.xvideos.com";
var memoryCache = { data: null, expiresAt: 0 };
var BASE_CACHE_KEY = "xvideos_baseUrlCacheV1";
function formatDuration(totalSeconds) {
  var s = Math.max(0, Math.floor(totalSeconds || 0));
  if (!s) return "";
  var h = Math.floor(s / 3600);
  var m = Math.floor(s % 3600 / 60);
  var sec = s % 60;
  var mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return (h > 0 ? h + ":" + mm : mm) + ":" + String(sec).padStart(2, "0");
}
function decodeHtmlEntities(input) {
  var named = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    iexcl: "\xA1",
    cent: "\xA2",
    pound: "\xA3",
    copy: "\xA9",
    laquo: "\xAB",
    reg: "\xAE",
    deg: "\xB0",
    plusmn: "\xB1",
    acute: "\xB4",
    micro: "\xB5",
    middot: "\xB7",
    raquo: "\xBB",
    frac14: "\xBC",
    frac12: "\xBD",
    frac34: "\xBE",
    iquest: "\xBF",
    times: "\xD7",
    divide: "\xF7",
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
    yuml: "\xFF",
    OElig: "\u0152",
    oelig: "\u0153",
    Scaron: "\u0160",
    scaron: "\u0161",
    Yuml: "\u0178",
    ensp: " ",
    emsp: " ",
    thinsp: " ",
    ndash: "\u2013",
    mdash: "\u2014",
    lsquo: "\u2018",
    rsquo: "\u2019",
    sbquo: "\u201A",
    ldquo: "\u201C",
    rdquo: "\u201D",
    bdquo: "\u201E",
    hellip: "\u2026",
    bull: "\u2022",
    prime: "\u2032",
    Prime: "\u2033",
    euro: "\u20AC",
    trade: "\u2122",
    hearts: "\u2665",
    larr: "\u2190",
    uarr: "\u2191",
    rarr: "\u2192",
    darr: "\u2193",
    harr: "\u2194",
    ordf: "\xAA",
    ordm: "\xBA",
    sect: "\xA7",
    para: "\xB6",
    sup1: "\xB9",
    sup2: "\xB2",
    sup3: "\xB3",
    spades: "\u2660",
    clubs: "\u2663",
    diams: "\u2666",
    starf: "\u2605"
  };
  return String(input || "").replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z0-9]+);/g, function(full, ent) {
    if (ent[0] === "#") {
      var code = ent[1] === "x" || ent[1] === "X" ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
      if (!isFinite(code) || code <= 0 || code > 1114111) return full;
      try {
        return typeof String.fromCodePoint === "function" ? String.fromCodePoint(code) : code <= 65535 ? String.fromCharCode(code) : full;
      } catch (e) {
        return full;
      }
    }
    return named[ent] !== void 0 ? named[ent] : named[ent.toLowerCase()] !== void 0 ? named[ent.toLowerCase()] : full;
  });
}
function normalizeXvideosThumb(raw) {
  var url = String(raw || "").trim();
  if (!url) return "";
  if (url.indexOf("data:") === 0 || url.indexOf("lightbox-blank.gif") !== -1) return "";
  if (url.indexOf("//") === 0) url = "https:" + url;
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
    var score = parseFloat(desc) || i + 1;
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
    } catch (e) {
    }
  }
  var now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    var cachedEntry = memoryCache.data["xvideos"];
    if (cachedEntry && cachedEntry.url) {
      return cachedEntry.url.replace(/\/+$/, "");
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        var cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > Date.now()) {
          return String(cached.url).replace(/\/+$/, "");
        }
      }
    } catch (e) {
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      var learned = await kvStore.get("xvideos_learnedDomain");
      if (learned && typeof learned === "string" && learned.startsWith("http")) {
        return learned.replace(/\/+$/, "");
      }
    } catch (e) {
    }
  }
  memoryCache.data = { xvideos: { url: DEFAULT_BASE_URL } };
  memoryCache.expiresAt = now + 3e5;
  if (axios && typeof axios.get === "function") {
    try {
      Promise.resolve(axios.get(URLS_ENDPOINT, { timeout: 2500 })).then(function(res) {
        if (res && res.data && typeof res.data === "object") {
          memoryCache.data = res.data;
          memoryCache.expiresAt = Date.now() + 36e5;
          var entry = res.data["xvideos"];
          if (entry && entry.url && kvStore && typeof kvStore.set === "function") {
            var cleanEntry = String(entry.url).replace(/\/+$/, "");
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
    } catch (e) {
    }
  }
  return DEFAULT_BASE_URL;
}
function updateLearnedDomain(res, baseUrl, kvStore) {
  try {
    var finalUrl = res && res.request && (res.request.responseURL || res.request.res && res.request.res.responseUrl) || res && res.config && res.config.url;
    if (finalUrl && typeof finalUrl === "string") {
      var parsed = new URL(finalUrl);
      var origin = parsed.origin;
      if (origin && origin !== baseUrl && kvStore && typeof kvStore.set === "function") {
        Promise.resolve(kvStore.set("xvideos_learnedDomain", origin)).catch(function() {
        });
      }
    }
  } catch (e) {
  }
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
          reqHeaders["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
          reqHeaders.Referer = currentBase + "/";
          reqHeaders.Accept = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";
          res = await axios.get(targetUrl, {
            timeout: 1e4,
            headers: reqHeaders,
            signal,
            maxRedirects: 5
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
              await new Promise(function(resolve) {
                setTimeout(resolve, attempt === 0 ? 1800 : 3200);
              });
              continue;
            }
            break;
          }
          if ((code === "ECONNRESET" || code === "ETIMEDOUT") && attempt === 0) {
            await new Promise(function(resolve) {
              setTimeout(resolve, 250);
            });
            continue;
          }
          break;
        }
      }
      if (notFound || rateLimited || signal && signal.aborted) break;
      if (res && res.status === 200) break;
    }
    if (signal && signal.aborted) return [];
    if (!res) throw lastErr || new Error("no response from any mirror");
    updateLearnedDomain(res, activeBase, kvStore);
    var html = res && typeof res.data === "string" ? res.data : "";
    if (!html) return [];
    var $ = cheerio.load(html);
    var posts = [];
    var seenVideoIds = /* @__PURE__ */ new Set();
    $(".thumb-block").each(function(_, element) {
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
      var rawHref = titleLink.attr("href") || $el.find(".thumb-inside a").first().attr("href") || $el.find("a").first().attr("href") || "";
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
      var videoId = idMatch ? idMatch[1] || idMatch[2] : rawHref;
      if (seenVideoIds.has(videoId)) {
        return;
      }
      seenVideoIds.add(videoId);
      var img = $el.find("img").first();
      var image = normalizeXvideosThumb(img.attr("data-src")) || normalizeXvideosThumb(pickBestSrcset(img.attr("data-srcset"))) || normalizeXvideosThumb(img.attr("src")) || "";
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
      var durationText = formatDuration(durationSec) || duration || void 0;
      var cornerTag = durationText ? hdTag ? durationText + " \u2022 " + hdTag : durationText : hdTag || void 0;
      var cleanHref = rawHref.replace(/\/THUMBNUM\//gi, "/0/");
      var absoluteLink = cleanHref.startsWith("http") ? cleanHref : activeBase + (cleanHref.startsWith("/") ? "" : "/") + cleanHref;
      if (options.filter3D && !isReal3DCard(rawTitle, cleanHref)) return;
      if (options.filterCatRe && !matchesCardCategory(rawTitle, cleanHref, options.filterCatRe)) return;
      posts.push({
        title: rawTitle,
        link: absoluteLink,
        image,
        tag: durationText,
        _dur: durationSec,
        cornerTag
      });
    });
    if (seenVideoIds.size === 0 && typeof options.onEmpty === "function") {
      options.onEmpty();
    }
    posts.sort(function(a, b2) {
      return compareTitle(a.title || "", b2.title || "");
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
  return categories_config_default.categories.find(function(category) {
    return category.filter === filter;
  });
}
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
var XV_3D_HOME_HUBS = [
  "tag:3d",
  "tag:3d-animation",
  "tag:3d-hentai",
  "tag:3d-cartoon",
  "tag:sfm",
  "tag:source-filmmaker",
  "tag:virt-a-mate",
  "tag:koikatsu"
];
var XV_3D_CAT_SPECS = {
  family: {
    re: /\b(family|families|stepfamily|step[\s_-]*family|taboo|incest)\b/i,
    terms: ["family 3d", "stepfamily 3d", "family sfm", "family gameplay"]
  },
  incest: {
    re: /\b(family|families|stepfamily|step[\s_-]*family|taboo|incest|step)\b/i,
    terms: ["taboo sfm", "taboo gameplay", "stepfamily 3d", "taboo 3d", "stepfamily sfm"]
  },
  rel_sister: {
    re: /\b(sister|sisters|stepsister|stepsisters|stepsis|step[\s_-]*sis|step[\s_-]*sister|sis|cousin)\b/i,
    terms: ["sister 3d", "sister sfm", "sister gameplay", "stepsister 3d", "stepsis 3d"]
  },
  rel_brother: {
    re: /\b(brother|brothers|stepbrother|stepbrothers|stepbro|step[\s_-]*bro|step[\s_-]*brother|bro)\b/i,
    terms: ["brother 3d", "stepbro 3d", "stepbrother 3d", "brother sfm", "brother gameplay"]
  },
  rel_mom: {
    re: /\b(mom|moms|mother|mothers|stepmom|stepmother|step[\s_-]*mom|step[\s_-]*mother|mommy|milf)\b/i,
    terms: ["mom sfm", "mom 3d", "stepmom 3d", "mom gameplay", "stepmom sfm"]
  },
  rel_daughter: {
    re: /\b(daughter|daughters|stepdaughter|step[\s_-]*daughter|granddaughter)\b/i,
    terms: ["daughter 3d", "stepdaughter 3d", "stepdaughter sfm", "daughter sfm", "daughter gameplay"]
  },
  rel_father: {
    re: /\b(father|dad|dads|stepfather|stepdad|step[\s_-]*dad|step[\s_-]*father|daddy|dilf)\b/i,
    terms: ["stepdad 3d", "daddy 3d", "father 3d", "dad 3d", "dad sfm"]
  },
  rel_aunt: {
    re: /\b(aunt|aunts|auntie|aunty|stepaunt|step[\s_-]*aunt)\b/i,
    terms: ["aunt cass 3d", "aunt 3d", "aunt sfm", "aunt gameplay"]
  },
  rel_grandma: {
    re: /\b(grandma|grandmother|granny|grannies|gilf)\b/i,
    terms: ["grandma 3d", "granny 3d", "grandma gameplay", "grandmother 3d"]
  },
  rel_grandpa: {
    re: /\b(grandpa|grandfather|grand[\s_-]*pa|grandad)\b/i,
    terms: ["grandpa 3d", "grandfather 3d", "grandpa gameplay"]
  },
  rel_son: {
    re: /\b(son|sons|stepson|step[\s_-]*son|grandson)\b/i,
    terms: ["stepson 3d", "son 3d", "stepson sfm", "son gameplay"]
  },
  rel_other: {
    re: /\b(uncle|niece|nephew|step[\s_-]*uncle|step[\s_-]*niece|step[\s_-]*nephew)\b/i,
    terms: ["uncle 3d", "niece 3d", "nephew 3d", "nephew gameplay", "uncle sfm", "niece sfm"]
  }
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
      kvStore,
      query: "xvideos_3d_home_v5",
      page,
      terms: XV_3D_HOME_HUBS,
      maxFetchesPerCall: 4,
      fetchGapMs: 150,
      shouldStop: function() {
        return Boolean(signal && signal.aborted);
      },
      shouldRetireTerm: function(term) {
        return Boolean(deadHubs[term]);
      },
      fetchTermPage: function(term, sp) {
        var pageIndex = Math.max(0, sp - 1);
        var slug = term.slice(4);
        var targetUrl = pageIndex > 0 ? baseUrl + "/tags/" + encodeURIComponent(slug) + "/" + pageIndex + "/" : baseUrl + "/tags/" + encodeURIComponent(slug) + "/";
        return parseVideoGrid({
          url: targetUrl,
          baseUrl,
          axios,
          cheerio,
          commonHeaders,
          signal,
          kvStore,
          onNotFound: function() {
            deadHubs[term] = true;
          },
          onEmpty: function() {
            deadHubs[term] = true;
          }
        });
      }
    });
  }
  var spec = XV_3D_CAT_SPECS[filter];
  var catTerms = spec ? spec.terms : [filter.replace(/^rel_/, "") + " 3d", filter.replace(/^rel_/, "") + " sfm"];
  var catRe = spec ? spec.re : null;
  var deadCatTerms = {};
  return getPooledSearchPage({
    kvStore,
    query: "xvideos_3d_cat_v5_" + filter,
    page,
    terms: catTerms,
    maxFetchesPerCall: 6,
    fetchGapMs: 150,
    shouldStop: function() {
      return Boolean(signal && signal.aborted);
    },
    shouldRetireTerm: function(term) {
      return Boolean(deadCatTerms[term]);
    },
    fetchTermPage: function(term, sp) {
      var pageIndex = Math.max(0, sp - 1);
      var targetUrl = baseUrl + "/?k=" + encodeURIComponent(term) + "&sort=length&p=" + pageIndex;
      return parseVideoGrid({
        url: targetUrl,
        baseUrl,
        axios,
        cheerio,
        commonHeaders,
        signal,
        kvStore,
        filter3D: true,
        filterCatRe: catRe,
        onNotFound: function() {
          deadCatTerms[term] = true;
        },
        onEmpty: function() {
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
  if (signal && signal.aborted) return [];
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
    var pNum = page > 1 ? page - 1 : 0;
    var fUrl = pNum > 0 ? baseUrl + "/?k=family&sort=length&p=" + pNum : baseUrl + "/?k=family&sort=length";
    var famPosts = await parseVideoGrid({
      url: fUrl,
      baseUrl,
      axios,
      cheerio,
      commonHeaders,
      signal,
      kvStore
    });
    return dedupeAcrossPages(kvStore, "xvideos:family", famPosts, page);
  }
  if (category && category.mode === "random_feed") {
    var targetUrl = page <= 1 ? baseUrl + "/" : baseUrl + "/new/" + (page - 1) + "/";
    var homePosts = await parseVideoGrid({
      url: targetUrl,
      baseUrl,
      axios,
      cheerio,
      commonHeaders,
      signal,
      kvStore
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
    var fetchTermPage = async function(tp) {
      var pageIndex2 = Math.max(0, tp - 1);
      var batchSize = 1;
      var numBatches = Math.max(1, Math.ceil(queries.length / batchSize));
      var batchIdx = pageIndex2 % numBatches;
      var sitePage = Math.floor(pageIndex2 / numBatches);
      var startIdx = batchIdx * batchSize;
      var selected = queries.slice(startIdx, startIdx + batchSize);
      var termResults = [];
      for (var bi = 0; bi < selected.length; bi++) {
        if (signal && signal.aborted) break;
        var targetUrl2 = baseUrl + "/?k=" + encodeURIComponent(selected[bi]) + "&p=" + sitePage;
        var resGrid = await parseVideoGrid({
          url: targetUrl2,
          baseUrl,
          axios,
          cheerio,
          commonHeaders,
          signal,
          kvStore
        });
        termResults.push(resGrid);
        if (bi + 1 < selected.length && !(signal && signal.aborted)) {
          await new Promise(function(r) {
            setTimeout(r, 150);
          });
        }
      }
      if (termResults.length === 0 || termResults[0] && termResults[0].length === 0) {
        var nextIdx = (batchIdx + 1) % queries.length;
        if (nextIdx !== batchIdx && !(signal && signal.aborted)) {
          var fbUrl = baseUrl + "/?k=" + encodeURIComponent(queries[nextIdx]) + "&p=" + sitePage;
          var fbGrid = await parseVideoGrid({
            url: fbUrl,
            baseUrl,
            axios,
            cheerio,
            commonHeaders,
            signal,
            kvStore
          });
          if (fbGrid && fbGrid.length > 0) termResults.push(fbGrid);
        }
      }
      var merged = interleavePosts(termResults);
      merged.sort(function(a, b) {
        return compareTitle(a.title || "", b.title || "");
      });
      return merged;
    };
    return getPooledCategoryPage({
      kvStore,
      filter: "xvideos_v3_" + filter,
      page,
      fetchTermPage
    });
  }
  if (filter === "/family/" || filter === "/family") {
    var pNum = page > 1 ? page - 1 : 0;
    var fUrl = pNum > 0 ? baseUrl + "/?k=family&sort=length&p=" + pNum : baseUrl + "/?k=family&sort=length";
    return parseVideoGrid({
      url: fUrl,
      baseUrl,
      axios,
      cheerio,
      commonHeaders,
      signal,
      kvStore
    });
  }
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
    baseUrl,
    axios,
    cheerio,
    commonHeaders,
    signal,
    kvStore
  });
  return dedupeAcrossPages(kvStore, "xvideos:" + (filter || "homepage"), fallbackPosts, page);
};
var getPosts = async function(params) {
  var posts = await getPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(posts || []));
};
var getSearchPostsImpl = async function(params) {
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
  var rawQ = String(searchQuery || "").trim();
  if (!rawQ) return [];
  var normQuery = rawQ.toLowerCase().replace(/\s+/g, " ");
  var threeDOn = await is3DOn(kvStore);
  if (threeDOn) {
    var eff3DQ = /\bincest\b/i.test(normQuery) ? normQuery.replace(/\bincest\b/gi, "taboo").replace(/\s+/g, " ").trim() : normQuery;
    var qWords = eff3DQ.replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(function(w) {
      return w.length >= 2;
    });
    var queryFilterRe = null;
    if (qWords.length > 0) {
      var lookaheads = qWords.map(function(w) {
        var esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return "(?=.*\\b" + esc + ")";
      }).join("");
      queryFilterRe = new RegExp(lookaheads, "i");
    }
    var terms = [eff3DQ, eff3DQ + " 3d", eff3DQ + " sfm", eff3DQ + " gameplay"];
    var dead3DTerms = {};
    var plain3DEmpty = false;
    return getPooledSearchPage({
      kvStore,
      query: "xvideos_3d_v5:" + normQuery,
      page,
      terms,
      maxFetchesPerCall: 6,
      fetchGapMs: 150,
      shouldStop: function() {
        return plain3DEmpty || Boolean(signal && signal.aborted);
      },
      shouldRetireTerm: function(term) {
        return Boolean(dead3DTerms[term]);
      },
      fetchTermPage: function(term, sp) {
        var pageIndex = Math.max(0, sp - 1);
        var targetUrl = baseUrl + "/?k=" + encodeURIComponent(term) + "&sort=length&p=" + pageIndex;
        return parseVideoGrid({
          url: targetUrl,
          baseUrl,
          axios,
          cheerio,
          commonHeaders,
          signal,
          kvStore,
          filter3D: true,
          filterCatRe: queryFilterRe,
          onNotFound: function() {
            dead3DTerms[term] = true;
            if (term === eff3DQ && sp === 1) plain3DEmpty = true;
          },
          onEmpty: function() {
            dead3DTerms[term] = true;
            if (term === eff3DQ && sp === 1) plain3DEmpty = true;
          }
        });
      }
    });
  }
  var effectiveQ = /\bincest\b/i.test(rawQ) ? rawQ.replace(/\bincest\b/gi, "taboo").replace(/\s+/g, " ").trim() : rawQ;
  var hitNotFound = false;
  var fetchSitePage = function(sp) {
    var pageIndex = Math.max(0, sp - 1);
    var targetUrl = baseUrl + "/?k=" + encodeURIComponent(effectiveQ) + "&sort=length&p=" + pageIndex;
    return parseVideoGrid({
      url: targetUrl,
      baseUrl,
      axios,
      cheerio,
      commonHeaders,
      signal,
      kvStore,
      onNotFound: function() {
        hitNotFound = true;
      }
    });
  };
  return getPooledSearchPage({
    kvStore,
    query: "xvideos_v3:" + normQuery,
    page,
    fetchSitePage,
    shouldStop: function() {
      return hitNotFound || Boolean(signal && signal.aborted);
    }
  });
};
var getSearchPosts = async function(params) {
  var posts = await getSearchPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(posts || []));
};
