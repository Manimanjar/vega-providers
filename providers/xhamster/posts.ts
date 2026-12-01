import { Post, ProviderContext } from "../types";
import { getBaseUrl, recordRedirect, rewriteToBase } from "./domain";
import config from "../categories.config.json";
import {
  getPooledCategoryPage,
  getPooledSearchPage,
  keepLongEnough,
  THREE_D_KEYWORD_STRINGS,
} from "../threeD";
import { groupSeriesPosts } from "../series";

"use strict";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// XHamster serves a random JS shell page (~55 KB, no video data) instead of
// the full SSR page on some requests, and shell pages can arrive in bursts.
// Retry a few times to land a full page.
const MAX_LIST_ATTEMPTS = 5;
// Videos shorter than 2 minutes are excluded (app-wide rule).
const MIN_DURATION_SECONDS = 120;
// Cap the cross-page seen set so the kvStore value stays small.
const MAX_SEEN_ENTRIES = 800;

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
}

function getConfigCategory(filter: string) {
  return config.categories.find((c) => c.filter === filter);
}

function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "";
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

async function getCookieHeader(kvStore: any): Promise<string> {
  let sessionCookie = "";
  if (kvStore && typeof kvStore.get === "function") {
    try {
      sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
    } catch (e) {}
  }
  return sessionCookie;
}

async function getOnly3D(kvStore: any): Promise<boolean> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      return !!(await kvStore.get("only3D"));
    } catch (e) {}
  }
  return false;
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
          } catch (e) {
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
  const window = html.slice(userStart, userStart + 900);
  const idMatch = window.match(/"id"\s*:\s*(\d+)/);
  const id = idMatch ? Number(idMatch[1]) : 0;
  const isRetired = /"retired"\s*:\s*true/i.test(window);
  const isGuest = /"isGuest"\s*:\s*true/i.test(window);
  const nameMatch = window.match(/"name"\s*:\s*"([^"]+)"/);
  const username = nameMatch ? nameMatch[1].trim() : "";
  return Boolean(id > 0 && !isRetired && !isGuest && username && !/^guest$/i.test(username));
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
    const title = String(v.title || "").replace(/\s+/g, " ").trim();
    let link = String(v.pageURL || "").trim();
    if (!title || !link) continue;
    if (!link.startsWith("http")) {
      link = `${baseUrl}${link.startsWith("/") ? "" : "/"}${link}`;
    }
    link = rewriteToBase(link, baseUrl);
    if (seen.has(link)) continue;
    seen.add(link);
    const image = String(v.imageURL || v.thumbURL || "").trim() || "";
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

async function loadSeen(kvStore: any, key: string): Promise<string[]> {
  if (!kvStore || typeof kvStore.get !== "function") return [];
  try {
    const raw = await kvStore.get(key);
    if (!raw) return [];
    const arr = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
  } catch (e) {
    return [];
  }
}

async function saveSeen(kvStore: any, key: string, list: string[]): Promise<void> {
  if (!kvStore || typeof kvStore.set !== "function") return;
  try {
    const trimmed = list.slice(-MAX_SEEN_ENTRIES);
    await kvStore.set(key, JSON.stringify(trimmed));
  } catch (e) {}
}

async function fetchListingPage(
  axios: any,
  requestUrl: string,
  baseUrl: string,
  cookieHeader: string,
  signal: any,
  kvStore: any,
  requireLoggedIn = false
): Promise<Post[]> {
  let lastPosts: Post[] = [];
  for (let attempt = 1; attempt <= MAX_LIST_ATTEMPTS; attempt++) {
    try {
      const res = await axios.get(requestUrl, {
        headers: {
          "User-Agent": DEFAULT_USER_AGENT,
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          Referer: `${baseUrl}/`,
          ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        },
        signal,
        timeout: 15000,
        maxRedirects: 3,
      });
      if (res.request && res.request.responseURL) {
        await recordRedirect(kvStore, requestUrl, res.request.responseURL);
      }
      const html = res.data || "";
      if (requireLoggedIn && (html.includes("window.initials") || html.length > 80000) && !isHtmlLoggedIn(html)) {
        return [];
      }
      const posts = parseVideoEntries(html, baseUrl, requireLoggedIn);
      if (posts.length > 0) return posts;
      lastPosts = posts;
    } catch (e) {
      // Shell page / transient failure — retry below.
    }
    if (attempt < MAX_LIST_ATTEMPTS) {
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
  return lastPosts;
}

async function fetchSearchTerm(
  axios: any,
  baseUrl: string,
  cookieHeader: string,
  signal: any,
  kvStore: any,
  term: string,
  page: number
): Promise<Post[]> {
  const p = Math.max(1, page || 1);
  const q = encodeURIComponent(term).replace(/%20/g, "+");
  const requestUrl = `${baseUrl}/search/${q}${p > 1 ? `?page=${p}` : ""}`;
  return fetchListingPage(axios, requestUrl, baseUrl, cookieHeader, signal, kvStore);
}

function filterToPath(filter: string): string {
  const f = (filter || "").trim();
  if (!f || f === "homepage" || f === "trending") return "/";
  if (f.startsWith("genre:") || f.startsWith("tag:")) {
    const slug = f.split(":")[1] || "";
    return slug ? `/categories/${slug}` : "/";
  }
  if (f.startsWith("/")) return f;
  return `/categories/${f}`;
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
  const { axios, kvStore } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);
  const cookieHeader = await getCookieHeader(kvStore);
  const only3D = await getOnly3D(kvStore);

  let path = filterToPath(filter);
  const isSubscriptions = path === "/my/subscriptions";

  if (isSubscriptions) {
    if (!cookieHeader) return [];
    const requestUrl =
      p > 1
        ? `${baseUrl}${path}${path.endsWith("/") ? "" : "/"}${p}`
        : `${baseUrl}${path}`;
    const posts = await fetchListingPage(
      axios,
      requestUrl,
      baseUrl,
      cookieHeader,
      signal,
      kvStore,
      true
    );
    return dedupeAcrossPages(kvStore, `xhamsterSeen:${path}`, posts, p);
  }

  const configCat = getConfigCategory(filter);

  // "3D content only" toggle: uses full THREE_D_KEYWORD_STRINGS for homepage/best/3d,
  // and "<term> 3d" + "<term> animation" for relation and category filters.
  if (only3D) {
    if (
      path === "/" ||
      path === "/best" ||
      path.startsWith("/best/") ||
      path === "/categories/3d"
    ) {
      return getPooledSearchPage({
        kvStore,
        query: "xhamster_3d_home",
        page: p,
        terms: THREE_D_KEYWORD_STRINGS,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(axios, baseUrl, cookieHeader, signal, kvStore, term, sp),
      });
    }

    if (configCat && Array.isArray(configCat.xvideosQueries) && configCat.xvideosQueries.length > 0) {
      const catTerms: string[] = [];
      for (const q of configCat.xvideosQueries) {
        const clean = String(q || "").replace(/\+/g, " ").trim();
        if (clean) {
          catTerms.push(`${clean} 3d`);
          catTerms.push(`${clean} animation`);
        }
      }
      return getPooledSearchPage({
        kvStore,
        query: `xhamster_3d_cat_${filter}`,
        page: p,
        terms: catTerms,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(axios, baseUrl, cookieHeader, signal, kvStore, term, sp),
      });
    }

    if (path.startsWith("/categories/")) {
      const slug = path.replace("/categories/", "").replace(/\/+$/, "").replace(/-/g, " ");
      const catTerms = slug ? [`${slug} 3d`, `${slug} animation`] : THREE_D_KEYWORD_STRINGS;
      return getPooledSearchPage({
        kvStore,
        query: `xhamster_3d_slug_${slug || "all"}`,
        page: p,
        terms: catTerms,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(axios, baseUrl, cookieHeader, signal, kvStore, term, sp),
      });
    }
  }

  // Normal mode (3D toggle OFF): blood-relation multi-query categories
  if (configCat && configCat.mode === "keep_existing") {
    const famPosts = await fetchSearchTerm(axios, baseUrl, cookieHeader, signal, kvStore, "family", p);
    return dedupeAcrossPages(kvStore, "xhamsterSeen:family", famPosts, p);
  }

  if (configCat && configCat.mode === "multi_query") {
    const queries = Array.isArray(configCat.xvideosQueries) ? configCat.xvideosQueries : [];
    if (queries.length === 0) return [];

    const distinctQueries: string[] = [];
    const seenTerms = new Set<string>();
    for (const q of queries) {
      const clean = String(q || "").replace(/\+/g, " ").trim().toLowerCase();
      if (clean && !seenTerms.has(clean)) {
        seenTerms.add(clean);
        distinctQueries.push(clean);
      }
    }

    const fetchTermPage = async (tp: number) => {
      if (distinctQueries.length === 0) return [];
      const pageIndex = Math.max(0, tp - 1);
      const batchSize = 3;
      const numBatches = Math.max(1, Math.ceil(distinctQueries.length / batchSize));
      const batchIdx = pageIndex % numBatches;
      const sitePage = Math.floor(pageIndex / numBatches) + 1;
      const startIdx = batchIdx * batchSize;
      let selected = distinctQueries.slice(startIdx, startIdx + batchSize);
      if (selected.length < batchSize && distinctQueries.length > selected.length) {
        selected = selected.concat(distinctQueries.slice(0, batchSize - selected.length));
      }

      const groups = await Promise.all(
        selected.map((term) =>
          fetchSearchTerm(axios, baseUrl, cookieHeader, signal, kvStore, term, sitePage)
        )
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
      filter: `xhamster_${filter}`,
      page: p,
      fetchTermPage,
    });
  }

  const requestUrl =
    p > 1
      ? `${baseUrl}${path}${path.endsWith("/") ? "" : "/"}${p}`
      : `${baseUrl}${path === "/" ? "" : path}`;
  const posts = await fetchListingPage(
    axios,
    requestUrl,
    baseUrl,
    cookieHeader,
    signal,
    kvStore
  );
  return dedupeAcrossPages(kvStore, `xhamsterSeen:${path}`, posts, p);
};

export const getPosts = async function (params: {
  filter: string;
  page: number;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const posts = await getPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(posts || []));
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
  const { axios, kvStore } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);
  const cookieHeader = await getCookieHeader(kvStore);

  const query = (searchQuery || "").trim();
  if (!query) return [];

  const only3D = await getOnly3D(kvStore);
  if (only3D) {
    const terms = THREE_D_KEYWORD_STRINGS.map((kw: string) => `${query} ${kw}`);
    return getPooledSearchPage({
      kvStore,
      query: `xhamster_3d:${query}`,
      page: p,
      terms,
      fetchTermPage: (term: string, sp: number) =>
        fetchSearchTerm(axios, baseUrl, cookieHeader, signal, kvStore, term, sp),
    });
  }

  return getPooledSearchPage({
    kvStore,
    query: `xhamster:${query}`,
    page: p,
    fetchSitePage: (sp: number) =>
      fetchSearchTerm(axios, baseUrl, cookieHeader, signal, kvStore, query, sp),
  });
};

export const getSearchPosts = async function (params: {
  searchQuery: string;
  page: number;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const posts = await getSearchPostsImpl(params);
  return groupSeriesPosts(keepLongEnough(posts || []));
};

async function dedupeAcrossPages(
  kvStore: any,
  key: string,
  posts: Post[],
  page: number
): Promise<Post[]> {
  if (page === 1) {
    await saveSeen(kvStore, key, posts.map((x) => x.link));
    return posts;
  }
  const seen = await loadSeen(kvStore, key);
  const seenSet = new Set(seen);
  const fresh = posts.filter((x) => !seenSet.has(x.link));
  if (fresh.length > 0) {
    await saveSeen(kvStore, key, [...seen, ...fresh.map((x) => x.link)]);
  }
  return fresh;
}
