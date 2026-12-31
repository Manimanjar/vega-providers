import { Post, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  decodeHtmlEntities,
  extractFinalUrl,
  isAbortError,
  normalizeSafeHttpUrl,
  raceWithTimeout,
  safeKvKey,
} from "../http";
import { getBaseUrl, isSameOrigin, recordRedirect } from "./domain";
import config from "../categories.config.json";
import {
  dedupeAcrossPages,
  getPooledCategoryPage,
  getPooledSearchPage,
  is3DOn,
  keepLongEnough,
  THREE_D_KEYWORD_STRINGS,
} from "../threeD";

"use strict";

const DURATION_RE = /\d+:\d{1,2}:\d{2}|\d+:\d{2}/;

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
}

function buildCookieHeader(sessionCookie: string): string {
  const parts: string[] = [];
  if (!/(?:^|;\s*)siteMode=/i.test(sessionCookie)) parts.push("siteMode=desktop");
  if (!/(?:^|;\s*)locale=/i.test(sessionCookie)) parts.push("locale=en");
  if (sessionCookie) parts.push(sessionCookie);
  return parts.join("; ");
}

function normalizeSearchQuery(raw: string): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function getConfigCategory(filter: string) {
  return config.categories.find((c) => c.filter === filter);
}

function pickBestSrcsetUrl(srcset: string): string {
  if (!srcset || typeof srcset !== "string") return "";
  let bestUrl = "";
  let bestScore = -1;
  const parts = srcset.split(",");
  for (const part of parts) {
    const tokens = part.trim().split(/\s+/);
    if (tokens.length === 0) continue;
    const url = normalizeSafeHttpUrl(decodeHtmlEntities(tokens[0]));
    if (!url) continue;
    let score = 1;
    if (tokens[1]) {
      const desc = tokens[1].toLowerCase();
      if (desc.endsWith("x")) {
        const mult = parseFloat(desc.slice(0, -1));
        if (Number.isFinite(mult)) score = mult * 1000;
      } else if (desc.endsWith("w")) {
        const width = parseFloat(desc.slice(0, -1));
        if (Number.isFinite(width)) score = width;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestUrl = url;
    }
  }
  return bestUrl;
}

export function upgradeFaphouseImageUrl(
  src: string,
  srcset?: string,
  posterSrc?: string
): string {
  // Always use signed high-res URLs as-is (data-poster-src or highest srcset candidate);
  // never mutate dimensions in signed /a/<hmac>/... URLs (returns HTTP 405).
  if (posterSrc && typeof posterSrc === "string") {
    const normalizedPoster = normalizeSafeHttpUrl(decodeHtmlEntities(posterSrc));
    if (normalizedPoster) return normalizedPoster;
  }

  if (srcset && typeof srcset === "string") {
    const best = pickBestSrcsetUrl(srcset);
    if (best) return best;
  }

  if (!src || typeof src !== "string") return "";
  return normalizeSafeHttpUrl(decodeHtmlEntities(src));
}

function parseDurationSeconds(durationText: string): number {
  if (!durationText) return 0;
  const hms = durationText.match(/(\d+):(\d{1,2}):(\d{2})/);
  if (hms) {
    return (
      parseInt(hms[1], 10) * 3600 +
      parseInt(hms[2], 10) * 60 +
      parseInt(hms[3], 10)
    );
  }
  const ms = durationText.match(/(\d+):(\d{2})/);
  if (ms) {
    return parseInt(ms[1], 10) * 60 + parseInt(ms[2], 10);
  }
  return 0;
}

function parseCards($: any, baseUrl: string): Post[] {
  const posts: Post[] = [];
  const seen = new Set<string>();

  $("a.t-vl").each((_: any, el: any) => {
    const $el = $(el);
    const rawHref = $el.attr("href") || "";
    if (!rawHref) return;

    const cleanHref = rawHref.split("#")[0].trim();
    if (!cleanHref.includes("/videos/")) return;
    if (cleanHref.endsWith("/vr") || cleanHref === "/videos") return;

    const fullLink = normalizeSafeHttpUrl(cleanHref, baseUrl);
    if (!fullLink) return;

    if (seen.has(fullLink)) return;
    seen.add(fullLink);

    // Image extraction (check data-src / data-original before src)
    const img = $el.find("img.t-i, img").first();
    const poster = $el.find("[data-poster-src]").attr("data-poster-src") || "";
    const srcset = img.attr("data-srcset") || img.attr("srcset") || "";
    const src =
      img.attr("data-src") ||
      img.attr("data-original") ||
      img.attr("src") ||
      "";
    const finalImage = upgradeFaphouseImageUrl(src, srcset, poster);

    // Title extraction
    const cardRoot = $el.closest(".thumb, .t-m").parent();
    let title =
      cardRoot.find("a.t-tv").first().text().trim() ||
      cardRoot.find(".t-tc").first().attr("title") ||
      img.attr("alt") ||
      $el.attr("title") ||
      "";
    title = decodeHtmlEntities(title).replace(/\s+/g, " ").trim();

    // Duration and quality badge (only treat actual timestamps as durations)
    const viEl = $el.find(".t-vi, .t-vb").first();
    const durationSpan = viEl.find("span").first().text().trim();
    const viText = viEl.text().trim();
    let badge = "";
    if (/\b(?:4K|UHD)\b/i.test(viText) || /\b(?:4K|UHD)\b/i.test(title)) {
      badge = "4K";
    } else if (/\bVR\b/i.test(viText) || /\bVR\b/i.test(title)) {
      badge = "VR";
    } else if (/\bHD\b/i.test(viText)) {
      badge = "HD";
    }

    const spanMatch = durationSpan.match(DURATION_RE);
    const viMatch = viText.match(DURATION_RE);
    const durationText =
      (spanMatch && spanMatch[0]) || (viMatch && viMatch[0]) || "";
    const durationSec = parseDurationSeconds(durationText);
    if (durationSec > 0 && durationSec < 120) return;

    const cornerTag = durationText
      ? badge
        ? `${durationText} • ${badge}`
        : durationText
      : badge || undefined;

    if (title && fullLink && finalImage) {
      posts.push({
        title,
        link: fullLink,
        image: finalImage,
        tag: durationText || badge || undefined,
        _dur: durationSec,
        cornerTag,
      } as any);
    }
  });

  return posts;
}

async function getSessionCookie(kvStore: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      return normalizeCookie(await kvStore.get("sessionCookie"));
    } catch {}
  }
  return "";
}

async function fetchPath(
  axios: any,
  cheerio: any,
  kvStore: any,
  commonHeaders: Record<string, string> | undefined,
  baseUrl: string,
  finalPath: string,
  signal?: AbortSignal
): Promise<Post[] | null> {
  if (signal && signal.aborted) return null;
  const requestUrl = `${baseUrl}${finalPath.startsWith("/") ? "" : "/"}${finalPath}`;
  try {
    const sameOrigin = isSameOrigin(requestUrl, baseUrl);
    const sessionCookie = sameOrigin ? await getSessionCookie(kvStore) : "";
    const headers = buildDesktopHeaders(commonHeaders, {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      Referer: `${baseUrl}/`,
      ...(sameOrigin ? { Cookie: buildCookieHeader(sessionCookie) } : {}),
    });

    const res = await raceWithTimeout<any>(
      axios.get(requestUrl, {
        headers,
        signal,
        timeout: 10000,
        maxRedirects: 3,
      }),
      10000,
      signal
    );

    const finalUrl = extractFinalUrl(res, requestUrl);
    if (finalUrl) {
      await recordRedirect(kvStore, requestUrl, finalUrl);
    }

    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html) return null;
    const $ = cheerio.load(html);
    return parseCards($, baseUrl);
  } catch (err) {
    if (isAbortError(err, signal)) return null;
    return null;
  }
}

async function fetchSearchTerm(
  axios: any,
  cheerio: any,
  kvStore: any,
  commonHeaders: Record<string, string> | undefined,
  baseUrl: string,
  term: string,
  page: number,
  signal?: AbortSignal
): Promise<Post[] | null> {
  const p = Math.max(1, page || 1);
  const path = `/search/videos?q=${encodeURIComponent(term)}${p > 1 ? `&page=${p}` : ""}`;
  return fetchPath(axios, cheerio, kvStore, commonHeaders, baseUrl, path, signal);
}

function buildDistinctQueries(configCat: any): string[] {
  const queries = Array.isArray(configCat?.xvideosQueries)
    ? configCat.xvideosQueries
    : [];
  const distinctQueries: string[] = [];
  const seenTerms = new Set<string>();
  for (const q of queries) {
    const clean = String(q || "")
      .replace(/\+/g, " ")
      .trim()
      .toLowerCase();
    if (clean && !seenTerms.has(clean)) {
      seenTerms.add(clean);
      distinctQueries.push(clean);
    }
  }
  return distinctQueries;
}

async function fetchMultiQueryCategoryPage(
  axios: any,
  cheerio: any,
  kvStore: any,
  commonHeaders: Record<string, string> | undefined,
  baseUrl: string,
  filter: string,
  distinctQueries: string[],
  page: number,
  signal?: AbortSignal
): Promise<Post[]> {
  if (distinctQueries.length === 0) return [];
  const fetchTermPage = async (tp: number) => {
    if (signal && signal.aborted) return [];
    const pageIndex = Math.max(0, tp - 1);
    const batchSize = 2;
    const numBatches = Math.max(1, Math.ceil(distinctQueries.length / batchSize));
    const batchIdx = pageIndex % numBatches;
    const sitePage = Math.floor(pageIndex / numBatches) + 1;
    const startIdx = batchIdx * batchSize;
    // Do NOT wrap around on short final batches (avoids duplicating first queries).
    const selected = distinctQueries.slice(startIdx, startIdx + batchSize);
    if (selected.length === 0) return [];

    const groups = await Promise.all(
      selected.map(async (term) => {
        const res = await fetchSearchTerm(
          axios,
          cheerio,
          kvStore,
          commonHeaders,
          baseUrl,
          term,
          sitePage,
          signal
        );
        return res || [];
      })
    );

    const merged: Post[] = [];
    let maxLen = 0;
    for (const g of groups) maxLen = Math.max(maxLen, g.length);
    for (let i = 0; i < maxLen; i++) {
      for (const g of groups) {
        if (g[i]) merged.push(g[i]);
      }
    }
    return merged;
  };

  return getPooledCategoryPage({
    kvStore,
    filter: safeKvKey("faphouse_", filter, 160),
    page,
    minDuration: 0,
    fetchTermPage,
  });
}

const getPostsImpl = async function ({
  filter,
  page,
  signal,
  providerContext,
}: {
  filter: string;
  page: number;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  if (!providerContext || !providerContext.axios || !providerContext.cheerio) return [];
  if (signal && signal.aborted) return [];
  const { axios, cheerio, kvStore, commonHeaders } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);

  const only3D = await is3DOn(kvStore);
  const configCat = getConfigCategory(filter);
  const shouldStop = () => !!(signal && signal.aborted);

  if (only3D) {
    const cleanFilter = String(filter || "").trim();
    const isGenericFeed =
      !cleanFilter ||
      cleanFilter === "/" ||
      cleanFilter === "trending" ||
      cleanFilter === "homepage" ||
      cleanFilter === "/c/3d/videos" ||
      cleanFilter === "/videos?sort=recent" ||
      cleanFilter === "/videos" ||
      cleanFilter === "/best" ||
      cleanFilter === "/vr" ||
      cleanFilter === "/ultra";

    if (isGenericFeed) {
      return getPooledSearchPage({
        kvStore,
        query: "faphouse_3d_home",
        page: p,
        minDuration: 120,
        maxFetchesPerCall: 4,
        shouldStop,
        terms: THREE_D_KEYWORD_STRINGS,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(
            axios,
            cheerio,
            kvStore,
            commonHeaders,
            baseUrl,
            term,
            sp,
            signal
          ),
      });
    }

    if (configCat && Array.isArray(configCat.xvideosQueries) && configCat.xvideosQueries.length > 0) {
      const catTerms: string[] = [];
      for (const q of configCat.xvideosQueries) {
        const clean = normalizeSearchQuery(String(q || "").replace(/\+/g, " "));
        if (clean) {
          catTerms.push(`${clean} 3d`);
          catTerms.push(`${clean} animation`);
        }
      }
      return getPooledSearchPage({
        kvStore,
        query: safeKvKey("faphouse_3d_cat_", normalizeSearchQuery(cleanFilter), 160),
        page: p,
        minDuration: 120,
        maxFetchesPerCall: 4,
        shouldStop,
        terms: catTerms,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(
            axios,
            cheerio,
            kvStore,
            commonHeaders,
            baseUrl,
            term,
            sp,
            signal
          ),
      });
    }

    const catSlug = cleanFilter
      .split("?")[0]
      .replace(/^\/c\//, "")
      .replace(/\/videos.*$/, "")
      .replace(/^(?:genre|tag):/, "")
      .replace(/^\//, "")
      .replace(/[-_]+/g, " ")
      .trim()
      .toLowerCase();
    const catTerms = catSlug ? [`${catSlug} 3d`, `${catSlug} animation`] : THREE_D_KEYWORD_STRINGS;
    return getPooledSearchPage({
      kvStore,
      query: safeKvKey("faphouse_3d_slug_", catSlug || "all", 160),
      page: p,
      minDuration: 120,
      maxFetchesPerCall: 4,
      shouldStop,
      terms: catTerms,
      fetchTermPage: (term: string, sp: number) =>
        fetchSearchTerm(
          axios,
          cheerio,
          kvStore,
          commonHeaders,
          baseUrl,
          term,
          sp,
          signal
        ),
    });
  }

  // Normal mode (3D toggle OFF): keep_existing & multi_query include all configCat.xvideosQueries
  if (
    configCat &&
    (configCat.mode === "keep_existing" || configCat.mode === "multi_query")
  ) {
    const distinctQueries = buildDistinctQueries(configCat);
    if (distinctQueries.length > 0) {
      return fetchMultiQueryCategoryPage(
        axios,
        cheerio,
        kvStore,
        commonHeaders,
        baseUrl,
        filter,
        distinctQueries,
        p,
        signal
      );
    }
    if (configCat.mode === "keep_existing") {
      const famPosts =
        (await fetchSearchTerm(
          axios,
          cheerio,
          kvStore,
          commonHeaders,
          baseUrl,
          "family",
          p,
          signal
        )) || [];
      return dedupeAcrossPages(kvStore, "faphouse:family", famPosts, p);
    }
    return [];
  }

  let path = "/videos";
  if (!filter || filter === "trending" || filter === "homepage" || filter === "/") {
    path = p === 1 ? "/" : "/videos";
  } else if (filter.startsWith("/")) {
    path = filter;
  } else if (filter.startsWith("genre:") || filter.startsWith("tag:")) {
    const colonIdx = filter.indexOf(":");
    const slug = colonIdx >= 0 ? filter.slice(colonIdx + 1).trim() : "";
    path = slug ? `/c/${encodeURIComponent(slug)}/videos` : "/videos";
  } else {
    path = `/c/${encodeURIComponent(filter)}/videos`;
  }

  const sep = path.includes("?") ? "&" : "?";
  const finalPath = p > 1 ? `${path}${sep}page=${p}` : path;
  const directPosts =
    (await fetchPath(
      axios,
      cheerio,
      kvStore,
      commonHeaders,
      baseUrl,
      finalPath,
      signal
    )) || [];
  return dedupeAcrossPages(
    kvStore,
    safeKvKey("faphouse:", filter || "trending", 160),
    directPosts,
    p
  );
};

export const getPosts = async function (params: {
  filter: string;
  page: number;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const posts = await getPostsImpl(params);
  // Do NOT groupSeriesPosts — faphouse/meta.ts does not expand series parts.
  return keepLongEnough(posts || []);
};

const getSearchPostsImpl = async function ({
  searchQuery,
  page,
  signal,
  providerContext,
}: {
  searchQuery: string;
  page: number;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  if (!providerContext || !providerContext.axios || !providerContext.cheerio) return [];
  if (signal && signal.aborted) return [];
  const { axios, cheerio, kvStore, commonHeaders } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);

  const query = (searchQuery || "").trim();
  const normalizedQuery = normalizeSearchQuery(query);
  if (!normalizedQuery) return [];

  const only3D = await is3DOn(kvStore);
  const shouldStop = () => !!(signal && signal.aborted);

  if (only3D) {
    const terms = THREE_D_KEYWORD_STRINGS.map((kw: string) => `${normalizedQuery} ${kw}`);
    return getPooledSearchPage({
      kvStore,
      query: safeKvKey("faphouse_3d:", normalizedQuery, 160),
      page: p,
      minDuration: 120,
      maxFetchesPerCall: 4,
      shouldStop,
      terms,
      fetchTermPage: (term: string, sp: number) =>
        fetchSearchTerm(
          axios,
          cheerio,
          kvStore,
          commonHeaders,
          baseUrl,
          term,
          sp,
          signal
        ),
    });
  }

  return getPooledSearchPage({
    kvStore,
    query: safeKvKey("faphouse:", normalizedQuery, 160),
    page: p,
    minDuration: 0,
    shouldStop,
    fetchSitePage: (sp: number) =>
      fetchSearchTerm(
        axios,
        cheerio,
        kvStore,
        commonHeaders,
        baseUrl,
        query,
        sp,
        signal
      ),
  });
};

export const getSearchPosts = async function (params: {
  searchQuery: string;
  page: number;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const posts = await getSearchPostsImpl(params);
  // Do NOT groupSeriesPosts — faphouse/meta.ts does not expand series parts.
  return keepLongEnough(posts || []);
};
