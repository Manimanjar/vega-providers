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
import { getBaseUrl, isSameOrigin, recordRedirect, rewriteToBase } from "./domain";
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

// XHamster serves a random JS shell page (~55 KB, no video data) instead of
// the full SSR page on some requests. Retry up to 3 attempts with timeout guards.
const MAX_LIST_ATTEMPTS = 3;
const LIST_TIMEOUT_MS = 8000;
// Videos shorter than 2 minutes are excluded (app-wide rule).
const MIN_DURATION_SECONDS = 120;

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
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

function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "";
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  if (h > 0) {
    return `${h}:${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  }
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function isNonRetryableStatus(err: any): boolean {
  const status = err && err.response && err.response.status;
  return status === 403 || status === 404 || status === 429;
}

function abortableSleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal && signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      if (signal && typeof signal.removeEventListener === "function") {
        signal.removeEventListener("abort", onAbort);
      }
      resolve();
    }, ms);
    if (signal && typeof signal.addEventListener === "function") {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
}

async function getCookieHeader(kvStore: any): Promise<string> {
  let sessionCookie = "";
  if (kvStore && typeof kvStore.get === "function") {
    try {
      sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
    } catch {}
  }
  return sessionCookie;
}

/**
 * Extracts the `window.initials = {...}` JSON blob from a page.
 */
function parseInitials(html: string): any | null {
  if (!html) return null;
  const m = html.match(/window\.initials\s*=\s*\{/);
  if (!m || m.index === undefined) return null;
  const start = m.index + m[0].length - 1;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(start, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

function isHtmlLoggedIn(html: string): boolean {
  const userStart = html.indexOf('"user":{"modelName":"userModel"');
  if (userStart < 0) return false;
  const windowSlice = html.slice(userStart, userStart + 900);
  const idMatch = windowSlice.match(/"id"\s*:\s*(\d+)/);
  const id = idMatch ? Number(idMatch[1]) : 0;
  const isRetired = /"retired"\s*:\s*true/i.test(windowSlice);
  const isGuest = /"isGuest"\s*:\s*true/i.test(windowSlice);
  const nameMatch = windowSlice.match(/"name"\s*:\s*"([^"]+)"/);
  const username = nameMatch ? nameMatch[1].trim() : "";
  return Boolean(
    id > 0 && !isRetired && !isGuest && username && !/^guest$/i.test(username)
  );
}

function collectVideoEntries(initials: any, skipAdditional = false): any[] {
  if (!initials || typeof initials !== "object") return [];
  const found: any[][] = [];
  const walk = (node: any): void => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (node && typeof node === "object") {
      for (const key of Object.keys(node)) {
        if (skipAdditional && key === "additionalItems") continue;
        if (key === "videoThumbProps" && Array.isArray(node[key])) {
          found.push(node[key]);
        } else {
          walk(node[key]);
        }
      }
    }
  };
  walk(initials);
  if (found.length === 0) return [];
  let best = found[0];
  for (const arr of found) {
    if (arr.length > best.length) best = arr;
  }
  return best;
}

function parseVideoEntries(
  html: string,
  baseUrl: string,
  requireLoggedIn = false
): Post[] {
  if (requireLoggedIn && !isHtmlLoggedIn(html)) {
    return [];
  }
  const initials = parseInitials(html);
  if (!initials) return [];
  const entries = collectVideoEntries(initials, requireLoggedIn);
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const v of entries) {
    if (!v || typeof v !== "object") continue;
    if (v.videoType && v.videoType !== "video") continue;
    const duration =
      typeof v.duration === "number" ? v.duration : parseInt(v.duration, 10) || 0;
    if (duration > 0 && duration < MIN_DURATION_SECONDS) continue;
    const title = decodeHtmlEntities(String(v.title || ""))
      .replace(/\s+/g, " ")
      .trim();
    let link = String(v.pageURL || "").trim();
    if (!title || !link) continue;
    if (!link.startsWith("http")) {
      link = `${baseUrl}${link.startsWith("/") ? "" : "/"}${link}`;
    }
    link = rewriteToBase(link, baseUrl);
    if (seen.has(link)) continue;
    seen.add(link);
    const rawImage = String(v.imageURL || v.thumbURL || "").trim();
    const image = normalizeSafeHttpUrl(rawImage);
    if (!image) continue;
    const durationText = formatDuration(duration);
    posts.push({
      title,
      link,
      image,
      tag: durationText || undefined,
      _dur: duration,
      cornerTag: durationText || undefined,
    } as any);
  }
  return posts;
}

async function fetchListingPage(
  axios: any,
  commonHeaders: Record<string, string> | undefined,
  requestUrl: string,
  baseUrl: string,
  cookieHeader: string,
  signal: AbortSignal | undefined,
  kvStore: any,
  requireLoggedIn = false
): Promise<Post[] | null> {
  if (signal && signal.aborted) return null;
  const sameOrigin = isSameOrigin(requestUrl, baseUrl);
  const headers = buildDesktopHeaders(commonHeaders, {
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    Referer: `${baseUrl}/`,
    ...(sameOrigin && cookieHeader ? { Cookie: cookieHeader } : {}),
  });

  let sawRealPage = false;
  let lastPosts: Post[] = [];
  for (let attempt = 1; attempt <= MAX_LIST_ATTEMPTS; attempt++) {
    if (signal && signal.aborted) return null;
    try {
      const res = await raceWithTimeout<any>(
        axios.get(requestUrl, {
          headers,
          signal,
          timeout: LIST_TIMEOUT_MS,
          maxRedirects: 3,
        }),
        LIST_TIMEOUT_MS,
        signal
      );
      const finalUrl = extractFinalUrl(res, requestUrl);
      if (finalUrl) {
        await recordRedirect(kvStore, requestUrl, finalUrl);
      }
      const html = res && typeof res.data === "string" ? res.data : "";
      if (
        requireLoggedIn &&
        (html.includes("window.initials") || html.length > 80000) &&
        !isHtmlLoggedIn(html)
      ) {
        return [];
      }
      if (html && html.includes("window.initials")) {
        sawRealPage = true;
      }
      const posts = parseVideoEntries(html, baseUrl, requireLoggedIn);
      if (posts.length > 0) return posts;
      lastPosts = posts;
      if (sawRealPage) return lastPosts;
    } catch (err) {
      if (isAbortError(err, signal) || isNonRetryableStatus(err)) {
        return null;
      }
    }
    if (attempt < MAX_LIST_ATTEMPTS) {
      if (signal && signal.aborted) return null;
      await abortableSleep(500 * attempt, signal);
    }
  }
  return sawRealPage ? lastPosts : null;
}

async function fetchSearchTerm(
  axios: any,
  commonHeaders: Record<string, string> | undefined,
  baseUrl: string,
  cookieHeader: string,
  signal: AbortSignal | undefined,
  kvStore: any,
  term: string,
  page: number
): Promise<Post[] | null> {
  const p = Math.max(1, page || 1);
  const q = encodeURIComponent(term).replace(/%20/g, "+");
  const requestUrl = `${baseUrl}/search/${q}${p > 1 ? `?page=${p}` : ""}`;
  return fetchListingPage(
    axios,
    commonHeaders,
    requestUrl,
    baseUrl,
    cookieHeader,
    signal,
    kvStore
  );
}

function filterToPath(filter: string): string {
  const f = (filter || "").trim();
  if (!f || f === "homepage" || f === "trending") return "/";
  if (f.startsWith("genre:") || f.startsWith("tag:")) {
    const colonIdx = f.indexOf(":");
    const slug = colonIdx >= 0 ? f.slice(colonIdx + 1).trim() : "";
    return slug ? `/categories/${encodeURIComponent(slug)}` : "/";
  }
  if (f.startsWith("/")) return f;
  return `/categories/${encodeURIComponent(f)}`;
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
  commonHeaders: Record<string, string> | undefined,
  baseUrl: string,
  cookieHeader: string,
  signal: AbortSignal | undefined,
  kvStore: any,
  filter: string,
  distinctQueries: string[],
  page: number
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
          commonHeaders,
          baseUrl,
          cookieHeader,
          signal,
          kvStore,
          term,
          sitePage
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
    filter: safeKvKey("xhamster_", filter, 160),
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
  if (!providerContext || !providerContext.axios) return [];
  if (signal && signal.aborted) return [];
  const { axios, kvStore, commonHeaders } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);
  const cookieHeader = await getCookieHeader(kvStore);
  const only3D = await is3DOn(kvStore);
  const shouldStop = () => !!(signal && signal.aborted);

  const path = filterToPath(filter);
  const isSubscriptions = path === "/my/subscriptions";

  if (isSubscriptions) {
    if (!cookieHeader) return [];
    const requestUrl =
      p > 1
        ? `${baseUrl}${path}${path.endsWith("/") ? "" : "/"}${p}`
        : `${baseUrl}${path}`;
    const posts =
      (await fetchListingPage(
        axios,
        commonHeaders,
        requestUrl,
        baseUrl,
        cookieHeader,
        signal,
        kvStore,
        true
      )) || [];
    return dedupeAcrossPages(
      kvStore,
      safeKvKey("xhamsterSeen:", path, 160),
      posts,
      p
    );
  }

  const configCat = getConfigCategory(filter);

  // "3D content only" toggle: covers homepage, /best, /newest, /most-viewed, 3d,
  // and all relation/category filters.
  if (only3D) {
    if (
      path === "/" ||
      path === "/best" ||
      path.startsWith("/best/") ||
      path === "/newest" ||
      path.startsWith("/newest/") ||
      path === "/most-viewed" ||
      path.startsWith("/most-viewed/") ||
      path === "/categories/3d"
    ) {
      return getPooledSearchPage({
        kvStore,
        query: "xhamster_3d_home",
        page: p,
        minDuration: 120,
        maxFetchesPerCall: 4,
        shouldStop,
        terms: THREE_D_KEYWORD_STRINGS,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(
            axios,
            commonHeaders,
            baseUrl,
            cookieHeader,
            signal,
            kvStore,
            term,
            sp
          ),
      });
    }

    if (
      configCat &&
      Array.isArray(configCat.xvideosQueries) &&
      configCat.xvideosQueries.length > 0
    ) {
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
        query: safeKvKey("xhamster_3d_cat_", normalizeSearchQuery(filter), 160),
        page: p,
        minDuration: 120,
        maxFetchesPerCall: 4,
        shouldStop,
        terms: catTerms,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(
            axios,
            commonHeaders,
            baseUrl,
            cookieHeader,
            signal,
            kvStore,
            term,
            sp
          ),
      });
    }

    if (path.startsWith("/categories/")) {
      const slug = decodeURIComponent(path.replace("/categories/", ""))
        .replace(/\/+$/, "")
        .replace(/-/g, " ")
        .trim()
        .toLowerCase();
      const catTerms = slug
        ? [`${slug} 3d`, `${slug} animation`]
        : THREE_D_KEYWORD_STRINGS;
      return getPooledSearchPage({
        kvStore,
        query: safeKvKey("xhamster_3d_slug_", slug || "all", 160),
        page: p,
        minDuration: 120,
        maxFetchesPerCall: 4,
        shouldStop,
        terms: catTerms,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(
            axios,
            commonHeaders,
            baseUrl,
            cookieHeader,
            signal,
            kvStore,
            term,
            sp
          ),
      });
    }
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
        commonHeaders,
        baseUrl,
        cookieHeader,
        signal,
        kvStore,
        filter,
        distinctQueries,
        p
      );
    }
    if (configCat.mode === "keep_existing") {
      const famPosts =
        (await fetchSearchTerm(
          axios,
          commonHeaders,
          baseUrl,
          cookieHeader,
          signal,
          kvStore,
          "family",
          p
        )) || [];
      return dedupeAcrossPages(kvStore, "xhamsterSeen:family", famPosts, p);
    }
    return [];
  }

  const requestUrl =
    p > 1
      ? `${baseUrl}${path}${path.endsWith("/") ? "" : "/"}${p}`
      : `${baseUrl}${path === "/" ? "" : path}`;
  const posts =
    (await fetchListingPage(
      axios,
      commonHeaders,
      requestUrl,
      baseUrl,
      cookieHeader,
      signal,
      kvStore
    )) || [];
  return dedupeAcrossPages(
    kvStore,
    safeKvKey("xhamsterSeen:", path, 160),
    posts,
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
  // Do NOT groupSeriesPosts — xhamster/meta.ts does not expand series parts.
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
  if (!providerContext || !providerContext.axios) return [];
  if (signal && signal.aborted) return [];
  const { axios, kvStore, commonHeaders } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);
  const cookieHeader = await getCookieHeader(kvStore);

  const query = (searchQuery || "").trim();
  const normalizedQuery = normalizeSearchQuery(query);
  if (!normalizedQuery) return [];

  const only3D = await is3DOn(kvStore);
  const shouldStop = () => !!(signal && signal.aborted);

  if (only3D) {
    const terms = THREE_D_KEYWORD_STRINGS.map(
      (kw: string) => `${normalizedQuery} ${kw}`
    );
    return getPooledSearchPage({
      kvStore,
      query: safeKvKey("xhamster_3d:", normalizedQuery, 160),
      page: p,
      minDuration: 120,
      maxFetchesPerCall: 4,
      shouldStop,
      terms,
      fetchTermPage: (term: string, sp: number) =>
        fetchSearchTerm(
          axios,
          commonHeaders,
          baseUrl,
          cookieHeader,
          signal,
          kvStore,
          term,
          sp
        ),
    });
  }

  return getPooledSearchPage({
    kvStore,
    query: safeKvKey("xhamster:", normalizedQuery, 160),
    page: p,
    minDuration: 0,
    shouldStop,
    fetchSitePage: (sp: number) =>
      fetchSearchTerm(
        axios,
        commonHeaders,
        baseUrl,
        cookieHeader,
        signal,
        kvStore,
        query,
        sp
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
  // Do NOT groupSeriesPosts — xhamster/meta.ts does not expand series parts.
  return keepLongEnough(posts || []);
};
