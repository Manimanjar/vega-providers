import { Stream, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  buildMediaHeaders,
  decodeHtmlEntities,
  extractFinalUrl,
  normalizeSafeHttpUrl,
  raceWithTimeout,
} from "../http";
import { getBaseUrl, recordRedirect } from "./domain";

"use strict";

function detectStreamType(url: string): "m3u8" | "mkv" | "mp4" {
  const clean = String(url || "").split("#")[0].split("?")[0].toLowerCase();
  if (clean.endsWith(".m3u8") || /\.m3u8(?:\b|[/?&#])/i.test(url)) return "m3u8";
  if (clean.endsWith(".mkv") || /\.mkv(?:\b|[/?&#])/i.test(url)) return "mkv";
  return "mp4";
}

function detectQuality(hint: string, url: string): string {
  const text = `${hint || ""} ${url || ""}`;
  if (/\b(?:2160p?|4k|uhd)\b/i.test(text)) return "2160";
  if (/\b(?:1080p?|fhd)\b/i.test(text)) return "1080";
  if (/\b(?:720p?)\b/i.test(text)) return "720";
  if (/\b(?:480p?|sd)\b/i.test(text)) return "480";
  if (/\b(?:360p?)\b/i.test(text)) return "360";
  return "auto";
}

function qualityLabel(q: string): string {
  return q && q !== "auto" ? `${q}p` : "HD";
}

function qualityRank(q?: string): number {
  if (q === "2160") return 5;
  if (q === "1080") return 4;
  if (q === "720") return 3;
  if (q === "480") return 2;
  if (q === "360") return 1;
  return 0;
}

export async function getStream(
  linkOrOptions: any,
  typeArg?: string,
  signalArg?: any,
  providerContextArg?: ProviderContext,
  isDownloadArg?: boolean
): Promise<Stream[]> {
  let link = "";
  let signal: any = null;
  let providerContext: ProviderContext | null = null;
  let isDownload = false;

  if (
    linkOrOptions &&
    typeof linkOrOptions === "object" &&
    ("providerContext" in linkOrOptions || "link" in linkOrOptions)
  ) {
    link = linkOrOptions.link || "";
    signal = linkOrOptions.signal || null;
    providerContext = linkOrOptions.providerContext || null;
    isDownload = Boolean(linkOrOptions.isDownload);
  } else {
    link = linkOrOptions || "";
    signal = signalArg || null;
    providerContext = providerContextArg || null;
    isDownload = Boolean(isDownloadArg);
  }

  const kvStore = providerContext?.kvStore;
  const axios = providerContext?.axios;
  const cheerio = providerContext?.cheerio;

  if (!axios || !cheerio || !link) return [];

  const baseUrl = await getBaseUrl(kvStore, axios);
  const safeLink = normalizeSafeHttpUrl(link, baseUrl);
  if (!safeLink) return [];

  try {
    const pageRes = await raceWithTimeout(
      axios.get(safeLink, {
        signal,
        headers: buildDesktopHeaders(providerContext?.commonHeaders, {
          Referer: `${baseUrl}/`,
        }),
      }),
      8000,
      signal
    );

    recordRedirect(pageRes, baseUrl, kvStore);

    if (!pageRes || typeof pageRes.data !== "string") return [];
    const pageHtml = pageRes.data;
    const finalUrl = extractFinalUrl(pageRes, safeLink);
    let effectiveOrigin = baseUrl;
    try {
      effectiveOrigin = new URL(finalUrl).origin.replace(/\/+$/, "");
    } catch {}

    const $ = cheerio.load(pageHtml);
    const streams: Stream[] = [];
    const seen = new Set<string>();
    const mediaHeaders = buildMediaHeaders({ referer: `${effectiveOrigin}/` });

    const pushStream = (rawUrl: string, qualityHint = "") => {
      const decoded = decodeHtmlEntities(rawUrl);
      const safeUrl = normalizeSafeHttpUrl(decoded, finalUrl);
      if (!safeUrl || seen.has(safeUrl)) return;
      if (/\.(?:mp4|mkv|m3u8)\.(?:jpe?g|png|webp|gif|html?|svg|ico)(?:[?#]|$)/i.test(safeUrl)) {
        return;
      }
      seen.add(safeUrl);
      const sType = detectStreamType(safeUrl);
      const q = detectQuality(qualityHint, safeUrl);
      streams.push({
        server: `Ddose Direct (${qualityLabel(q)})`,
        link: safeUrl,
        type: sType,
        quality: q,
        headers: mediaHeaders,
      });
    };

    // 1. Check direct contentURL in metadata
    const contentUrl = $('meta[itemprop="contentURL"]').attr("content") || "";
    if (contentUrl) pushStream(contentUrl);

    // 2. Collect ALL valid <source> tags
    $("source").each((_: any, el: any) => {
      const $el = $(el);
      const src = $el.attr("src") || "";
      if (!src || !/\.(?:mp4|mkv|m3u8)(?:[?#]|$)/i.test(src)) return;
      const hint = [
        $el.attr("label"),
        $el.attr("res"),
        $el.attr("data-res"),
        $el.attr("title"),
      ]
        .filter(Boolean)
        .join(" ");
      pushStream(src, hint);
    });

    // 3. Regex match for pvtcdn / ddose007 media URLs (preserving query params like ?token=...&expires=...)
    if (streams.length === 0) {
      const pvtRe =
        /https?:\/\/[a-zA-Z0-9_.-]*(?:pvtcdn\.com|ddose007\.[a-z]{2,15})[^\s"'<>);,\\]*\.(?:mp4|mkv|m3u8)(?!\.(?:jpe?g|png|webp|gif|html?|svg|ico)\b)(?:\?[^\s"'<>);,\\]*)?/gi;
      let m: RegExpExecArray | null;
      while ((m = pvtRe.exec(pageHtml)) !== null) {
        pushStream(m[0]);
      }
    }

    // 4. Fallback regex for any direct .mp4 / .mkv / .m3u8 URL
    if (streams.length === 0) {
      const anyMediaRe =
        /https?:\/\/[^\s"'<>);,\\]+\.(?:mp4|mkv|m3u8)(?!\.(?:jpe?g|png|webp|gif|html?|svg|ico)\b)(?:\?[^\s"'<>);,\\]*)?/gi;
      let m: RegExpExecArray | null;
      while ((m = anyMediaRe.exec(pageHtml)) !== null) {
        pushStream(m[0]);
      }
    }

    streams.sort((a, b) => {
      if (isDownload) {
        const aDirect = a.type === "mp4" || a.type === "mkv" ? 1 : 0;
        const bDirect = b.type === "mp4" || b.type === "mkv" ? 1 : 0;
        if (aDirect !== bDirect) return bDirect - aDirect;
      }
      return qualityRank(b.quality) - qualityRank(a.quality);
    });

    return streams;
  } catch (e: any) {
    return [];
  }
}
