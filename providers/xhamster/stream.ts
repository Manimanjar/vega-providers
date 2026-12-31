import { Stream, ProviderContext } from "../types";
import {
  ANDROID_CHROME_UA,
  buildMediaHeaders,
  buildMobileHeaders,
  decodeHtmlEntities,
  isAbortError,
  normalizeSafeHttpUrl,
  raceWithTimeout,
} from "../http";
import {
  CANDIDATE_MIRRORS,
  getBaseUrl,
  isSameOrigin,
  rewriteToBase,
} from "./domain";

"use strict";

const MAX_STREAM_ATTEMPTS = 2;
const STREAM_TIMEOUT_MS = 8000;

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
}

function unescapeJsonUrls(html: string): string {
  return html
    .replace(/\\\//g, "/")
    .replace(/\\u002f/gi, "/")
    .replace(/\\u0026/gi, "&");
}

function cleanUrl(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  return normalizeSafeHttpUrl(decodeHtmlEntities(raw.trim()));
}

function isPreferredHlsHost(urlStr: string): boolean {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return (
      host === "xhmediacdn.com" ||
      host.endsWith(".xhmediacdn.com") ||
      host === "xhcdn.com" ||
      host.endsWith(".xhcdn.com")
    );
  } catch {
    return false;
  }
}

/**
 * Converts a desktop XHamster URL to its mobile equivalent, stripping any
 * leading `www.` so we never produce `m.www.xhamster.com`.
 */
function toMobileUrl(desktopUrl: string): string {
  try {
    const u = new URL(desktopUrl);
    const bareHost = u.hostname.toLowerCase().replace(/^www\./, "");
    u.hostname = bareHost.startsWith("m.") ? bareHost : `m.${bareHost}`;
    return u.toString();
  } catch {
    return desktopUrl;
  }
}

function isMobileForBase(mobileUrl: string, baseUrl: string): boolean {
  if (isSameOrigin(mobileUrl, baseUrl)) return true;
  try {
    const mHost = new URL(mobileUrl).hostname.toLowerCase();
    const bHost = new URL(baseUrl).hostname.toLowerCase().replace(/^www\./, "");
    return mHost === `m.${bHost}`;
  } catch {
    return false;
  }
}

/**
 * Builds the mobile-page URLs to try, in order: the active mirror first,
 * then every other known mirror.
 */
function buildMobileCandidates(targetUrl: string): string[] {
  const candidates: string[] = [];
  const add = (u: string) => {
    if (u && !candidates.includes(u)) candidates.push(u);
  };
  add(toMobileUrl(targetUrl));
  for (const mirror of CANDIDATE_MIRRORS) {
    try {
      const mirrorHost = new URL(mirror).host;
      const u = new URL(targetUrl);
      u.host = mirrorHost;
      add(toMobileUrl(u.toString()));
    } catch {}
  }
  try {
    const u = new URL(targetUrl);
    u.host = new URL("https://xhamster.com").host;
    add(toMobileUrl(u.toString()));
  } catch {}
  return candidates;
}

function pickBestMp4(candidates: string[]): string {
  if (candidates.length === 0) return "";
  const scored = candidates.map((url) => {
    let score = 0;
    if (/\.h264\.mp4/i.test(url)) score += 10000;
    const qMatch = url.match(/\/(\d{3,4})p(?:\.h264)?\.mp4/i);
    if (qMatch) score += parseInt(qMatch[1], 10);
    if (/\/(?:trailer|preview)\//i.test(url) || /_preview/i.test(url)) score -= 5000;
    return { url, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].url;
}

function isNonRetryableStatus(err: any): boolean {
  const status = err && err.response && err.response.status;
  return status === 403 || status === 404 || status === 429;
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
    const mobileCandidates = buildMobileCandidates(targetUrl);

    let sessionCookie = "";
    if (kvStore && typeof kvStore.get === "function") {
      try {
        sessionCookie = normalizeCookie(await kvStore.get("sessionCookie"));
      } catch {}
    }

    // Clean playback headers for CDN URLs (never leak site session cookies to CDN)
    const mediaHeaders = buildMediaHeaders({
      referer: `${baseUrl}/`,
      userAgent: ANDROID_CHROME_UA,
    });

    const parseStreamHtml = (html: string) => {
      const $ = cheerio.load(html);
      const unescaped = unescapeJsonUrls(html);

      // --- HLS extraction ---
      const hlsCandidates: string[] = [];
      const addHls = (raw: string) => {
        const u = cleanUrl(raw);
        if (u && !hlsCandidates.includes(u)) hlsCandidates.push(u);
      };

      const preload = $("link[rel='preload'][as='fetch'][href*='.m3u8']")
        .first()
        .attr("href");
      if (preload) addHls(preload);

      const m3u8Re = /https?:\/\/[^\\"'<>\s]+?\.m3u8(?:[^\\"'<>\s]*)/gi;
      let m3u8Match: RegExpExecArray | null;
      while ((m3u8Match = m3u8Re.exec(unescaped)) !== null) {
        addHls(m3u8Match[0]);
      }

      const preferredHls = hlsCandidates.find(isPreferredHlsHost);
      const httpsHls = hlsCandidates.find((u) => u.startsWith("https://"));
      const foundHls = preferredHls || httpsHls || hlsCandidates[0] || "";

      // --- MP4 extraction ---
      const mp4Candidates: string[] = [];
      const addMp4 = (raw: string) => {
        const u = cleanUrl(raw);
        if (u && !/\.m3u8(?:$|\?)/i.test(u) && !mp4Candidates.includes(u)) {
          mp4Candidates.push(u);
        }
      };

      // Check <noscript> for <video src="..."> and <source src="..."> (single or double quotes)
      $("noscript").each((_: any, el: any) => {
        const inner = $(el).html() || $(el).text() || "";
        if (!inner) return;
        const innerRe = /<(?:video|source)\b[^>]*\bsrc=(["'])([^"']+\.mp4[^"']*)\1/gi;
        let m: RegExpExecArray | null;
        while ((m = innerRe.exec(inner)) !== null) {
          addMp4(m[2]);
        }
      });

      const directVideoSrc =
        $("video source[src*='.mp4']").first().attr("src") ||
        $("video[src*='.mp4']").first().attr("src") ||
        "";
      if (directVideoSrc) addMp4(directVideoSrc);

      const mp4Re = /https?:\/\/[^\\"'<>\s]+?\.mp4(?:[^\\"'<>\s]*)/gi;
      let mp4Match: RegExpExecArray | null;
      while ((mp4Match = mp4Re.exec(unescaped)) !== null) {
        addMp4(mp4Match[0]);
      }

      const foundMp4 = pickBestMp4(mp4Candidates);
      return { hls: foundHls, mp4: foundMp4 };
    };

    const raceMirrors = mobileCandidates.slice(0, 4);
    const raceResult = await new Promise<{ hls: string; mp4: string } | null>(
      (resolve) => {
        let resolved = false;
        let pending = raceMirrors.length;
        const timers: any[] = [];
        let bestHls = "";
        let bestMp4 = "";

        const finish = (result: { hls: string; mp4: string } | null) => {
          if (resolved) return;
          resolved = true;
          for (const t of timers) clearTimeout(t);
          if (signal && typeof signal.removeEventListener === "function") {
            signal.removeEventListener("abort", onAbort);
          }
          resolve(result);
        };

        const onAbort = () => {
          finish(bestHls || bestMp4 ? { hls: bestHls, mp4: bestMp4 } : null);
        };

        if (pending === 0) {
          resolve(null);
          return;
        }

        if (signal && typeof signal.addEventListener === "function") {
          signal.addEventListener("abort", onAbort, { once: true });
        }

        const attemptMirror = (mobileUrl: string, attempt: number) => {
          if (resolved || (signal && signal.aborted)) {
            pending--;
            if (pending === 0) {
              finish(bestHls || bestMp4 ? { hls: bestHls, mp4: bestMp4 } : null);
            }
            return;
          }

          const sendCookie = Boolean(
            sessionCookie && isMobileForBase(mobileUrl, baseUrl)
          );
          const mobileHeaders = buildMobileHeaders(commonHeaders, {
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            Referer: `${baseUrl}/`,
            ...(sendCookie ? { Cookie: sessionCookie } : {}),
          });

          // NEVER call recordRedirect with mobileUrl (would poison desktop baseUrl).
          raceWithTimeout<any>(
            axios.get(mobileUrl, {
              headers: mobileHeaders,
              signal,
              timeout: STREAM_TIMEOUT_MS,
              maxRedirects: 3,
            }),
            STREAM_TIMEOUT_MS,
            signal
          )
            .then((res: any) => {
              if (resolved) return;
              const html = res && typeof res.data === "string" ? res.data : "";
              if (html) {
                const parsed = parseStreamHtml(html);
                if (parsed.hls && !bestHls) bestHls = parsed.hls;
                if (parsed.mp4 && !bestMp4) bestMp4 = parsed.mp4;
                if (bestHls && bestMp4) {
                  finish({ hls: bestHls, mp4: bestMp4 });
                  return;
                }
                if (bestHls && attempt >= MAX_STREAM_ATTEMPTS) {
                  finish({ hls: bestHls, mp4: bestMp4 });
                  return;
                }
              }
              if (attempt < MAX_STREAM_ATTEMPTS && !(signal && signal.aborted)) {
                timers.push(
                  setTimeout(() => attemptMirror(mobileUrl, attempt + 1), 300)
                );
                return;
              }
              pending--;
              if (pending === 0) {
                finish(bestHls || bestMp4 ? { hls: bestHls, mp4: bestMp4 } : null);
              }
            })
            .catch((err: any) => {
              if (resolved) return;
              if (
                !isAbortError(err, signal) &&
                !isNonRetryableStatus(err) &&
                attempt < MAX_STREAM_ATTEMPTS &&
                !(signal && signal.aborted)
              ) {
                timers.push(
                  setTimeout(() => attemptMirror(mobileUrl, attempt + 1), 300)
                );
                return;
              }
              pending--;
              if (pending === 0) {
                finish(bestHls || bestMp4 ? { hls: bestHls, mp4: bestMp4 } : null);
              }
            });
        };

        for (const mobileUrl of raceMirrors) {
          attemptMirror(mobileUrl, 1);
        }
      }
    );

    const hlsUrl = raceResult?.hls || "";
    const mp4Url = raceResult?.mp4 || "";
    const streams: Stream[] = [];

    const hlsStream: Stream | null = hlsUrl
      ? {
          server: "XHamster HLS",
          link: hlsUrl,
          type: "m3u8",
          quality: "Auto",
          headers: mediaHeaders,
        }
      : null;

    let mp4Stream: Stream | null = null;
    if (mp4Url) {
      const qualMatch = mp4Url.match(/\/(\d{3,4})p(?:\.h264)?\.mp4/i);
      const qual = qualMatch ? `${qualMatch[1]}p` : "Auto";
      mp4Stream = {
        server: `XHamster Direct (${qual})`,
        link: mp4Url,
        type: "mp4",
        quality: qual,
        headers: mediaHeaders,
      };
    }

    // Emit BOTH HLS and direct MP4. Put MP4 first when downloading.
    if (isDownload) {
      if (mp4Stream) streams.push(mp4Stream);
      if (hlsStream) streams.push(hlsStream);
    } else {
      if (hlsStream) streams.push(hlsStream);
      if (mp4Stream) streams.push(mp4Stream);
    }

    return streams;
  } catch (err) {
    if (isAbortError(err, signal)) return [];
    return [];
  }
};
