import config from "./categories.config.json";
import { fnv1aHex, safeKvKey } from "./http";

// ---------------------------------------------------------------------------
// 3D-only mode ("3D content only" toggle in the provider settings).
//
// What it does, in the user's words: when the toggle is ON, the 9
// categories stay exactly the same, but every category shows only 3D /
// animation content. Nothing is skipped: the pool is built by searching
// EVERY keyword below on the site, on both providers. Videos under 2
// minutes are excluded. No video ever appears twice.
//
// How it works (three steps, in this order):
//   1. COLLECT (sweep): search each keyword on the site and collect the
//      results. The SITE does the matching — its search already looks
//      through titles, tags, descriptions and uploader names, which is
//      exactly "anywhere under that content". Matching keywords in our
//      own code would be far weaker: the cards getPosts returns only
//      carry a title and a picture, no tags.
//   2. FILTER: drop duplicates (same video found by several keywords)
//      and drop videos under 2 minutes (duration is on the card).
//   3. ARRANGE (bucketize): sort every collected video into the 9
//      categories by matching its title against that category's own
//      search terms (the same terms the category already uses). A video
//      can sit in several categories at once — that is how the normal
//      multi-query categories already behave. Videos matching no
//      category still show up on Homepage: nothing is ever dropped.
//
// Speed: the sweep runs ONCE and the buckets are cached in kvStore for
// 1 hour, so after the first 3D load every category is instant. While
// the toggle is OFF, getPosts warms the same cache in the background
// (fire-and-forget, at most once an hour), so turning the toggle on
// feels instant. If the sweep ever fails (network down, site 429),
// 3D mode falls back to the normal feed instead of a black screen.
//
// Keyword order is the arrangement: Tier 1 (true 3D) first, then the
// user's own words (vfx/sfx/fx), then animation/cartoon. A few keywords
// are imprecise — "blender" also matches kitchen blenders, "vfx" on
// XVideos returns 2 live-action clips — but they sit late in the order
// and the per-bucket caps keep them from crowding out real 3D.
// ---------------------------------------------------------------------------

var THREE_D_TOGGLE_KEY = "only3D";
var THREE_D_CACHE_KEY = "threeDCacheV1";
var THREE_D_WARM_KEY = "threeDWarmV1";
var THREE_D_TTL_MS = 3600000; // 1 hour, same as the base-URL cache
var THREE_D_WARM_INTERVAL_MS = 3600000; // warm at most once an hour
var THREE_D_PAGE_SIZE = 60; // same cap as the normal multi-query merge
// NO caps (user, 2026-11-18): the 3D pool holds everything the sweep
// finds, and every category bucket holds every matching video —
// results run till the last finding, with no prior cap. Storage is
// chunked (see readChunkedPool/writeChunkedPool), so the kvStore 1 MB
// per-value limit is not a cap either. The sweep itself only looks at
// first pages per keyword/term (to stay fast in the background), so
// the pool's size is bounded by what the sites' top results hold —
// that is the sites' content, not an artificial cap.
var THREE_D_WAVE_SIZE = 3; // stays within Vega v6's 4-thread ProviderHttpModule pool
var THREE_D_WAVE_GAP_MS = 400; // pause between waves

// ---------------------------------------------------------------------------
// Category pool cache — maximum content, nothing skipped (user, 2026-11-18).
//
// The problem it fixes: the old multi_query fetched page N of every
// search term, merged them (~450 videos for a big category), sorted,
// and returned only the first 60. The other ~390 videos of that
// term-page were silently dropped and NEVER appeared on any app page —
// page N+1 fetches a different term-page entirely. So ~87% of each
// term-page was hidden. That is the single biggest content loss in the
// normal feed, and it is what "nothing to skip and miss" means.
//
// The fix: keep the FULL merged pool for a term-page in kvStore (which
// survives sandbox re-evaluation; module memory does not) and serve it
// in 60-video slices across consecutive app pages, so every video is
// eventually shown. A small manifest records each term-page's pool size
// so an app page number maps to the right term-page + offset. Pools
// expire after 1 hour. If kvStore is unavailable the helper falls back
// to the old behaviour (first 60 of the fetched term-page) instead of
// breaking the feed.
// ---------------------------------------------------------------------------
var CAT_POOL_META_KEY = "catPoolMetaV1";
var CAT_POOL_KEY = "catPoolV1";
var CAT_POOL_TTL_MS = 3600000; // 1 hour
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

// CHUNKED POOL STORAGE (user, 2026-11-18: no cap anywhere).
// The Vega sandbox kvStore caps EACH value at 1 MB, so one pool entry
// can only hold ~3000 posts. A search or 3D pool with more videos
// than that could never be stored whole — that was the hidden cap.
// Chunked storage splits a pool into 500-post chunks (~150 KB each,
// safely under 1 MB) under <baseKey>:c0, <baseKey>:c1, ... and keeps
// the small metadata (fetchedPages, page map, buckets, expiry) in the
// base key itself. There is NO size cap on the pool anymore: it grows
// until the site genuinely runs out of results. Load reads the meta
// then every chunk and concatenates; save rewrites the chunks and
// the meta. A failed write just means the next call re-fetches —
// never a broken feed.
var POOL_CHUNK_SIZE = 400;
var POOL_CHUNK_MAX_BYTES = 750000; // safely below Vega v6's 1 MB kvStore limit

function safePageNum(value) {
  var n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

function chunkKeyFor(baseKey, gen, index) {
  return gen ? baseKey + ":g" + gen + ":c" + index : baseKey + ":c" + index;
}

async function readChunkedPool(kvStore, baseKey) {
  var meta = await kvGetJson(kvStore, baseKey);
  if (!meta || typeof meta !== "object") return null;
  var chunkCount = typeof meta.chunkCount === "number" ? meta.chunkCount : 0;
  var gen = typeof meta.gen === "string" ? meta.gen : "";
  var posts = [];
  for (var i = 0; i < chunkCount; i++) {
    var chunk = await kvGetJson(kvStore, chunkKeyFor(baseKey, gen, i));
    // Treat any missing chunk as a cache miss rather than shifting offsets.
    if (!chunk || !Array.isArray(chunk.posts)) return null;
    for (var j = 0; j < chunk.posts.length; j++) {
      posts.push(chunk.posts[j]);
    }
  }
  return { meta: meta, posts: posts };
}

async function writeChunkedPool(kvStore, baseKey, posts, meta) {
  var prevMeta = await kvGetJson(kvStore, baseKey);
  var newGen = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  // Split by both count and UTF-8 JSON byte budget so chunks never exceed 1 MB.
  var chunks = [];
  var current = [];
  var currentBytes = 12;
  for (var p = 0; p < posts.length; p++) {
    var item = posts[p];
    var itemBytes = 0;
    try {
      itemBytes = JSON.stringify(item).length + 2;
    } catch (e) {
      continue;
    }
    if (current.length > 0 && (current.length >= POOL_CHUNK_SIZE || currentBytes + itemBytes > POOL_CHUNK_MAX_BYTES)) {
      chunks.push(current);
      current = [];
      currentBytes = 12;
    }
    current.push(item);
    currentBytes += itemBytes;
  }
  if (current.length > 0) chunks.push(current);

  for (var i = 0; i < chunks.length; i++) {
    var ok = await kvSetJson(kvStore, chunkKeyFor(baseKey, newGen, i), { posts: chunks[i] });
    if (!ok) return false;
  }
  var fullMeta = {};
  for (var k in meta) {
    if (Object.prototype.hasOwnProperty.call(meta, k)) fullMeta[k] = meta[k];
  }
  fullMeta.gen = newGen;
  fullMeta.chunkCount = chunks.length;
  var metaOk = await kvSetJson(kvStore, baseKey, fullMeta);
  if (metaOk && prevMeta && typeof prevMeta.chunkCount === "number" && typeof kvStore.delete === "function") {
    var oldGen = typeof prevMeta.gen === "string" ? prevMeta.gen : "";
    for (var oldIdx = 0; oldIdx < prevMeta.chunkCount; oldIdx++) {
      try {
        await kvStore.delete(chunkKeyFor(baseKey, oldGen, oldIdx));
      } catch (e) {}
    }
  }
  return metaOk;
}

async function getPoolForTermPage(kvStore, filter, tp, fetchTermPage) {
  var now = Date.now();
  var poolKey = safeKvKey(CAT_POOL_KEY + ":", filter + ":" + tp, 190);
  var metaKey = safeKvKey(CAT_POOL_META_KEY + ":", filter, 190);
  var cached = await readChunkedPool(kvStore, poolKey);
  if (
    cached &&
    cached.meta &&
    cached.meta.tp === tp &&
    Array.isArray(cached.posts) &&
    cached.meta.ts &&
    now - cached.meta.ts < CAT_POOL_TTL_MS
  ) {
    return cached.posts;
  }
  var rawPosts = (await fetchTermPage(tp)) || [];
  if (rawPosts.length === 0) {
    return [];
  }
  var meta = await kvGetJson(kvStore, metaKey);
  var freshMeta = meta && meta.ts && now - meta.ts <= CAT_POOL_TTL_MS;
  var sizes = freshMeta && Array.isArray(meta.sizes) ? meta.sizes.slice() : [];
  var seenHashes = tp > 1 && freshMeta && Array.isArray(meta.seenHashes) ? meta.seenHashes.slice() : [];
  var seenMap = Object.create(null);
  for (var si = 0; si < seenHashes.length; si++) {
    seenMap[seenHashes[si]] = true;
  }
  var posts = [];
  for (var pi = 0; pi < rawPosts.length; pi++) {
    var p = rawPosts[pi];
    if (!p || !p.link) continue;
    var k = normalizeLink(p.link);
    if (!k) continue;
    var kh = fnv1aHex(k);
    if (seenMap[kh]) continue;
    seenMap[kh] = true;
    seenHashes.push(kh);
    posts.push(p);
  }
  if (seenHashes.length > 5000) {
    seenHashes = seenHashes.slice(-5000);
  }
  while (sizes.length < tp) sizes.push(0);
  sizes[tp - 1] = posts.length;
  // Write chunked data FIRST, then update meta ONLY if the data write succeeded.
  var wrotePool = await writeChunkedPool(kvStore, poolKey, posts, {
    tp: tp,
    ts: now,
  });
  if (wrotePool) {
    await kvSetJson(kvStore, metaKey, {
      sizes: sizes,
      seenHashes: seenHashes,
      ts: now,
    });
  }
  return posts;
}

export async function getPooledCategoryPage(opts) {
  var kvStore = opts.kvStore;
  var filter = opts.filter;
  var page = safePageNum(opts.page);
  var fetchTermPage = opts.fetchTermPage;
  var minDuration = typeof opts.minDuration === "number" ? opts.minDuration : 120;
  var PAGE = CAT_POOL_PAGE_SIZE;
  var globalStart = (page - 1) * PAGE;
  var now = Date.now();
  try {
    var metaKey = safeKvKey(CAT_POOL_META_KEY + ":", filter, 190);
    var meta = await kvGetJson(kvStore, metaKey);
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
      for (var k = 0; k < take.length; k++) {
        var item = take[k];
        if (!item) continue;
        if (minDuration > 0) {
          var d = parsePostDurationSeconds(item);
          if (d > 0 && d < minDuration) continue;
        }
        result.push(item);
      }
      remaining = PAGE - result.length;
      curOffset += take.length;
      if (curOffset >= pool.length) {
        curTp++;
        curOffset = 0;
      } else {
        break;
      }
    }
    return result;
  } catch (e) {
    var fallback = (await fetchTermPage(Math.max(1, page))) || [];
    var out = minDuration > 0
      ? fallback.filter(function (p) {
          if (!p) return false;
          var d = parsePostDurationSeconds(p);
          return d === 0 || d >= minDuration;
        })
      : fallback;
    return out.slice(0, PAGE);
  }
}

// ---- Search pool cache (user, 2026-11-18: "only page 1 search results
// are shown") ----
// ROOT CAUSE (proven live 2026-11-18): in 3D mode, getSearchPosts built
// its result from poolTitleSearch + poolCategorySearch, which return the
// SAME full set of matching pool videos on every app page, then sliced
// it to the first 60 — so app pages 1, 2 and 3 were the same videos
// (XVideos "sister": 174 posts across 3 pages but only 72 unique, 102
// dupes; Rule34Video "sister": 111 posts but only 37 unique, 74 dupes).
// The user scrolled and kept seeing page 1 again.
// FIX: a search is now a POOL, like the category pool above. One kvStore
// entry per normalized query holds every video fetched so far (3D pool
// matches first, then site search pages in the site's own order,
// deduped), and each app page serves a different 60-video slice of it.
// Site pages are fetched LAZILY — only as many as the requested slice
// needs — so a search for a rare keyword stays fast, and scrolling
// deeper keeps fetching further site pages until the site runs out or
// the pool-size cap (2000 videos, ~33 app pages) is hit. Nothing is
// ever shown twice, and every site page is eventually reachable.
// kvStore trouble falls back to the old behaviour (just the requested
// site page) instead of breaking the search.
var SEARCH_POOL_KEY = "searchPoolV1";
var SEARCH_POOL_TTL_MS = 3600000; // 1 hour
var SEARCH_POOL_PAGE_SIZE = 60;
// NO pool-size cap (user, 2026-11-18): a search must show results
// till the very last finding, with no prior cap. The pool is stored
// CHUNKED (see readChunkedPool/writeChunkedPool above) so it is not
// bounded by the kvStore 1 MB per-value limit — it grows until the
// site genuinely runs out of results. The phone's own memory is not
// the limit; the old single-entry 1 MB cap was.

// opts: { kvStore, query, page, fetchSitePage, extraPosts }
// query is the NORMALIZED search string (lowercase, single spaces) and
// is the pool's key. fetchSitePage(sp) returns the parsed posts for
// site search page sp (1-based), already filtered for the current mode
// (3D intersection included). extraPosts are the 3D pool matches for
// the query (same on every call); [] in normal mode.
export async function getPooledSearchPage(opts) {
  var kvStore = opts.kvStore;
  var query = opts.query || "";
  var page = safePageNum(opts.page);
  var minDuration = typeof opts.minDuration === "number" ? opts.minDuration : 120;
  var fetchSitePage = opts.fetchSitePage;
  var fetchTermPage = opts.fetchTermPage;
  var shouldStop = opts.shouldStop;
  var shouldRetireTerm = opts.shouldRetireTerm;
  var terms = opts.terms;
  var maxFetchesPerCall =
    typeof opts.maxFetchesPerCall === "number" && opts.maxFetchesPerCall > 0
      ? Math.floor(opts.maxFetchesPerCall)
      : 0;
  var fetchGapMs =
    typeof opts.fetchGapMs === "number" && opts.fetchGapMs > 0
      ? Math.floor(opts.fetchGapMs)
      : 0;
  var extraPosts = opts.extraPosts || [];
  var PAGE = SEARCH_POOL_PAGE_SIZE;
  var now = Date.now();
  var key = safeKvKey(SEARCH_POOL_KEY + ":", query, 190);
  try {
    // Chunked load: the meta (fetchedPages, curTermIdx, curTermPage, page map, ts) lives in
    // the base key; the posts live in 500-post chunks under it.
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
    if (
      loaded &&
      loaded.meta &&
      loaded.meta.ts &&
      now - loaded.meta.ts < SEARCH_POOL_TTL_MS &&
      Array.isArray(loaded.posts) &&
      (!useTerms || loaded.meta.rr === 1)
    ) {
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
    // 3D pool matches go first (verified 3D, most relevant in 3D mode)
    // and are merged on every call — dedupe keeps them to one copy.
    if (extraPosts.length > 0) {
      pool = dedupePosts(extraPosts.concat(pool));
    }
    // Fetch more site pages until the pool covers the requested slice.
    // There is NO premature cut-off: pagination continues until the site genuinely
    // runs out of results (empty response repeated with retry).
    // When maxFetchesPerCall is set, cap HTTP calls per scroll and start each new
    // page at nextStart so partial pages stay gapless and lossless across scrolls.
    var pageStarts = cached && cached.pageStarts ? cached.pageStarts : {};
    var pageEnds = cached && cached.pageEnds ? cached.pageEnds : {};
    var isFirstServe =
      pageStarts[page] === undefined || pageStarts[page] === null;
    var reqStart = isFirstServe
      ? (maxFetchesPerCall > 0 ? nextStart : (page - 1) * PAGE)
      : pageStarts[page];
    var wantEnd = isFirstServe
      ? (maxFetchesPerCall > 0 ? reqStart + PAGE : Math.max(page * PAGE, nextStart + PAGE))
      : (pageEnds[page] !== undefined && pageEnds[page] !== null ? pageEnds[page] : reqStart + PAGE);
    var fetchesThisCall = 0;
    var hadTransientError = false;
    if (useTerms) {
      var nTerms = terms.length;
      if (!termPages || termPages.length !== nTerms) {
        termPages = []; termEmpty = []; termDup = []; termDone = [];
        for (var ti = 0; ti < nTerms; ti++) {
          termPages.push(1);
          termEmpty.push(0);
          termDup.push(0);
          termDone.push(false);
        }
        curTermIdx = 0;
      }
      var emptyTermStreak = 0;
      var retryGap = Math.max(400, fetchGapMs || 0);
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
            await new Promise(function (r) { setTimeout(r, fetchGapMs); });
          } catch (e) {}
          if (typeof shouldStop === "function" && shouldStop()) break;
        }
        var currentTerm = terms[activeIdx];
        var reqPage = termPages[activeIdx];
        var pagePosts = [];
        var fetchErrored = false;
        fetchesThisCall++;
        try {
          var rawRes = await fetchTermPage(currentTerm, reqPage);
          if (rawRes === null) {
            fetchErrored = true;
            pagePosts = [];
          } else {
            pagePosts = rawRes || [];
          }
        } catch (e) {
          fetchErrored = true;
          pagePosts = [];
        }
        var retireNow =
          !fetchErrored &&
          pagePosts.length === 0 &&
          typeof shouldRetireTerm === "function" &&
          shouldRetireTerm(currentTerm, reqPage);
        if (
          pagePosts.length === 0 &&
          !retireNow &&
          !(typeof shouldStop === "function" && shouldStop()) &&
          !(maxFetchesPerCall > 0 && fetchesThisCall >= maxFetchesPerCall)
        ) {
          fetchesThisCall++;
          try {
            await new Promise(function (r) { setTimeout(r, retryGap); });
            var rawRetry = await fetchTermPage(currentTerm, reqPage);
            if (rawRetry === null) {
              fetchErrored = true;
              pagePosts = [];
            } else {
              fetchErrored = false;
              pagePosts = rawRetry || [];
            }
          } catch (e) {
            fetchErrored = true;
            pagePosts = [];
          }
          retireNow =
            !fetchErrored &&
            pagePosts.length === 0 &&
            typeof shouldRetireTerm === "function" &&
            shouldRetireTerm(currentTerm, reqPage);
        }
        if (typeof shouldStop === "function" && shouldStop()) break;
        // On transient error, advance round-robin to next term WITHOUT retiring this term.
        if (fetchErrored && pagePosts.length === 0) {
          hadTransientError = true;
          curTermIdx = (activeIdx + 1) % nTerms;
          emptyTermStreak++;
          if (pool.length === 0 && emptyTermStreak >= 4) break;
          continue;
        }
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
        var siteErrored = false;
        try {
          var rawSiteRes = await fetchSitePage(sp);
          if (rawSiteRes === null) {
            siteErrored = true;
            pagePosts = [];
          } else {
            pagePosts = rawSiteRes || [];
          }
        } catch (e) {
          siteErrored = true;
          pagePosts = [];
        }
        if (pagePosts.length === 0 && !(typeof shouldStop === "function" && shouldStop())) {
          try {
            await new Promise(function (r) { setTimeout(r, 400); });
            var rawSiteRetry = await fetchSitePage(sp);
            if (rawSiteRetry === null) {
              siteErrored = true;
              pagePosts = [];
            } else {
              siteErrored = false;
              pagePosts = rawSiteRetry || [];
            }
          } catch (e) {
            siteErrored = true;
            pagePosts = [];
          }
        }
        if (typeof shouldStop === "function" && shouldStop()) break;
        if (siteErrored && pagePosts.length === 0) {
          hadTransientError = true;
          break;
        }
        fetchedPages = sp;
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
    // Serve the slice.
    var start;
    var end;
    if (isFirstServe) {
      start = reqStart;
      end = start + PAGE;
      pageStarts[page] = start;
    } else {
      start = pageStarts[page];
      end = pageEnds[page] !== undefined && pageEnds[page] !== null
        ? pageEnds[page]
        : start + PAGE;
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
    // Never cache an empty result caused by transient errors for 1 hour.
    if (pool.length > 0 || !hadTransientError) {
      await writeChunkedPool(kvStore, key, pool, {
        rr: useTerms ? 1 : 0,
        fetchedPages: fetchedPages,
        curTermIdx: curTermIdx,
        curTermPage: curTermPage,
        termPages: termPages,
        termEmpty: termEmpty,
        termDup: termDup,
        termDone: termDone,
        nextStart: nextStart,
        pageStarts: pageStarts,
        pageEnds: pageEnds,
        ts: now,
      });
    }
    return minDuration > 0 ? keepLongEnough(slice) : slice.filter(Boolean);
  } catch (e) {
    if (typeof fetchSitePage === "function") {
      var fallback = (await fetchSitePage(page)) || [];
      return fallback.slice(0, PAGE);
    }
    return [];
  }
}

// Every keyword the user named is kept — nothing is skipped.
// Search and sweep cover: 3d, animation, gameplay, walkthrough, cg, cgi, sfm, mmd,
// blender, daz3d, vfx, sfx, fx, 3d animation, 3d cartoon, 3d hentai, cartoon.
export var THREE_D_KEYWORDS = [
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
  { kw: "cartoon", tier: 3 },
];

export var THREE_D_KEYWORD_STRINGS = THREE_D_KEYWORDS.map(function (k) {
  return k.kw;
});

function sleep(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

// The toggle is a provider setting (type "toggle" in settings.ts). The
// app stores it JSON-encoded in kvStore, and kvGet JSON-parses on read,
// so the value arrives as a real boolean — but accept the string forms
// too, in case another app version stores it differently. Missing key
// (never opened settings) means OFF.
export const is3DOn = async function (kvStore) {
  if (!kvStore || typeof kvStore.get !== "function") return false;
  try {
    var raw = await kvStore.get(THREE_D_TOGGLE_KEY);
    return raw === true || raw === 1 || raw === "true" || raw === "1";
  } catch (e) {
    return false;
  }
};

// Canonical link for dedup: same video found by several keywords must
// collapse to one entry. Strip tracking query/fragment, trailing slash,
// and lowercase the host (XVideos/R34 links are stable otherwise).
export function normalizeLink(link) {
  if (!link || typeof link !== "string") return "";
  try {
    var u = new URL(link);
    var path = u.pathname.replace(/\/+$/, "");
    // Keep the query string: PornHub's video identity lives in it
    // (/view_video.php?viewkey=XXXX — the path alone is identical
    // for every video, so dropping the query collapsed all PornHub
    // videos into one dedupe key). XVideos/Rule34Video carry the ID
    // in the path and rarely have a query, so including it is harmless
    // there.
    return (u.protocol + "//" + u.host.toLowerCase() + path + u.search).toLowerCase();
  } catch (e) {
    // Malformed URL: keep the query (it may carry the video ID, as
    // with PornHub's ?viewkey=) and drop only the fragment.
    return String(link).split("#")[0].replace(/\/+$/, "").toLowerCase();
  }
}

// Lowercase, punctuation -> space, collapse whitespace. Both titles and
// match terms go through this, so "Step-Sister", "step_sister" and
// "STEP SISTER" all become "step sister".
export function normalizeText(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Phrase match with word boundaries on normalized text: "sis" matches
// "my sis and me" but not "sissy"; "big sister" matches the phrase.
// BUG FIX (2026-11-18, found by live verification): the end-match used
// to compare lastIndexOf(...) directly with the expected position —
// but lastIndexOf returns -1 when absent, and the expected position is
// ALSO -1 when the term is exactly as long as the title, so every
// same-length title falsely matched ("MMD BB" matched "sister",
// "mother", "father", "family"...). The -1 guard below is load-bearing.
function phraseIn(haystackNorm, termNorm) {
  if (!termNorm) return false;
  if (haystackNorm === termNorm) return true;
  if (haystackNorm.indexOf(termNorm + " ") === 0) return true;
  var endIdx = haystackNorm.lastIndexOf(" " + termNorm);
  if (endIdx !== -1 && endIdx === haystackNorm.length - termNorm.length - 1) return true;
  return haystackNorm.indexOf(" " + termNorm + " ") !== -1;
}

// Each category's match terms are its own search terms from
// categories.config.json (XV queries with "+" as space, R34 tags with
// "_" as space) — the category's definition, reused, not re-invented.
// Family has no terms in the config (it is a plain "family" search),
// so it gets explicit terms here. xvPrimary / r34Primary are the
// category's FIRST search term per site: the sweep fetches that one
// plain category search and intersects it with the pool (Phase 2) —
// the site's own index is the ground truth for what belongs in a
// category, and titles alone are too terse on Rule34Video (its 3D
// titles are often just "3D compilation" with the relation only in
// the tags, which cards never carry).
function buildCategoryTerms() {
  var out = [];
  var categories = (config && config.categories) || [];
  for (var i = 0; i < categories.length; i++) {
    var c = categories[i];
    var terms = [];
    var seen = {};
    var push = function (t) {
      var n = normalizeText(String(t).replace(/\+/g, " "));
      if (n && !seen[n]) {
        seen[n] = true;
        terms.push(n);
      }
      // Plural form of the last word ("mom" -> "moms", "daddy" ->
      // "daddies", "step sister" -> "step sisters"): titles use
      // plurals constantly ("Team RWBY sucking off their Moms"), and
      // word-boundary matching treats "moms" as a different word
      // from "mom", so without the plural the video is missed.
      // Words already ending in "s" ("sis", "stepsis") are skipped.
      var words = n ? n.split(" ") : [];
      if (words.length > 0) {
        var last = words[words.length - 1];
        var plural = null;
        if (last.length >= 3 && last.charAt(last.length - 1) !== "s") {
          if (
            last.charAt(last.length - 1) === "y" &&
            last.length >= 2 &&
            "aeiou".indexOf(last.charAt(last.length - 2)) === -1
          ) {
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
    // The site's own concept tags: "milf" is how Rule34Video tags a
    // mom video (its tag lists carry character names + "milf", almost
    // never a literal "mom"), and "incest"/"family" are the umbrella
    // tags that mark a video as relation content at all.
    if (c.filter === "rel_mom") {
      push("milf");
    }
    if (c.filter === "incest") {
      push("incest");
      push("family");
      push("stepfamily");
      push("step family");
    }
    // The abbreviated forms the user named (bigsis, stepsis, ...):
    // titles use them constantly, and word-boundary matching treats
    // "bigsis" as a different word from "big sister", so each form
    // needs its own term.
    if (c.filter === "rel_sister") {
      push("bigsis");
      push("big sis");
      push("lilsis");
      push("lil sis");
      push("little sis");
      push("step sis");
      // Cousin (user, 2026-11-18): cousin videos belong to Sister —
      // "cousin", "cousin sis", "cousin sister", "cousin stepsis",
      // "cousin step sister". The bare word "cousin" is a Sister
      // term; the cousin rule in matchesRelationWords stops a
      // "cousin brother" video landing in Sister as well.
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
    var xvPrimary =
      c.filter === "family"
        ? "family"
        : (c.xvideosQueries && c.xvideosQueries[0]) || "";
    var r34Primary =
      c.filter === "family"
        ? "family"
        : (c.rule34Tags && c.rule34Tags[0]) || "";
    out.push({
      filter: c.filter,
      title: c.title,
      terms: terms,
      xvPrimary: String(xvPrimary).replace(/\+/g, " "),
      r34Primary: String(r34Primary),
    });
  }
  return out;
}

var CATEGORY_TERMS = buildCategoryTerms();

// First search term of a category on one site ("xvideos" or
// "rule34video"), for the Phase 2 category intersection. "" for
// Homepage (the pool itself) and for categories with no terms.
export function primaryTermFor(filter, site) {
  for (var i = 0; i < CATEGORY_TERMS.length; i++) {
    if (CATEGORY_TERMS[i].filter !== filter) continue;
    if (site === "xvideos") return CATEGORY_TERMS[i].xvPrimary || "";
    return CATEGORY_TERMS[i].r34Primary || "";
  }
  return "";
}

export function isKnown3DFilter(filter) {
  for (var i = 0; i < CATEGORY_TERMS.length; i++) {
    if (CATEGORY_TERMS[i].filter === filter) return true;
  }
  return false;
}

// Cousin rule (user, 2026-11-18): the bare word "cousin" belongs to
// Sister, but a cousin phrase naming another relation ("cousin
// brother", "cousin bro", "cousin dad", "cousin mom", ...) belongs to
// THAT relation — a "cousin brother" video must not also land in
// Sister just because it contains the word "cousin". These phrases
// are the ones that disambiguate a bare "cousin" match.
var COUSIN_OTHER_PHRASES = [
  "cousin brother", "cousin bro", "cousin stepbrother",
  "cousin step brother", "cousin stepbro", "cousin step bro",
  "cousin dad", "cousin father", "cousin stepdad",
  "cousin stepfather", "cousin daddy",
  "cousin mom", "cousin mother", "cousin stepmom", "cousin stepmother",
  "cousin daughter", "cousin stepdaughter",
  "cousin aunt", "cousin auntie", "cousin aunty", "cousin stepaunt",
  "cousin uncle", "cousin nephew", "cousin niece", "cousin son",
];

export function hasCousinOtherPhrase(text) {
  var norm = normalizeText(text);
  if (!norm) return false;
  for (var i = 0; i < COUSIN_OTHER_PHRASES.length; i++) {
    if (phraseIn(norm, COUSIN_OTHER_PHRASES[i])) return true;
  }
  return false;
}

// Word-boundary match of a free-text string against a category's word
// list, with the cousin rule applied: when the filter is Sister and
// the text names a cousin of another relation, the bare word "cousin"
// does not count for Sister. Shared by the engine and by
// Rule34Video's own word lists (posts.ts imports it), so the rule is
// identical on both sites.
export function matchesRelationWords(text, words, filter) {
  var norm = normalizeText(text);
  if (!norm) return false;
  var skipBareCousin = filter === "rel_sister" && hasCousinOtherPhrase(norm);
  for (var i = 0; i < words.length; i++) {
    var term = normalizeText(words[i]);
    if (!term) continue;
    if (skipBareCousin && term === "cousin") continue;
    if (phraseIn(norm, term)) return true;
  }
  return false;
}

// Search terms for one category on one site, for the Phase 2 combined
// searches ("<term> 3d" / "<term> sfm"). The user wants each category
// searched by MULTIPLE similar words, not just the first one — so
// this returns the first `maxN` terms of the category's own list
// (reordered in the config so the most distinct terms come first:
// the plain word, the step- form, then the cousin form). Default 3:
// more terms mostly re-find the same videos, and each extra term
// costs a site search in the sweep.
export function searchTermsFor(filter, site, maxN) {
  var n = maxN || 3;
  var categories = (config && config.categories) || [];
  for (var i = 0; i < categories.length; i++) {
    var c = categories[i];
    if (c.filter !== filter) continue;
    var raw = site === "xvideos" ? c.xvideosQueries || [] : c.rule34Tags || [];
    var out = [];
    var seen = {};
    for (var j = 0; j < raw.length && out.length < n; j++) {
      var t = String(raw[j] || "").replace(/\+/g, " ").trim();
      if (!t) continue;
      var key = t.toLowerCase();
      if (seen[key]) continue;
      seen[key] = true;
      out.push(t);
    }
    return out;
  }
  return [];
}

function titleMatchesTerms(title, terms, filter) {
  var norm = normalizeText(title);
  if (!norm) return false;
  var skipBareCousin = filter === "rel_sister" && hasCousinOtherPhrase(norm);
  for (var i = 0; i < terms.length; i++) {
    var term = terms[i];
    if (skipBareCousin && term === "cousin") continue;
    if (phraseIn(norm, term)) return true;
  }
  return false;
}

// Does this title name this category? (Used by the R34 Phase 2
// filter and by search mode.)
export function matchesCategory(title, filter) {
  for (var i = 0; i < CATEGORY_TERMS.length; i++) {
    if (CATEGORY_TERMS[i].filter !== filter) continue;
    return titleMatchesTerms(title, CATEGORY_TERMS[i].terms, filter);
  }
  return false;
}

// Which relation categories does this video belong to, from its title
// and/or its tag text? Returns an array of filters (never Homepage).
// The user's rule, implemented directly: a relation word (sister,
// bigsis, stepsis, mom, milf, cousin, cousin brother, ...) in the
// name or the tags puts the video in that category, and an
// incest/family tag marks it as relation content — so a video whose
// tags say "incest" and whose title says "sister" is a Sister video,
// and a video with an incest/family tag but no specific relation word
// belongs to Incest. A video matching nothing returns [] (it stays
// on Homepage).
export function classifyRelation(title, tagText) {
  var out = [];
  for (var i = 0; i < CATEGORY_TERMS.length; i++) {
    var cat = CATEGORY_TERMS[i];
    if (cat.filter === "homepage") continue;
    if (cat.terms.length === 0) continue;
    if (
      matchesRelationWords(title, cat.terms, cat.filter) ||
      matchesRelationWords(tagText, cat.terms, cat.filter)
    ) {
      out.push(cat.filter);
    }
  }
  return out;
}

// Keep only what the card can carry. The bucket cache stores the pool
// once plus per-category index lists, so a video in three categories is
// stored once, not three times (kvStore values are capped at 1 MB).
function leanPost(post) {
  return {
    title: post.title || "",
    link: post.link || "",
    image: post.image || "",
    tag: post.tag,
    cornerTag: post.cornerTag,
    _dur: post._dur || 0,
  };
}

export function dedupePosts(posts) {
  if (!Array.isArray(posts)) return [];
  var seen = Object.create(null);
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

export async function dedupeAcrossPages(kvStore, key, posts, page) {
  var clean = dedupePosts(posts || []);
  if (!kvStore || typeof kvStore.get !== "function" || typeof kvStore.set !== "function") {
    return clean;
  }
  var pNum = safePageNum(page);
  var storeKey = safeKvKey("seenPageLinksV1:", String(key || "").trim().toLowerCase(), 210);
  var now = Date.now();
  try {
    if (pNum === 1) {
      // Do not wipe saved page-1 history when page 1 returned empty (e.g. challenge/error).
      if (clean.length > 0) {
        var hashes1 = clean
          .map(function (x) { return normalizeLink(x.link); })
          .filter(Boolean)
          .map(fnv1aHex);
        await kvSetJson(kvStore, storeKey, { hashes: hashes1.slice(-5000), ts: now });
      }
      return clean;
    }
    var saved = await kvGetJson(kvStore, storeKey);
    var prevHashes = saved && Array.isArray(saved.hashes) && saved.ts && now - saved.ts < CAT_POOL_TTL_MS
      ? saved.hashes
      : [];
    var seenMap = Object.create(null);
    for (var i = 0; i < prevHashes.length; i++) {
      seenMap[prevHashes[i]] = true;
    }
    var fresh = [];
    var newHashes = prevHashes.slice();
    for (var j = 0; j < clean.length; j++) {
      var item = clean[j];
      var k = normalizeLink(item.link);
      if (!k) continue;
      var kh = fnv1aHex(k);
      if (seenMap[kh]) continue;
      seenMap[kh] = true;
      newHashes.push(kh);
      fresh.push(item);
    }
    if (fresh.length > 0) {
      await kvSetJson(kvStore, storeKey, { hashes: newHashes.slice(-5000), ts: now });
    }
    return fresh;
  } catch (e) {
    return clean;
  }
}

function parsePostDurationSeconds(p) {
  if (!p) return 0;
  if (typeof p._dur === "number" && p._dur > 0) return p._dur;
  var text = [p.tag, p.cornerTag].filter(Boolean).join(" ");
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
  var h = text.match(/(\d+)\s*(?:h|hr|hrs|hour|hours)\b/i);
  var m = text.match(/(\d+)\s*min/i);
  var s = text.match(/(\d+)\s*sec/i);
  if (h) total += parseInt(h[1], 10) * 3600;
  if (m) total += parseInt(m[1], 10) * 60;
  if (s) total += parseInt(s[1], 10);
  return total;
}

export function keepLongEnough(posts) {
  return (Array.isArray(posts) ? posts : []).filter(function (p) {
    if (!p) return false;
    var d = parsePostDurationSeconds(p);
    return d === 0 || d >= 120;
  });
}

// Sort the pool into the 10 categories. Returns { pool, buckets } where
// buckets[filter] is an array of pool indices (NO cap — every matching
// video is kept, user 2026-11-18). Homepage is the whole pool; a video
// matching no category still lives on Homepage, so nothing collected
// is ever lost.
//
// A bucket has two sources, unioned: (1) title matching against the
// category's own terms, and (2) categoryHits — the per-category
// combined-search hits ("<category> 3d" / "<category> sfm") from
// Phase 2 of the sweep. Source (2) is what makes the categories
// work at all: the generic pool is almost all compilations, and its
// titles rarely name the relation (Rule34Video titles almost never
// do — the relation lives in the tags, which cards never carry).
export function bucketize(pool, categoryHits) {
  var buckets = Object.create(null);
  var bucketSets = Object.create(null);
  for (var i = 0; i < CATEGORY_TERMS.length; i++) {
    buckets[CATEGORY_TERMS[i].filter] = [];
    bucketSets[CATEGORY_TERMS[i].filter] = Object.create(null);
  }
  var poolKeys = Object.create(null);
  for (var p = 0; p < pool.length; p++) {
    poolKeys[normalizeLink(pool[p].link)] = p;
  }
  if (categoryHits) {
    for (var f in categoryHits) {
      if (!Object.prototype.hasOwnProperty.call(categoryHits, f) || !buckets[f]) continue;
      var hits = categoryHits[f] || [];
      for (var h = 0; h < hits.length; h++) {
        var idx = poolKeys[normalizeLink(hits[h].link)];
        if (idx !== undefined && !bucketSets[f][idx]) {
          bucketSets[f][idx] = true;
          buckets[f].push(idx);
        }
      }
    }
  }
  // Source (1): title matching.
  for (var p2 = 0; p2 < pool.length; p2++) {
    var post = pool[p2];
    for (var c = 0; c < CATEGORY_TERMS.length; c++) {
      var cat = CATEGORY_TERMS[c];
      if (cat.filter === "homepage") continue;
      if (cat.terms.length === 0) continue;
      if (buckets[cat.filter].indexOf(p2) !== -1) continue;
      if (titleMatchesTerms(post.title, cat.terms, cat.filter)) {
        buckets[cat.filter].push(p2);
      }
    }
  }
  buckets["homepage"] = pool.map(function (_, idx) {
    return idx;
  });
  return { pool: pool, buckets: buckets };
}

export const read3DCache = async function (kvStore) {
  if (!kvStore || typeof kvStore.get !== "function") return null;
  try {
    // Chunked read: the pool lives in 500-post chunks under the
    // cache key; the small meta (expiry + buckets) lives in the key
    // itself. NO size cap — the pool holds everything the sweep
    // found (user, 2026-11-18).
    var loaded = await readChunkedPool(kvStore, THREE_D_CACHE_KEY);
    if (!loaded || !loaded.meta) return null;
    if (!loaded.meta.expiresAt || loaded.meta.expiresAt <= Date.now()) {
      return null;
    }
    if (!loaded.meta.buckets) return null;
    return {
      expiresAt: loaded.meta.expiresAt,
      pool: loaded.posts,
      buckets: loaded.meta.buckets,
    };
  } catch (e) {
    return null;
  }
};

export const write3DCache = async function (kvStore, pool, buckets) {
  if (!kvStore || typeof kvStore.set !== "function") return false;
  try {
    // Chunked write: no 1 MB single-entry limit, no pool cap.
    return await writeChunkedPool(kvStore, THREE_D_CACHE_KEY, pool, {
      expiresAt: Date.now() + THREE_D_TTL_MS,
      buckets: buckets,
    });
  } catch (e) {
    return false;
  }
};

// The sweep, in three phases. Phase 1: search every keyword, tier
// order preserved, in small waves so the site does not rate-limit us
// (XVideos answered 429 when 11 searches were fired back-to-back in
// the probe). One failed keyword returns [] and never fails the sweep.
// Phase 2: per-category COMBINED searches — "<category> 3d" and
// "<category> sfm" — fetched through fetchCategory3D(filter, pool).
// This phase is what fills the category buckets: the generic keyword
// pool is almost all compilations and game characters, and a getMeta
// sample (2026-11-18) showed only 3/40 pool videos carry any
// relation tag at all, so title matching and plain-category
// intersection both find ~nothing. The combined search asks the
// site's index for both dimensions at once (category AND 3D).
// Phase 2b: the RELATION pool — fetched through fetchRelationPool()
// (provider-supplied, optional). It searches the incest/family 3D
// searches ("incest 3d", "family 3d", ...) and classifies each hit by
// its relation words (title and tags) via classifyRelation. This is
// the user's rule: most relation videos carry an incest or family
// tag, so the incest/family searches are where the relation videos
// actually are — the plain category combined searches rank generic
// 3D clips first and bury them. Hits with no specific relation word
// land in Incest. Phase 2b runs once per sweep (not once per
// category) and merges into categoryHits.
// The Phase 2/2b hits are appended to the pool (no cap) so the
// buckets can reference them by index. Returns
// { pool, categoryHits } where categoryHits[filter] is the list of
// pool posts that belong to that category.
export const sweep3D = async function (fetchGrid, fetchCategory3D, fetchRelationPool) {
  var pool = [];
  for (var w = 0; w < THREE_D_KEYWORDS.length; w += THREE_D_WAVE_SIZE) {
    var wave = THREE_D_KEYWORDS.slice(w, w + THREE_D_WAVE_SIZE);
    var results = await Promise.all(
      wave.map(function (entry) {
        return Promise.resolve()
          .then(function () {
            return fetchGrid(entry.kw);
          })
          .catch(function () {
            return [];
          });
      })
    );
    for (var i = 0; i < results.length; i++) {
      var list = results[i] || [];
      for (var j = 0; j < list.length; j++) pool.push(list[j]);
    }
    if (w + THREE_D_WAVE_SIZE < THREE_D_KEYWORDS.length) {
      await sleep(THREE_D_WAVE_GAP_MS);
    }
  }
  pool = dedupePosts(pool);
  pool = keepLongEnough(pool);
  // NO Phase 1 cap: keep every video the keyword searches found.
  pool = pool.map(leanPost);
  var categoryHits = {};
  if (typeof fetchCategory3D === "function" && pool.length > 0) {
    var filters = [];
    for (var c = 0; c < CATEGORY_TERMS.length; c++) {
      if (CATEGORY_TERMS[c].filter !== "homepage") filters.push(CATEGORY_TERMS[c].filter);
    }
    for (var w2 = 0; w2 < filters.length; w2 += THREE_D_WAVE_SIZE) {
      var wave2 = filters.slice(w2, w2 + THREE_D_WAVE_SIZE);
      var catResults = await Promise.all(
        wave2.map(function (filter) {
          return Promise.resolve()
            .then(function () {
              return fetchCategory3D(filter, pool);
            })
            .catch(function () {
              return [];
            });
        })
      );
      for (var k = 0; k < wave2.length; k++) {
        categoryHits[wave2[k]] = dedupePosts(keepLongEnough(catResults[k] || []));
      }
      if (w2 + THREE_D_WAVE_SIZE < filters.length) {
        await sleep(THREE_D_WAVE_GAP_MS);
      }
    }
    // Phase 2b: the relation pool (incest/family 3D searches,
    // classified by relation words). Merged into categoryHits.
    if (typeof fetchRelationPool === "function") {
      try {
        var relationHits = await fetchRelationPool(pool);
        if (relationHits) {
          for (var rf in relationHits) {
            var existing = categoryHits[rf] || [];
            categoryHits[rf] = dedupePosts(
              keepLongEnough(existing.concat(relationHits[rf] || []))
            );
          }
        }
      } catch (e) {
        // A failed relation pool never fails the sweep — Phase 2
        // already filled the buckets with what it found.
      }
    }
    // Append the Phase 2/2b hits to the pool so the buckets (index lists)
    // can point at them. Homepage is the pool, so nothing is lost.
    // The appends are INTERLEAVED round-robin across categories: the
    // old code appended category by category in config order, so when
    // the pool filled up the later categories (Brother, Mom, ...)
    // lost their hits entirely while Family/Incest/Sister kept
    // everything. Round-robin gives every category a fair share, so
    // no category is silently starved. NO pool cap: every hit found
    // is kept (user, 2026-11-18).
    var poolKeys = {};
    for (var p = 0; p < pool.length; p++) poolKeys[normalizeLink(pool[p].link)] = true;
    var hitLists = [];
    for (var f3 in categoryHits) {
      var dedupedHits = [];
      var hitSeen = {};
      (categoryHits[f3] || []).forEach(function (h) {
        var k = normalizeLink(h.link);
        if (!k || hitSeen[k] || poolKeys[k]) return;
        hitSeen[k] = true;
        dedupedHits.push(h);
      });
      if (dedupedHits.length > 0) hitLists.push(dedupedHits);
    }
    var maxHits = 0;
    for (var hl = 0; hl < hitLists.length; hl++) maxHits = Math.max(maxHits, hitLists[hl].length);
    for (var hi = 0; hi < maxHits; hi++) {
      for (var hj = 0; hj < hitLists.length; hj++) {
        var hit = hitLists[hj][hi];
        if (!hit) continue;
        var key = normalizeLink(hit.link);
        if (!key || poolKeys[key]) continue;
        poolKeys[key] = true;
        pool.push(leanPost(hit));
      }
    }
  }
  return { pool: pool, categoryHits: categoryHits };
};

// Read the cached buckets or return empty structure. Direct category/search routing
// is now used for instant responses without blocking background sweeps.
export const ensure3DPool = async function (ctx) {
  var kvStore = ctx && ctx.kvStore;
  try {
    var cached = await read3DCache(kvStore);
    if (cached) return cached;
    return { pool: [], buckets: {} };
  } catch (e) {
    return { pool: [], buckets: {} };
  }
};

// Background warm-up is a fast no-op since queries are resolved on demand.
export const warm3DInBackground = function () {
  return Promise.resolve(true);
};

// One page of one bucket. Page 1 = posts 0-59, page 2 = 60-119, and so
// on; Homepage pages through the whole pool.
export function getBucketPosts(cached, filter, page) {
  if (!cached || !cached.pool || !cached.buckets) return null;
  if (!isKnown3DFilter(filter)) return null;
  var indices = cached.buckets[filter];
  if (!Array.isArray(indices)) return null;
  var pageNum = Math.max(1, page || 1);
  var start = (pageNum - 1) * THREE_D_PAGE_SIZE;
  var slice = indices.slice(start, start + THREE_D_PAGE_SIZE);
  var out = [];
  for (var i = 0; i < slice.length; i++) {
    var post = cached.pool[slice[i]];
    if (post) out.push(post);
  }
  return out;
}

// Search mode (toggle ON): keep the query's results that are also in
// the verified 3D pool. The pool was built by the site's own keyword
// index, so the intersection is exact — no guessing from titles.
export function intersectWithPool(posts, cached) {
  if (!cached || !cached.pool) return posts || [];
  var poolKeys = {};
  for (var i = 0; i < cached.pool.length; i++) {
    poolKeys[normalizeLink(cached.pool[i].link)] = true;
  }
  return (posts || []).filter(function (p) {
    return p && p.link && poolKeys[normalizeLink(p.link)];
  });
}

// Search mode, third leg: when the query itself names a category
// ("sister", "step mom", "aunt"), return that category's bucket. This
// is what makes a plain query return results on Rule34Video, where
// the pool titles rarely name the relation.
export function poolCategorySearch(cached, query) {
  if (!cached || !cached.pool || !cached.buckets) return [];
  var out = [];
  for (var i = 0; i < CATEGORY_TERMS.length; i++) {
    var cat = CATEGORY_TERMS[i];
    if (cat.filter === "homepage") continue;
    if (cat.terms.length === 0) continue;
    if (!titleMatchesTerms(query, cat.terms, cat.filter)) continue;
    var idxs = cached.buckets[cat.filter] || [];
    for (var j = 0; j < idxs.length; j++) {
      var post = cached.pool[idxs[j]];
      if (post) out.push(post);
    }
  }
  return out;
}

// Search mode, second leg: videos in the verified 3D pool whose title
// names the query. This is what makes a plain query like "sister"
// return the Sister bucket on Rule34Video, where a combined
// "/search/<query>-3d/" does NOT narrow (verified live 2026-11-18: it
// returns the same videos as the plain query). No network — the pool
// is already cached.
export function poolTitleSearch(cached, query) {
  if (!cached || !cached.pool) return [];
  var q = normalizeText(query);
  if (!q) return [];
  return cached.pool.filter(function (p) {
    return p && p.title && phraseIn(normalizeText(p.title), q);
  });
}

// Last-resort title check for search mode when the pool is unavailable:
// keep results whose title names a 3D keyword. Weaker than the pool
// intersection (tags are invisible), but better than showing everything.
export function titleMatchesAnyKeyword(title) {
  var norm = normalizeText(title);
  if (!norm) return false;
  for (var i = 0; i < THREE_D_KEYWORDS.length; i++) {
    if (phraseIn(norm, normalizeText(THREE_D_KEYWORDS[i].kw))) return true;
  }
  return false;
}
