import { Info, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  decodeHtmlEntities,
  extractFinalUrl,
  isAbortError,
  normalizeSafeHttpUrl,
  raceWithTimeout,
} from "../http";
import { getBaseUrl, isSameOrigin, recordRedirect, rewriteToBase } from "./domain";

"use strict";

const MAX_META_ATTEMPTS = 2;
const META_TIMEOUT_MS = 8000;

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
}

function parseViews(raw: any): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, Math.floor(raw));
  }
  if (typeof raw === "string") {
    const cleaned = raw.replace(/,/g, "").trim();
    const n = parseInt(cleaned, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }
  return 0;
}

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
    return { title: "XHamster Video", type: "movie", linkList: [] };
  }
  let safeWebUrl = link || "";

  try {
    if (signal && signal.aborted) {
      return { title: "XHamster Video", type: "movie", linkList: [] };
    }

    const baseUrl = await getBaseUrl(kvStore, axios);
    let targetUrl = link;
    if (!targetUrl.startsWith("http")) {
      targetUrl = `${baseUrl}${targetUrl.startsWith("/") ? "" : "/"}${targetUrl}`;
    } else {
      targetUrl = rewriteToBase(targetUrl, baseUrl);
    }
    safeWebUrl = targetUrl;

    const sameOrigin = isSameOrigin(targetUrl, baseUrl);
    let sessionCookie = "";
    if (sameOrigin && kvStore && typeof kvStore.get === "function") {
      try {
        sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
      } catch {}
    }

    const headers = buildDesktopHeaders(commonHeaders, {
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      Referer: `${baseUrl}/`,
      ...(sameOrigin && sessionCookie ? { Cookie: sessionCookie } : {}),
    });

    // Retry once when XHamster serves an empty ~55KB JS shell without window.initials
    let html = "";
    let lastErr: any = null;
    for (let attempt = 1; attempt <= MAX_META_ATTEMPTS; attempt++) {
      if (signal && signal.aborted) {
        return { title: "XHamster Video", type: "movie", linkList: [] };
      }
      try {
        const res = await raceWithTimeout<any>(
          axios.get(targetUrl, {
            headers,
            signal,
            timeout: META_TIMEOUT_MS,
            maxRedirects: 3,
          }),
          META_TIMEOUT_MS,
          signal
        );

        const finalUrl = extractFinalUrl(res, targetUrl);
        if (finalUrl) {
          await recordRedirect(kvStore, targetUrl, finalUrl);
        }

        const body = res && typeof res.data === "string" ? res.data : "";
        html = body;
        if (body && body.includes("window.initials")) {
          break;
        }
      } catch (err) {
        lastErr = err;
        if (isAbortError(err, signal) || isNonRetryableStatus(err)) {
          throw err;
        }
      }
      if (attempt < MAX_META_ATTEMPTS && !(signal && signal.aborted)) {
        await abortableSleep(500, signal);
      }
    }

    if (!html) {
      throw lastErr || new Error("Empty HTML response");
    }

    const $ = cheerio.load(html);
    const initials = parseInitials(html);
    const vm = (initials && initials.videoModel) || {};

    // Title
    let title =
      String(vm.title || "").trim() ||
      $("meta[property='og:title']").attr("content") ||
      $("title").text().trim() ||
      "XHamster Video";
    title = decodeHtmlEntities(title).replace(/\s*\|\s*XHamster.*$/i, "").trim();

    // Poster / Image
    const rawPoster =
      String(vm.imageURL || vm.thumbURL || "").trim() ||
      $("meta[property='og:image']").attr("content") ||
      "";
    const poster = normalizeSafeHttpUrl(rawPoster);

    // Synopsis / Description
    let synopsis =
      String(vm.description || "").trim() ||
      $("meta[property='og:description']").attr("content") ||
      "";
    synopsis = decodeHtmlEntities(synopsis).trim();
    if (!synopsis) {
      synopsis = `Watch ${title} on XHamster.`;
    }

    // Tags + cast from the videoTagsComponent (categories, tags, pornstars).
    const tags: string[] = [];
    const cast: string[] = [];
    const tagList =
      (initials &&
        initials.videoTagsComponent &&
        initials.videoTagsComponent.tags) ||
      [];
    if (Array.isArray(tagList)) {
      for (const t of tagList) {
        if (!t || typeof t !== "object") continue;
        const name = String(t.name || "").trim();
        if (!name) continue;
        if (t.isPornstar) {
          if (!cast.includes(name)) cast.push(name);
        } else if (t.isCategory || t.isTag) {
          if (!tags.includes(name) && tags.length < 15) tags.push(name);
        }
      }
    }
    // Channel / uploader as cast.
    const landingName =
      vm.landing && vm.landing.name ? String(vm.landing.name).trim() : "";
    if (landingName && !cast.includes(landingName)) cast.push(landingName);
    const authorName =
      vm.author && vm.author.name ? String(vm.author.name).trim() : "";
    if (authorName && !cast.includes(authorName)) cast.push(authorName);

    // Views / duration / rating.
    const views = parseViews(vm.views);
    const duration =
      typeof vm.duration === "number"
        ? vm.duration
        : parseInt(String(vm.duration || "").replace(/,/g, ""), 10) || 0;
    let rating = "";
    const ratingVal =
      vm.rating && typeof vm.rating.value === "number"
        ? vm.rating.value
        : null;
    if (ratingVal !== null && ratingVal > 0) {
      rating = `${(ratingVal / 10).toFixed(1)}/10`;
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
      rating: rating || "8.0/10",
      views,
      duration,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: title || "Watch Video",
              link: safeWebUrl,
              type: "movie",
            },
          ],
        },
      ],
    };
  } catch (err) {
    if (isAbortError(err, signal)) {
      return { title: "XHamster Video", type: "movie", linkList: [] };
    }
    // Fail-safe fallback to prevent any synopsis crashes in Vega App
    const fallbackTitle = "XHamster Video";
    return {
      title: fallbackTitle,
      synopsis: `Watch ${fallbackTitle} on XHamster.`,
      image: "https://xhamster.com/favicon.ico",
      poster: "https://xhamster.com/favicon.ico",
      imdbId: "",
      type: "movie",
      tags: ["HD", "Adult"],
      cast: [],
      rating: "8.0/10",
      views: 0,
      duration: 0,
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
