import { Info, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  decodeHtmlEntities,
  extractFinalUrl,
  isAbortError,
  raceWithTimeout,
} from "../http";
import { getBaseUrl, isSameOrigin, recordRedirect, rewriteToBase } from "./domain";
import { upgradeFaphouseImageUrl } from "./posts";

"use strict";

const FALLBACK_ICON = "https://faphouse.com/favicon.ico";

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

function parseDurationSeconds(text: string): number {
  if (!text) return 0;
  const match = text.match(/\d+:\d{1,2}:\d{2}|\d+:\d{2}/);
  if (!match) return 0;
  const parts = match[0].split(":").map((p) => parseInt(p, 10) || 0);
  let s = 0;
  for (let i = 0; i < parts.length; i++) s = s * 60 + parts[i];
  return s;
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
  const { axios, cheerio, kvStore, commonHeaders } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) {
    return { title: "FapHouse Video", type: "movie", linkList: [] };
  }
  let safeWebUrl = link || "";

  try {
    if (signal && signal.aborted) {
      return { title: "FapHouse Video", type: "movie", linkList: [] };
    }

    const baseUrl = await getBaseUrl(kvStore, axios);
    let targetUrl = link;
    if (!targetUrl.startsWith("http")) {
      targetUrl = `${baseUrl}${targetUrl.startsWith("/") ? "" : "/"}${targetUrl}`;
    } else {
      targetUrl = rewriteToBase(targetUrl, baseUrl);
    }
    safeWebUrl = targetUrl;

    let sessionCookie = "";
    if (isSameOrigin(targetUrl, baseUrl) && kvStore && typeof kvStore.get === "function") {
      try {
        sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
      } catch {}
    }

    const headers = buildDesktopHeaders(commonHeaders, {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      Referer: `${baseUrl}/`,
      ...(isSameOrigin(targetUrl, baseUrl)
        ? { Cookie: buildCookieHeader(sessionCookie) }
        : {}),
    });

    const res = await raceWithTimeout<any>(
      axios.get(targetUrl, {
        headers,
        signal,
        timeout: 10000,
        maxRedirects: 3,
      }),
      10000,
      signal
    );

    const finalUrl = extractFinalUrl(res, targetUrl);
    if (finalUrl) {
      await recordRedirect(kvStore, targetUrl, finalUrl);
    }

    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html) {
      throw new Error("Empty HTML response");
    }
    const $ = cheerio.load(html);

    // Title
    let title =
      $("h1").first().text().trim() ||
      $("meta[property='og:title']").attr("content") ||
      $("title").text().trim() ||
      "FapHouse Video";
    title = decodeHtmlEntities(title).replace(/\s*\|\s*Faphouse.*$/i, "").trim();

    // Poster / Image (scope [data-poster-src] strictly to player container)
    const posterAttr =
      $("meta[property='og:image']").attr("content") ||
      $("video#video-trailer").attr("poster") ||
      $("video#video-trailer[data-poster-src]").attr("data-poster-src") ||
      $(".video-player [data-poster-src], .player [data-poster-src], #player [data-poster-src]")
        .first()
        .attr("data-poster-src") ||
      $("img.t-i").first().attr("src") ||
      "";
    const poster = upgradeFaphouseImageUrl(posterAttr);

    // Synopsis / Description
    let synopsis =
      $("meta[property='og:description']").attr("content") ||
      $("meta[name='description']").attr("content") ||
      "";
    synopsis = decodeHtmlEntities(synopsis).trim();
    if (!synopsis) {
      synopsis = `Watch ${title} in HD on FapHouse.`;
    }

    // Tags / Categories (scoped strictly to video info section, never navbar/related)
    const tags: string[] = [];
    $(".video-info-details__categories a.vid-c[href*='/c/']").each((_: any, a: any) => {
      const t = $(a).text().trim();
      if (t && !tags.includes(t) && !t.includes("All") && t.length < 30) {
        tags.push(t);
      }
    });

    // Cast / Models / Studios (scoped strictly to video info section)
    const cast: string[] = [];
    $(
      ".video-info-details__studio-link, .video-info-details__categories a.vid-c[href*='/models/'], .video-info-details__categories a.vid-c[href*='/pornstars/']"
    ).each((_: any, a: any) => {
      const name = $(a).text().trim();
      if (name && !cast.includes(name) && !name.includes("Join") && !name.includes("See more")) {
        cast.push(name);
      }
    });

    let durationSec = 0;
    let hasDuration = false;
    const views = 1500;

    // Extract structured JSON if present (allow attributes before id and single/double quotes)
    const vsMatch = html.match(
      /<script\b[^>]*\bid=(["'])view-state-data\1[^>]*>([\s\S]*?)<\/script>/i
    );
    if (vsMatch && vsMatch[2]) {
      try {
        const vs = JSON.parse(vsMatch[2]);
        if (vs && typeof vs === "object" && vs.video && typeof vs.video === "object") {
          if (typeof vs.video.duration === "number" && vs.video.duration > 0) {
            durationSec = vs.video.duration;
            hasDuration = true;
          }
          if (Array.isArray(vs.video.pornstarNames)) {
            vs.video.pornstarNames.forEach((n: string) => {
              if (n && !cast.includes(n)) cast.push(n);
            });
          }
          if (vs.video.studioName && !cast.includes(vs.video.studioName)) {
            cast.push(vs.video.studioName);
          }
        }
      } catch {}
    }

    // Fallback duration parse from HTML only if structured JSON did not supply one
    if (!hasDuration) {
      const durEl = $(".t-vi span, .video-info__duration").first().text().trim();
      if (durEl) {
        const parsed = parseDurationSeconds(durEl);
        if (parsed > 0) {
          durationSec = parsed;
          hasDuration = true;
        }
      }
    }

    if (!hasDuration) {
      durationSec = 600;
    }

    return {
      title,
      synopsis,
      image: poster,
      poster: poster,
      imdbId: "",
      type: "movie",
      tags: tags.length > 0 ? tags : ["HD", "Adult"],
      cast: cast,
      rating: "8.5/10",
      views,
      duration: durationSec,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: title || "Watch Full Video",
              link: safeWebUrl,
              type: "movie",
            },
          ],
        },
      ],
    };
  } catch (err) {
    if (isAbortError(err, signal)) {
      return { title: "FapHouse Video", type: "movie", linkList: [] };
    }
    // Fail-safe fallback to prevent any synopsis crashes in Vega App
    const fallbackTitle = "FapHouse Video";
    return {
      title: fallbackTitle,
      synopsis: `Watch ${fallbackTitle} on FapHouse.`,
      image: FALLBACK_ICON,
      poster: FALLBACK_ICON,
      imdbId: "",
      type: "movie",
      tags: ["HD", "Adult"],
      cast: [],
      rating: "8.0/10",
      views: 1000,
      duration: 600,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: fallbackTitle,
              link: safeWebUrl,
              type: "movie",
            },
          ],
        },
      ],
    };
  }
};
