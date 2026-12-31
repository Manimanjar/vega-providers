import { Info, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  decodeHtmlEntities,
  normalizeSafeHttpUrl,
  raceWithTimeout,
} from "../http";
import { getBaseUrl, recordRedirect } from "./domain";

"use strict";

function isPvtCdnUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === "pvtcdn.com" || host.endsWith(".pvtcdn.com");
  } catch {
    return false;
  }
}

export async function getMeta(
  linkOrOptions: any,
  providerContextArg?: ProviderContext
): Promise<Info> {
  let link = "";
  let signal: any = null;
  let providerContext: ProviderContext | null = null;

  if (
    linkOrOptions &&
    typeof linkOrOptions === "object" &&
    ("providerContext" in linkOrOptions || "link" in linkOrOptions)
  ) {
    link = linkOrOptions.link || "";
    signal = linkOrOptions.signal || null;
    providerContext = linkOrOptions.providerContext || null;
  } else {
    link = linkOrOptions || "";
    providerContext = providerContextArg || null;
  }

  const kvStore = providerContext?.kvStore;
  const axios = providerContext?.axios;
  const cheerio = providerContext?.cheerio;

  if (!axios || !cheerio || !link) {
    return {
      title: "Video",
      type: "movie",
      linkList: [],
    };
  }

  const baseUrl = await getBaseUrl(kvStore, axios);
  const safeLink = normalizeSafeHttpUrl(link, baseUrl);
  if (!safeLink) {
    return {
      title: "Video",
      type: "movie",
      linkList: [],
    };
  }

  try {
    const res = await raceWithTimeout(
      axios.get(safeLink, {
        signal,
        headers: buildDesktopHeaders(providerContext?.commonHeaders, {
          Referer: `${baseUrl}/`,
        }),
      }),
      8000,
      signal
    );

    recordRedirect(res, baseUrl, kvStore);

    if (!res || typeof res.data !== "string") {
      return { title: "Video", type: "movie", linkList: [] };
    }
    const $ = cheerio.load(res.data);

    const rawTitle =
      $('meta[itemprop="name"]').attr("content") ||
      $('meta[property="og:title"]').attr("content") ||
      $(".video-title h1").first().text().trim() ||
      $("h1").first().text().trim() ||
      $("title").text().replace(/\s*\|\s*DDose007.*$/i, "").trim() ||
      "Video";

    const title = decodeHtmlEntities(rawTitle).replace(/\s+/g, " ").trim() || "Video";

    const rawSynopsis =
      $('meta[itemprop="description"]').attr("content") ||
      $('meta[property="og:description"]').attr("content") ||
      $(".video-details, .entry-content").first().text().trim() ||
      "";
    const synopsis = decodeHtmlEntities(rawSynopsis).replace(/\s+/g, " ").trim();

    const rawImage =
      $('meta[itemprop="thumbnailUrl"]').attr("content") ||
      $('meta[property="og:image"]').attr("content") ||
      $(".video-player img").first().attr("src") ||
      "";
    let image = normalizeSafeHttpUrl(rawImage, baseUrl);
    if (image && isPvtCdnUrl(image)) {
      image = `https://vega-tv.vercel.app/api/proxy?url=${encodeURIComponent(
        image
      )}&referer=${encodeURIComponent(baseUrl + "/")}`;
    }

    const tags: string[] = [];
    $('.video-cat-tag a, a[rel="tag"]').each((_: any, el: any) => {
      const t = decodeHtmlEntities(
        $(el).clone().children().remove().end().text().trim()
      ).trim();
      if (t && !tags.includes(t)) tags.push(t);
    });

    const info: Info = {
      title,
      synopsis,
      image,
      poster: image,
      imdbId: "",
      type: "movie",
      tags: tags.length > 0 ? tags : undefined,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title,
              link: safeLink,
              type: "movie",
            },
          ],
        },
      ],
    };

    return info;
  } catch (e: any) {
    return {
      title: "Video",
      type: "movie",
      linkList: [],
    };
  }
}
