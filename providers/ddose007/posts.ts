import { Post, ProviderContext } from "../types";
import config from "../categories.config.json";
import {
  buildDesktopHeaders,
  decodeHtmlEntities,
  normalizeSafeHttpUrl,
  raceWithTimeout,
} from "../http";
import { getBaseUrl, recordRedirect } from "./domain";
import { dedupeAcrossPages } from "../threeD";

"use strict";

function isPvtCdnUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === "pvtcdn.com" || host.endsWith(".pvtcdn.com");
  } catch {
    return false;
  }
}

/**
 * Keep proxy relay ONLY for Post.image thumbnails because Vega's image loader
 * sends no Referer header and pvtcdn.com returns 403 without Referer.
 */
function wrapImageProxy(imageUrl: string, baseUrl: string): string {
  if (!imageUrl) return "";
  if (isPvtCdnUrl(imageUrl)) {
    return `https://vega-tv.vercel.app/api/proxy?url=${encodeURIComponent(
      imageUrl
    )}&referer=${encodeURIComponent(baseUrl + "/")}`;
  }
  return imageUrl;
}

function getCategoryConfig(filter: string) {
  return config.categories.find((c) => c.filter === filter);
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

function parseVideoBlocks($: any, baseUrl: string): Post[] {
  const posts: Post[] = [];
  const seen = new Set<string>();

  $(".video-block").each((_: any, el: any) => {
    const $el = $(el);
    const linkEl = $el.find("a.thumb, a.infos, a").first();
    const titleEl = $el.find("span.title, a.infos").first();
    const imgEl = $el.find("img.video-img, img").first();
    const durationEl = $el.find(".duration").first();

    const rawLink = linkEl.attr("href") || "";
    if (!rawLink || rawLink === "#") return;
    const link = normalizeSafeHttpUrl(rawLink, baseUrl);
    if (!link) return;

    if (seen.has(link)) return;
    seen.add(link);

    const rawImage = pickImageAttr(imgEl);
    const normalizedImage = normalizeSafeHttpUrl(rawImage, baseUrl);
    const image = wrapImageProxy(normalizedImage, baseUrl);

    const rawTitle =
      titleEl.text().trim() ||
      linkEl.attr("title") ||
      imgEl.attr("alt") ||
      "Untitled";
    const title = decodeHtmlEntities(rawTitle).replace(/\s+/g, " ").trim();
    if (!title || title.length < 2) return;

    const rawTag = durationEl.text().trim();
    const tag = rawTag ? decodeHtmlEntities(rawTag).trim() : undefined;

    posts.push({
      title,
      link,
      image,
      tag,
    });
  });

  return posts;
}

export async function getPosts(
  filterOrOptions: any,
  pageArg?: number,
  signalArg?: any,
  providerContextArg?: ProviderContext
): Promise<Post[]> {
  let filter = "";
  let page = 1;
  let signal: any = null;
  let providerContext: ProviderContext | null = null;

  if (
    filterOrOptions &&
    typeof filterOrOptions === "object" &&
    ("providerContext" in filterOrOptions || "page" in filterOrOptions || "filter" in filterOrOptions)
  ) {
    filter = filterOrOptions.filter || "";
    page = filterOrOptions.page || 1;
    signal = filterOrOptions.signal || null;
    providerContext = filterOrOptions.providerContext || null;
  } else {
    filter = filterOrOptions || "";
    page = pageArg || 1;
    signal = signalArg || null;
    providerContext = providerContextArg || null;
  }

  const kvStore = providerContext?.kvStore;
  const axios = providerContext?.axios;
  const cheerio = providerContext?.cheerio;

  if (!axios || !cheerio) return [];

  const curPage = Math.max(1, Math.floor(Number(page)) || 1);
  const baseUrl = await getBaseUrl(kvStore, axios);
  let targetUrl = baseUrl;

  if (!filter || filter === "homepage") {
    targetUrl = curPage === 1 ? `${baseUrl}/` : `${baseUrl}/page/${curPage}/`;
  } else {
    const catCfg = getCategoryConfig(filter);
    if (catCfg) {
      const query = filter === "rel_other" ? "uncle" : (catCfg.title || filter).toLowerCase();
      const q = encodeURIComponent(query);
      targetUrl = curPage === 1 ? `${baseUrl}/?s=${q}` : `${baseUrl}/page/${curPage}/?s=${q}`;
    } else {
      const cleanFilter = filter.replace(/^\/+|\/+$/g, "");
      targetUrl =
        curPage === 1
          ? `${baseUrl}/${cleanFilter}/`
          : `${baseUrl}/${cleanFilter}/page/${curPage}/`;
    }
  }

  try {
    const res = await raceWithTimeout(
      axios.get(targetUrl, {
        signal,
        headers: buildDesktopHeaders(providerContext?.commonHeaders, {
          Referer: `${baseUrl}/`,
        }),
      }),
      8000,
      signal
    );

    recordRedirect(res, baseUrl, kvStore);

    if (!res || typeof res.data !== "string") return [];
    const $ = cheerio.load(res.data);
    const posts = parseVideoBlocks($, baseUrl);
    const deduped = await dedupeAcrossPages(
      kvStore,
      `ddose007:${filter || "homepage"}`,
      posts,
      curPage
    );
    return deduped || [];
  } catch (e: any) {
    return [];
  }
}

export async function getSearchPosts(
  queryOrOptions: any,
  pageArg?: number,
  signalArg?: any,
  providerContextArg?: ProviderContext
): Promise<Post[]> {
  let searchQuery = "";
  let page = 1;
  let signal: any = null;
  let providerContext: ProviderContext | null = null;

  if (
    queryOrOptions &&
    typeof queryOrOptions === "object" &&
    ("providerContext" in queryOrOptions || "page" in queryOrOptions || "searchQuery" in queryOrOptions)
  ) {
    searchQuery = queryOrOptions.searchQuery || "";
    page = queryOrOptions.page || 1;
    signal = queryOrOptions.signal || null;
    providerContext = queryOrOptions.providerContext || null;
  } else {
    searchQuery = queryOrOptions || "";
    page = pageArg || 1;
    signal = signalArg || null;
    providerContext = providerContextArg || null;
  }

  const kvStore = providerContext?.kvStore;
  const axios = providerContext?.axios;
  const cheerio = providerContext?.cheerio;

  const query = String(searchQuery || "").trim();
  if (!axios || !cheerio || !query) return [];

  const curPage = Math.max(1, Math.floor(Number(page)) || 1);
  const baseUrl = await getBaseUrl(kvStore, axios);
  const q = encodeURIComponent(query);

  const targetUrl =
    curPage === 1 ? `${baseUrl}/?s=${q}` : `${baseUrl}/page/${curPage}/?s=${q}`;

  try {
    const res = await raceWithTimeout(
      axios.get(targetUrl, {
        signal,
        headers: buildDesktopHeaders(providerContext?.commonHeaders, {
          Referer: `${baseUrl}/`,
        }),
      }),
      8000,
      signal
    );

    recordRedirect(res, baseUrl, kvStore);

    if (!res || typeof res.data !== "string") return [];
    const $ = cheerio.load(res.data);
    const posts = parseVideoBlocks($, baseUrl);
    const deduped = await dedupeAcrossPages(
      kvStore,
      `ddose007:search:${query.toLowerCase()}`,
      posts,
      curPage
    );
    return deduped || [];
  } catch (e: any) {
    return [];
  }
}
