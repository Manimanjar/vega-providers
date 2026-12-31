import { Info, LinkListGroup, DirectLink, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  decodeHtmlEntities,
  normalizeSafeHttpUrl,
  raceWithTimeout,
} from "../http";
import { getBaseUrl, recordRedirect } from "./domain";
import { upgradeImageUrl } from "./posts";

"use strict";

function parseDurationSeconds(text: string): number {
  if (!text) return 0;
  let totalMinutes = 0;
  const hoursMatch = text.match(/\b(\d+)\s*(?:h|hr|hrs|hours?)\b/i);
  const minsMatch = text.match(/\b(\d+)\s*(?:m|min|mins|minutes?)\b/i);
  if (hoursMatch) totalMinutes += parseInt(hoursMatch[1], 10) * 60;
  if (minsMatch) totalMinutes += parseInt(minsMatch[1], 10);
  return totalMinutes > 0 ? totalMinutes * 60 : 0;
}

function isLinkmakeHost(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === "linkmake.in" || host.endsWith(".linkmake.in");
  } catch {
    return false;
  }
}

function normalizeFilesdlDriveUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.toLowerCase().includes("filesdl") && parsed.pathname.includes("/drive/")) {
      parsed.pathname = parsed.pathname.replace("/drive/", "/cloud/");
      return parsed.href;
    }
  } catch {}
  return rawUrl;
}

function isExcludedLink(href: string, title: string): boolean {
  const lowHref = href.toLowerCase();
  const lowTitle = title.toLowerCase();
  return (
    lowHref.includes("/tg/") ||
    lowHref.includes("t.me/") ||
    lowHref.includes("t.me?") ||
    lowTitle.includes("telegram")
  );
}

async function mapInBatches<T, R>(
  items: T[],
  batchSize: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchRes = await Promise.all(batch.map((item) => fn(item)));
    results.push(...batchRes);
  }
  return results;
}

async function parseLinkmakePage(
  linkmakeUrl: string,
  axios: any,
  cheerio: any,
  commonHeaders: Record<string, string> | undefined,
  isSeries: boolean,
  referer?: string,
  signal?: AbortSignal
): Promise<LinkListGroup[]> {
  try {
    const res = await raceWithTimeout(
      axios.get(linkmakeUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: referer || "https://linkmake.in/",
        }),
        signal,
      }),
      8000,
      signal
    );

    if (!res || typeof res.data !== "string") return [];
    const html = res.data;
    const $ = cheerio.load(html);
    const groups: LinkListGroup[] = [];
    const linkType = isSeries ? "series" : "movie";

    // Check if there are episode markers in the HTML
    // e.g. 🔰~~×××( Episode -01)×××~~🔰
    const hasEpisodes = /Episode\s*[-–]?\s*\d+/i.test(html);

    if (hasEpisodes) {
      const centerDiv = $("center > div").first();
      const containerHtml = centerDiv.length > 0 ? centerDiv.html() || "" : html;

      const epRegex =
        /(?:🔰\s*~*×*\s*\(?\s*)?(Episode\s*[-–]?\s*\d+)(?:\s*\)?\s*~*×*\s*🔰)?([\s\S]*?)(?=(?:🔰\s*~*×*\s*\(?\s*)?Episode\s*[-–]?\s*\d+|$)/gi;
      let match: RegExpExecArray | null;

      while ((match = epRegex.exec(containerHtml)) !== null) {
        const epTitle = match[1].trim();
        const epHtml = match[2];
        const $ep = cheerio.load(`<div>${epHtml}</div>`);
        const epDirectLinks: DirectLink[] = [];
        const seenEpLinks = new Set<string>();

        $ep(".dlink a, a[href*='filesdl'], a[href*='linkmake']").each((_: any, a: any) => {
          const rawHref = $ep(a).attr("href");
          let href = normalizeSafeHttpUrl(rawHref, linkmakeUrl);
          if (!href || href === linkmakeUrl) return;
          let title = decodeHtmlEntities($ep(a).text().trim() || "Watch").replace(/\s+/g, " ").trim();
          if (isExcludedLink(href, title)) return;

          href = normalizeFilesdlDriveUrl(href);
          if (seenEpLinks.has(href)) return;
          seenEpLinks.add(href);

          title = title.replace(/^download\s+/i, "") || "Watch";
          epDirectLinks.push({
            title,
            link: href,
            type: linkType,
          });
        });

        if (epDirectLinks.length > 0) {
          groups.push({
            title: epTitle,
            directLinks: epDirectLinks,
          });
        }
      }
    }

    // If no episode groups found or it's a regular movie
    if (groups.length === 0) {
      const directLinks: DirectLink[] = [];
      const seenLinks = new Set<string>();

      $(".dlink a, a[href*='filesdl'], a[href*='linkmake']").each((_: any, a: any) => {
        const rawHref = $(a).attr("href");
        let href = normalizeSafeHttpUrl(rawHref, linkmakeUrl);
        if (!href || href === linkmakeUrl) return;
        let title = decodeHtmlEntities($(a).text().trim() || "Watch").replace(/\s+/g, " ").trim();
        if (isExcludedLink(href, title)) return;

        href = normalizeFilesdlDriveUrl(href);
        if (seenLinks.has(href)) return;
        seenLinks.add(href);

        title = title.replace(/^download\s+/i, "") || "Watch";
        directLinks.push({
          title,
          link: href,
          type: linkType,
        });
      });

      if (directLinks.length > 0) {
        groups.push({
          title: "All Available Qualities",
          directLinks,
        });
      }
    }

    return groups;
  } catch (err: any) {
    console.error("Linkmake parse error:", err?.message || err);
    return [];
  }
}

export const getMeta = async function ({
  link,
  signal,
  providerContext,
}: {
  link: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Info> {
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) {
    return { title: "Movie", type: "movie", linkList: [] };
  }
  const baseUrl = await getBaseUrl(kvStore, axios);
  const movieUrl = normalizeSafeHttpUrl(link, baseUrl);
  if (!movieUrl) {
    return { title: "Movie", type: "movie", linkList: [] };
  }

  try {
    const res = await raceWithTimeout(
      axios.get(movieUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: `${baseUrl}/`,
        }),
        signal,
      }),
      8000,
      signal
    );

    recordRedirect(res, baseUrl, kvStore);

    if (!res || typeof res.data !== "string") {
      return { title: "Movie", type: "movie", linkList: [] };
    }
    const $ = cheerio.load(res.data);

    const rawTitle =
      $("h2").first().text().trim() ||
      $(".movie-info .fname:contains('Name') span").text().trim() ||
      $("title").text().replace(/»\s*FilmyFly.*/i, "").trim() ||
      "Movie";
    const title = decodeHtmlEntities(rawTitle).replace(/\s+/g, " ").trim() || "Movie";

    const rawImage =
      $('meta[property="og:image"]').attr("content") ||
      $(".movie-cover").attr("src") ||
      "";
    const image = upgradeImageUrl(rawImage, baseUrl);

    const rawSynopsis =
      $(".movie-info .fname:contains('Description') span").text().trim() ||
      $('meta[property="og:description"]').attr("content") ||
      "";
    const synopsis = decodeHtmlEntities(rawSynopsis).replace(/\s+/g, " ").trim();

    // Tags / Genres
    const tags: string[] = [];
    const genreText = $(".movie-info .fname:contains('Genre') span").text().trim();
    if (genreText) {
      genreText.split(",").forEach((g: string) => {
        const clean = decodeHtmlEntities(g).trim();
        if (clean && !tags.includes(clean)) tags.push(clean);
      });
    }

    // Duration
    const durationText = $(".movie-info .fname:contains('Duration') span").text().trim();
    const durationSec = parseDurationSeconds(durationText);

    // Type detection (Series vs Movie)
    const isSeries =
      /Web[- ]?Series|Season|\bS0\d|\bS\d{2}|Episode/i.test(title) ||
      /Web[- ]?Series/i.test(genreText) ||
      /Web[- ]?Series/i.test($(".brcrmb").text());
    const linkType = isSeries ? "series" : "movie";

    // Extract & deduplicate all download button links on the page
    const downloadPageUrls: { title: string; url: string }[] = [];
    const seenDlUrls = new Set<string>();
    $(".dlbtn a, a.bg2, a[href*='linkmake'], a[href*='filesdl']").each(
      (_: any, el: any) => {
        const rawHref = $(el).attr("href");
        const href = normalizeSafeHttpUrl(rawHref, movieUrl);
        if (!href) return;
        const btnText =
          decodeHtmlEntities($(el).text().trim() || "Download Movie")
            .replace(/\s+/g, " ")
            .trim() || "Download Movie";
        if (isExcludedLink(href, btnText)) return;
        if (seenDlUrls.has(href)) return;
        seenDlUrls.add(href);
        downloadPageUrls.push({ title: btnText, url: href });
      }
    );

    const linkList: LinkListGroup[] = [];

    // Follow link protectors in batches of 2 (respects Vega's 4-thread HTTP pool)
    const resolvedLists = await mapInBatches(
      downloadPageUrls.slice(0, 12),
      2,
      async (dl) => {
        if (isLinkmakeHost(dl.url)) {
          const groups = await parseLinkmakePage(
            dl.url,
            axios,
            cheerio,
            commonHeaders,
            isSeries,
            movieUrl,
            signal
          );
          if (groups.length > 0) return groups;
        }
        return [
          {
            title: dl.title,
            directLinks: [
              {
                title: dl.title,
                link: normalizeFilesdlDriveUrl(dl.url),
                type: linkType,
              },
            ],
          },
        ];
      }
    );
    for (const list of resolvedLists) {
      linkList.push(...list);
    }

    // Safety fallback: if no download buttons found, point to movieUrl itself
    if (linkList.length === 0) {
      linkList.push({
        title: "Default Stream",
        directLinks: [
          {
            title,
            link: movieUrl,
            type: linkType,
          },
        ],
      });
    }

    const info: Info = {
      title,
      synopsis: synopsis || `Watch ${title} on FilmyFly.`,
      image,
      poster: image,
      imdbId: "",
      type: linkType,
      tags: tags.length > 0 ? tags : ["Movie"],
      cast: [],
      linkList,
    };

    if (durationSec > 0) info.duration = durationSec;

    return info;
  } catch (err: any) {
    console.error("FilmyFly getMeta error:", err?.message || err);
    return {
      title: "Movie",
      synopsis: "Watch movie on FilmyFly.",
      image: "",
      poster: "",
      imdbId: "",
      type: "movie",
      tags: [],
      cast: [],
      linkList: [],
    };
  }
};
