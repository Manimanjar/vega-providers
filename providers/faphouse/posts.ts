import { Post, ProviderContext } from "../types";
import { getBaseUrl, recordRedirect } from "./domain";
import config from "../categories.config.json";
import {
  dedupeAcrossPages,
  getPooledCategoryPage,
  getPooledSearchPage,
  keepLongEnough,
  THREE_D_KEYWORD_STRINGS,
} from "../threeD";
import { groupSeriesPosts } from "../series";

"use strict";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
}

function getConfigCategory(filter: string) {
  return config.categories.find((c) => c.filter === filter);
}

export function upgradeFaphouseImageUrl(
  src: string,
  srcset?: string,
  posterSrc?: string
): string {
  // Always use signed high-res URLs as-is (data-poster-src or srcset 2x);
  // never mutate dimensions in signed /a/<hmac>/... URLs (returns HTTP 405).
  if (posterSrc && typeof posterSrc === "string" && posterSrc.startsWith("http")) {
    return posterSrc;
  }

  if (srcset && typeof srcset === "string") {
    const match2x = srcset.match(/(https?:\/\/[^\s,]+)\s+2x/);
    if (match2x && match2x[1]) return match2x[1];
  }

  if (!src || typeof src !== "string") return "";
  let clean = src.trim();
  if (clean.startsWith("//")) clean = "https:" + clean;
  return clean;
}

function parseCards($: any, baseUrl: string): Post[] {
  const posts: Post[] = [];
  const seen = new Set<string>();

  $("a.t-vl").each((_: any, el: any) => {
    const $el = $(el);
    let rawHref = $el.attr("href") || "";
    if (!rawHref) return;

    let cleanHref = rawHref.split("#")[0].trim();
    if (!cleanHref.includes("/videos/")) return;
    if (cleanHref.endsWith("/vr") || cleanHref === "/videos") return;

    let fullLink = cleanHref.startsWith("http")
      ? cleanHref
      : `${baseUrl}${cleanHref.startsWith("/") ? "" : "/"}${cleanHref}`;

    if (seen.has(fullLink)) return;
    seen.add(fullLink);

    // Image extraction
    const img = $el.find("img.t-i, img").first();
    const poster = $el.find("[data-poster-src]").attr("data-poster-src") || "";
    const srcset = img.attr("srcset") || "";
    const src = img.attr("src") || "";
    const finalImage = upgradeFaphouseImageUrl(src, srcset, poster);

    // Title extraction
    const cardRoot = $el.closest(".thumb, .t-m").parent();
    let title =
      cardRoot.find("a.t-tv").first().text().trim() ||
      cardRoot.find(".t-tc").first().attr("title") ||
      img.attr("alt") ||
      $el.attr("title") ||
      "";
    title = title.replace(/\s+/g, " ").trim();

    // Duration and quality badge (combined into cornerTag so Vega displays both)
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

    const durationText = durationSpan || (/\d+:\d+/.test(viText) ? viText.match(/\d+:\d+/)?.[0] || "" : "");
    let durationSec = 0;
    if (durationText) {
      const hms = durationText.match(/(\d+):(\d{1,2}):(\d{2})/);
      const ms = durationText.match(/(\d+):(\d{2})/);
      if (hms) {
        durationSec = parseInt(hms[1], 10) * 3600 + parseInt(hms[2], 10) * 60 + parseInt(hms[3], 10);
      } else if (ms) {
        durationSec = parseInt(ms[1], 10) * 60 + parseInt(ms[2], 10);
      }
    }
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

async function getCookieHeader(kvStore: any): Promise<string> {
  let sessionCookie = "";
  if (kvStore && typeof kvStore.get === "function") {
    try {
      sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
    } catch (e) {}
  }
  return sessionCookie
    ? `siteMode=desktop; locale=en; ${sessionCookie}`
    : "siteMode=desktop; locale=en;";
}

async function fetchPath(
  axios: any,
  cheerio: any,
  kvStore: any,
  baseUrl: string,
  finalPath: string,
  signal?: AbortSignal
): Promise<Post[]> {
  const requestUrl = `${baseUrl}${finalPath.startsWith("/") ? "" : "/"}${finalPath}`;
  try {
    const cookieHeader = await getCookieHeader(kvStore);
    const res = await axios.get(requestUrl, {
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        Referer: `${baseUrl}/`,
        Cookie: cookieHeader,
      },
      signal,
      timeout: 10000,
      maxRedirects: 3,
    });

    if (res.request && res.request.responseURL) {
      await recordRedirect(kvStore, requestUrl, res.request.responseURL);
    }

    const html = res.data || "";
    const $ = cheerio.load(html);
    return parseCards($, baseUrl);
  } catch (err) {
    return [];
  }
}

async function fetchSearchTerm(
  axios: any,
  cheerio: any,
  kvStore: any,
  baseUrl: string,
  term: string,
  page: number,
  signal?: AbortSignal
): Promise<Post[]> {
  const p = Math.max(1, page || 1);
  const path = `/search/videos?q=${encodeURIComponent(term)}${p > 1 ? `&page=${p}` : ""}`;
  return fetchPath(axios, cheerio, kvStore, baseUrl, path, signal);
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
  const { axios, cheerio, kvStore } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);

  let only3D = false;
  if (kvStore && typeof kvStore.get === "function") {
    try {
      only3D = !!(await kvStore.get("only3D"));
    } catch (e) {}
  }

  const configCat = getConfigCategory(filter);

  if (only3D) {
    if (!filter || filter === "trending" || filter === "homepage" || filter === "/c/3d/videos") {
      return getPooledSearchPage({
        kvStore,
        query: "faphouse_3d_home",
        page: p,
        terms: THREE_D_KEYWORD_STRINGS,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(axios, cheerio, kvStore, baseUrl, term, sp, signal),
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
        query: `faphouse_3d_cat_${filter}`,
        page: p,
        terms: catTerms,
        fetchTermPage: (term: string, sp: number) =>
          fetchSearchTerm(axios, cheerio, kvStore, baseUrl, term, sp, signal),
      });
    }

    const catSlug = filter
      .replace(/^\/c\//, "")
      .replace(/\/videos.*$/, "")
      .replace(/^(?:genre|tag):/, "")
      .replace(/^\//, "")
      .replace(/[-_]+/g, " ")
      .trim();
    const catTerms = catSlug ? [`${catSlug} 3d`, `${catSlug} animation`] : THREE_D_KEYWORD_STRINGS;
    return getPooledSearchPage({
      kvStore,
      query: `faphouse_3d_slug_${catSlug || "all"}`,
      page: p,
      terms: catTerms,
      fetchTermPage: (term: string, sp: number) =>
        fetchSearchTerm(axios, cheerio, kvStore, baseUrl, term, sp, signal),
    });
  }

  // Normal mode (3D toggle OFF): blood-relation multi-query categories use pooled pagination
  if (configCat && configCat.mode === "keep_existing") {
    const famPosts = await fetchSearchTerm(axios, cheerio, kvStore, baseUrl, "family", p, signal);
    return dedupeAcrossPages(kvStore, "faphouse:family", famPosts, p);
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
          fetchSearchTerm(axios, cheerio, kvStore, baseUrl, term, sitePage, signal)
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
      filter: `faphouse_${filter}`,
      page: p,
      fetchTermPage,
    });
  }

  let path = "/videos";
  if (!filter || filter === "trending" || filter === "homepage") {
    path = p === 1 ? "/" : "/videos";
  } else if (filter.startsWith("/")) {
    path = filter;
  } else if (filter.startsWith("genre:") || filter.startsWith("tag:")) {
    const slug = filter.split(":")[1];
    path = `/c/${slug}/videos`;
  } else {
    path = `/c/${filter}/videos`;
  }

  const sep = path.includes("?") ? "&" : "?";
  const finalPath = p > 1 ? `${path}${sep}page=${p}` : path;
  const directPosts = await fetchPath(axios, cheerio, kvStore, baseUrl, finalPath, signal);
  return dedupeAcrossPages(kvStore, `faphouse:${filter || "trending"}`, directPosts, p);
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
  const { axios, cheerio, kvStore } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const p = Math.max(1, page || 1);

  const query = (searchQuery || "").trim();
  if (!query) return [];

  let only3D = false;
  if (kvStore && typeof kvStore.get === "function") {
    try {
      only3D = !!(await kvStore.get("only3D"));
    } catch (e) {}
  }

  if (only3D) {
    const terms = THREE_D_KEYWORD_STRINGS.map((kw: string) => `${query} ${kw}`);
    return getPooledSearchPage({
      kvStore,
      query: `faphouse_3d:${query}`,
      page: p,
      terms,
      fetchTermPage: (term: string, sp: number) =>
        fetchSearchTerm(axios, cheerio, kvStore, baseUrl, term, sp, signal),
    });
  }

  return getPooledSearchPage({
    kvStore,
    query: `faphouse:${query}`,
    page: p,
    fetchSitePage: (sp: number) =>
      fetchSearchTerm(axios, cheerio, kvStore, baseUrl, query, sp, signal),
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
