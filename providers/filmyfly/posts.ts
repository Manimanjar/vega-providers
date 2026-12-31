import { Post, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  decodeHtmlEntities,
  normalizeSafeHttpUrl,
  raceWithTimeout,
} from "../http";
import { getBaseUrl, recordRedirect } from "./domain";

"use strict";

const SEARCH_API_ENDPOINT = "https://webfind.filmyflydla.space";

function extractYearOrQuality(title: string): string {
  if (!title) return "";
  const yearMatch = title.match(/\b(20[0-2]\d|19[89]\d)\b/);
  const qualMatch = title.match(/\b(2160p|1080p|720p|480p|4K|HD|HEVC|WEB-DL|BluRay|HQCam)\b/i);
  if (yearMatch && qualMatch) return `${yearMatch[1]} • ${qualMatch[1].toUpperCase()}`;
  if (yearMatch) return yearMatch[1];
  if (qualMatch) return qualMatch[1].toUpperCase();
  return "";
}

function slug(title: string): string {
  const s = String(title || "")
    .replace(/[()]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s !== "" ? s : "item";
}

export function upgradeImageUrl(url: unknown, baseUrl?: string): string {
  if (typeof url !== "string" || !url.trim()) return "";
  let clean = normalizeSafeHttpUrl(url, baseUrl);
  if (!clean) return "";
  // Upgrade low-res thumbnail paths (e.g. 60-65-2x) to HD poster paths (280-380-3x)
  clean = clean.replace(/\/webp\/\d+-\d+-[12]x-/, "/webp/280-380-3x-");
  return clean;
}

function pickImageAttr(imgEl: any): string {
  const candidates = [
    imgEl.attr("data-src"),
    imgEl.attr("data-lazy-src"),
    imgEl.attr("src"),
  ];
  for (const c of candidates) {
    if (typeof c === "string") {
      const trimmed = c.trim();
      if (trimmed && !trimmed.toLowerCase().startsWith("data:")) {
        return trimmed;
      }
    }
  }
  return "";
}

function parseCards(
  $: any,
  containerSelectorOrEl: any,
  baseUrl: string,
  seen: Set<string> = new Set<string>()
): Post[] {
  const posts: Post[] = [];

  $(containerSelectorOrEl).each((_: any, el: any) => {
    const $el = $(el);
    const linkEl = $el.find("a.row-thumb-link").first();
    const titleLinkEl = $el.find("a[href*='/movie/']").last();
    const rawLink = linkEl.attr("href") || titleLinkEl.attr("href") || "";
    const link = normalizeSafeHttpUrl(rawLink, baseUrl);
    if (!link) return;

    if (seen.has(link)) return;
    seen.add(link);

    const imgEl = $el.find("img.row-thumb, img").first();
    const image = upgradeImageUrl(pickImageAttr(imgEl), baseUrl);

    const rawTitle =
      $el.find(".row-title").first().text().trim() ||
      imgEl.attr("alt") ||
      titleLinkEl.text().trim() ||
      "Untitled";
    const title = decodeHtmlEntities(rawTitle).replace(/\s+/g, " ").trim() || "Untitled";

    const rawTag = $el.find(".row-badge").first().text().trim();
    const tag = rawTag ? decodeHtmlEntities(rawTag).trim() : undefined;
    const cornerTag = extractYearOrQuality(title) || undefined;

    posts.push({
      title,
      link,
      image,
      tag,
      cornerTag,
    });
  });

  return posts;
}

export const getPosts = async function ({
  filter,
  page,
  signal,
  providerContext,
}: {
  filter?: string;
  page: number;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  if (!providerContext || !providerContext.axios || !providerContext.cheerio) {
    return [];
  }
  const { axios, cheerio, commonHeaders, kvStore } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const curPage = Math.max(1, Math.floor(Number(page)) || 1);

  // Genre filter route (via fast Search API)
  if (filter && filter.startsWith("genre:")) {
    const genre = filter.replace("genre:", "").trim();
    return getSearchPosts({
      searchQuery: genre,
      page: curPage,
      signal,
      providerContext,
    });
  }

  // Determine target URL
  let targetUrl = `${baseUrl}/`;
  const isTrending = filter === "trending";

  if (isTrending) {
    if (curPage > 1) return []; // Trending is single page on homepage
    targetUrl = `${baseUrl}/`;
  } else if (!filter || filter === "latest") {
    targetUrl = curPage > 1 ? `${baseUrl}/?page=${curPage}` : `${baseUrl}/`;
  } else if (filter.startsWith("/")) {
    const sep = filter.includes("?") ? "&" : "?";
    targetUrl = curPage > 1 ? `${baseUrl}${filter}${sep}page=${curPage}` : `${baseUrl}${filter}`;
  } else {
    const sep = filter.includes("?") ? "&" : "?";
    targetUrl = curPage > 1 ? `${baseUrl}/${filter}${sep}page=${curPage}` : `${baseUrl}/${filter}`;
  }

  try {
    const res = await raceWithTimeout(
      axios.get(targetUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: `${baseUrl}/`,
        }),
        signal,
      }),
      8000,
      signal
    );

    recordRedirect(res, baseUrl, kvStore);

    if (!res || typeof res.data !== "string") return [];
    const $ = cheerio.load(res.data);

    if (isTrending) {
      // Find trending section only, deduplicating across elements with a shared Set
      const trendingCards: Post[] = [];
      const seen = new Set<string>();
      let inTrending = false;

      $("main > *").each((_: any, el: any) => {
        const text = $(el).text();
        if (text.includes("Trending Movies & Web Series")) {
          inTrending = true;
          return;
        }
        if (text.includes("Latest Movies") || text.includes("Select Category")) {
          inTrending = false;
          return;
        }
        if (inTrending && $(el).hasClass("A10")) {
          const parsed = parseCards($, el, baseUrl, seen);
          if (parsed.length > 0) trendingCards.push(...parsed);
        }
      });

      if (trendingCards.length > 0) return trendingCards;
    }

    // Default: return all .A10 cards
    return parseCards($, ".A10", baseUrl);
  } catch (err: any) {
    console.error("FilmyFly getPosts error:", err?.message || err);
    return [];
  }
};

export const getSearchPosts = async function ({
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
  if (!providerContext || !providerContext.axios || !providerContext.cheerio) {
    return [];
  }
  const { axios, cheerio, commonHeaders, kvStore } = providerContext;
  const baseUrl = await getBaseUrl(kvStore, axios);
  const curPage = Math.max(1, Math.floor(Number(page)) || 1);
  const query = String(searchQuery || "").trim();

  if (!query) return [];

  // 1. Try High-Speed Search API (Pure JSON)
  try {
    const apiUrl = `${SEARCH_API_ENDPOINT}/search?q=${encodeURIComponent(
      query
    )}&page=${curPage}&per_page=20`;

    const res = await raceWithTimeout(
      axios.get(apiUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Accept: "application/json",
          Referer: `${baseUrl}/`,
        }),
        signal,
      }),
      8000,
      signal
    );

    if (res && res.data && Array.isArray(res.data.results)) {
      const posts: Post[] = [];
      const seen = new Set<string>();

      for (const item of res.data.results) {
        if (!item || typeof item.filmyfly !== "string" && typeof item.filmyfly !== "number") {
          continue;
        }
        const idPart = String(item.filmyfly).trim();
        if (!idPart) continue;

        const title = decodeHtmlEntities(item.title || "Untitled").replace(/\s+/g, " ").trim() || "Untitled";
        const itemSlug = slug(title);
        const rawLink = `${baseUrl}/movie/${encodeURIComponent(idPart)}/${encodeURIComponent(itemSlug)}.html`;
        const link = normalizeSafeHttpUrl(rawLink, baseUrl);
        if (!link || seen.has(link)) continue;
        seen.add(link);

        const image = upgradeImageUrl(item.poster, baseUrl);

        posts.push({
          title,
          link,
          image,
          tag: item.foldern ? decodeHtmlEntities(String(item.foldern)).trim() : undefined,
          cornerTag: extractYearOrQuality(title) || undefined,
        });
      }

      // Return immediately even when empty — don't fall through to slow HTML scrape on legitimate empty results
      return posts;
    }
  } catch (apiErr: any) {
    // API failed or returned network error, fallback to web HTML scrape below
  }

  // 2. Fallback: Scrape HTML Search Page
  try {
    const searchUrl = `${baseUrl}/search.html?search=${encodeURIComponent(
      query
    )}&page=${curPage}`;

    const res = await raceWithTimeout(
      axios.get(searchUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: `${baseUrl}/`,
        }),
        signal,
      }),
      8000,
      signal
    );

    recordRedirect(res, baseUrl, kvStore);

    if (!res || typeof res.data !== "string") return [];
    const $ = cheerio.load(res.data);
    return parseCards($, ".A10", baseUrl);
  } catch (err: any) {
    console.error("FilmyFly search fallback error:", err?.message || err);
    return [];
  }
};
