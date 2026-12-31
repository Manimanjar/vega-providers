import { Stream, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  buildMediaHeaders,
  decodeHtmlEntities,
  extractFinalUrl,
  isAbortError,
  normalizeSafeHttpUrl,
  raceWithTimeout,
} from "../http";
import { getBaseUrl, isSameOrigin, recordRedirect, rewriteToBase } from "./domain";

"use strict";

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

function unescapeJsonUrls(html: string): string {
  return html
    .replace(/\\\//g, "/")
    .replace(/\\u002f/gi, "/")
    .replace(/\\u0026/gi, "&");
}

function isPreviewThumbUrl(url: string): boolean {
  return /thumb-[a-z0-9-]*\.fhcdnmedia\.online|\/heat-preview\/|\/preview\/big-|fh_heatmap_preview/i.test(
    url
  );
}

function cleanUrl(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  // Stop before HTML-entity-encoded quotes (&quot;, &apos;, &#34;, &#39;) or JSON delimiters.
  const cut = raw
    .trim()
    .split(/&quot;|&apos;|&#0*34;|&#0*39;|&#x0*22;|&#x0*27;|["'<>\\\]\s]/i)[0];
  const decoded = decodeHtmlEntities(cut).split(/["'<>\\\]\s,]/)[0];
  return normalizeSafeHttpUrl(decoded);
}

function collectMediaUrls(html: string, ext: "m3u8" | "mp4"): string[] {
  const unescaped = unescapeJsonUrls(html);
  const re =
    ext === "m3u8"
      ? /https?:\/\/[^\\"'<>\s]+?\.m3u8(?:[^\\"'<>\s]*)/gi
      : /https?:\/\/[^\\"'<>\s]+?\.mp4(?:[^\\"'<>\s]*)/gi;
  const out: string[] = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = re.exec(unescaped)) !== null) {
    const cleaned = cleanUrl(match[0]);
    if (!cleaned || isPreviewThumbUrl(cleaned) || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
  }
  return out;
}

function extractVideoObjUrls(video: any): { hls: string[]; mp4: string[] } {
  const hls: string[] = [];
  const mp4: string[] = [];
  if (!video || typeof video !== "object") return { hls, mp4 };

  const inspect = (val: any) => {
    if (typeof val === "string") {
      const url = cleanUrl(val);
      if (!url) return;
      if (/\.m3u8(?:$|\?)/i.test(url) && !hls.includes(url)) hls.push(url);
      else if (/\.mp4(?:$|\?)/i.test(url) && !mp4.includes(url)) mp4.push(url);
    } else if (Array.isArray(val)) {
      for (const item of val) inspect(item);
    } else if (val && typeof val === "object") {
      for (const key of Object.keys(val)) {
        if (/url|src|source|hls|stream|video|file/i.test(key)) {
          inspect(val[key]);
        }
      }
    }
  };

  inspect(video);
  return { hls, mp4 };
}

export const getStream = async function ({
  link,
  type,
  signal,
  isDownload,
  providerContext,
}: {
  link: string;
  type: string;
  signal: AbortSignal;
  isDownload?: boolean;
  providerContext: ProviderContext;
}): Promise<Stream[]> {
  const { axios, cheerio, kvStore, commonHeaders } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) return [];
  if (signal && signal.aborted) return [];

  try {
    const baseUrl = await getBaseUrl(kvStore, axios);
    let targetUrl = link;
    if (!targetUrl.startsWith("http")) {
      targetUrl = `${baseUrl}${targetUrl.startsWith("/") ? "" : "/"}${targetUrl}`;
    } else {
      targetUrl = rewriteToBase(targetUrl, baseUrl);
    }

    // Only attach sessionCookie when targetUrl matches baseUrl origin
    const sameOrigin = isSameOrigin(targetUrl, baseUrl);
    let sessionCookie = "";
    if (sameOrigin && kvStore && typeof kvStore.get === "function") {
      try {
        sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
      } catch {}
    }

    const pageHeaders = buildDesktopHeaders(commonHeaders, {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      Referer: `${baseUrl}/`,
      ...(sameOrigin ? { Cookie: buildCookieHeader(sessionCookie) } : {}),
    });

    const res = await raceWithTimeout<any>(
      axios.get(targetUrl, {
        headers: pageHeaders,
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
    if (!html) return [];
    const $ = cheerio.load(html);

    // Clean playback headers for CDN URLs (never leak site session cookies to CDN)
    const mediaHeaders = buildMediaHeaders({
      referer: `${baseUrl}/`,
    });

    // 1. Inspect view-state-data for access flag & already-present player URLs.
    //    Do NOT send a blind mutating POST /api/unlock/video/${videoId} or assume 200 unlocks.
    let isFullAccess = false;
    let vsHlsUrls: string[] = [];
    let vsMp4Urls: string[] = [];

    const vsMatch = html.match(
      /<script\b[^>]*\bid=(["'])view-state-data\1[^>]*>([\s\S]*?)<\/script>/i
    );
    if (vsMatch && vsMatch[2]) {
      try {
        const vs = JSON.parse(vsMatch[2]);
        if (vs && typeof vs === "object" && vs.video && typeof vs.video === "object") {
          if (vs.video.videoViewAllowed === true) {
            isFullAccess = true;
          }
          const extracted = extractVideoObjUrls(vs.video);
          vsHlsUrls = extracted.hls;
          vsMp4Urls = extracted.mp4;
        }
      } catch {}
    }

    // 2. Extract HLS streams (prefer non-trailer URLs when full URL exists)
    const htmlHlsUrls = collectMediaUrls(html, "m3u8");
    const allHls = Array.from(new Set([...vsHlsUrls, ...htmlHlsUrls]));
    const fullHls = allHls.filter((u) => !/\/trailer\//i.test(u));
    const chosenHls = fullHls.length > 0 ? fullHls : [];

    const hlsStreams: Stream[] = [];
    if (chosenHls.length > 0) {
      hlsStreams.push({
        server: isFullAccess
          ? "FapHouse HLS Full Stream"
          : "FapHouse HLS Stream",
        link: chosenHls[0],
        type: "m3u8",
        quality: "Auto",
        headers: mediaHeaders,
      });
    }

    // 3. Extract direct MP4 source (prefer non-trailer URLs when full URL exists)
    const tagCandidates = [
      $("video#video-trailer source").first().attr("src") || "",
      $("video#video-trailer").attr("data-fallback") || "",
      $("video source").first().attr("src") || "",
      $("link[as='fetch'][href*='.mp4']").first().attr("href") || "",
    ]
      .map(cleanUrl)
      .filter(Boolean);

    const htmlMp4Urls = collectMediaUrls(html, "mp4");
    const allMp4 = Array.from(new Set([...vsMp4Urls, ...tagCandidates, ...htmlMp4Urls])).filter(
      (u) => !isPreviewThumbUrl(u)
    );
    const fullMp4 = allMp4.filter((u) => !/\/trailer\//i.test(u));
    const videoCdnMp4 = allMp4.filter((u) => /video-[a-z0-9-]*\.fhcdnmedia\.online/i.test(u));
    const rawSource = fullMp4.length > 0 ? fullMp4[0] : videoCdnMp4[0] || allMp4[0] || "";

    const mp4Streams: Stream[] = [];
    const addedMp4Urls = new Set<string>();
    const addMp4 = (server: string, url: string, quality: string) => {
      if (!url || addedMp4Urls.has(url)) return;
      addedMp4Urls.add(url);
      mp4Streams.push({
        server,
        link: url,
        type: "mp4",
        quality,
        headers: mediaHeaders,
      });
    };

    if (rawSource) {
      const qualMatch = rawSource.match(/\/trailer\/(\d+)\.mp4/i);
      const isTrailerPattern = Boolean(qualMatch);
      const detectedQual = qualMatch ? qualMatch[1] : "";
      const isFullMp4 = !/\/trailer\//i.test(rawSource);
      const labelPrefix = isFullAccess || isFullMp4
        ? "FapHouse Direct CDN"
        : "FapHouse Preview (Free Trailer)";

      // ONLY probe candidate qualities if rawSource matches /trailer/<q>.mp4
      if (isTrailerPattern) {
        const candidateQualities = ["2160", "1080", "720", "480"];
        const toProbe: { q: string; url: string }[] = [];
        for (const q of candidateQualities) {
          const qUrl = rawSource.replace(/\/trailer\/\d+\.mp4/i, `/trailer/${q}.mp4`);
          if (qUrl !== rawSource) {
            toProbe.push({ q, url: qUrl });
          }
        }

        // Probe in batches of 2 to stay within Vega v6's 4-thread pool
        for (let i = 0; i < toProbe.length; i += 2) {
          if (signal && signal.aborted) break;
          const batch = toProbe.slice(i, i + 2);
          const results = await Promise.all(
            batch.map(async ({ q, url }) => {
              try {
                const headRes = await raceWithTimeout<any>(
                  axios.head(url, {
                    headers: mediaHeaders,
                    timeout: 3000,
                    signal,
                    validateStatus: (s: number) => s >= 200 && s < 400,
                  }),
                  3000,
                  signal
                );
                if (headRes && headRes.status >= 200 && headRes.status < 400) {
                  return { q, url, ok: true };
                }
              } catch {}
              return { q, url, ok: false };
            })
          );
          for (const r of results) {
            if (r.ok) {
              addMp4(`${labelPrefix} (${r.q}p)`, r.url, `${r.q}p`);
            }
          }
        }
      }

      // Always keep rawSource MP4 as fallback even if HLS matched or HEAD probes returned 405
      const fallbackQual = detectedQual ? `${detectedQual}p` : "Auto";
      const fallbackServer = detectedQual
        ? `${labelPrefix} (${detectedQual}p)`
        : labelPrefix;
      addMp4(fallbackServer, rawSource, fallbackQual);
    }

    // When downloading, put direct MP4 streams first ahead of HLS.
    return isDownload ? [...mp4Streams, ...hlsStreams] : [...hlsStreams, ...mp4Streams];
  } catch (err) {
    if (isAbortError(err, signal)) return [];
    return [];
  }
};
