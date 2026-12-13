import { Stream, ProviderContext } from "../types";
import {
  getBaseUrl,
  recordRedirect,
  rewriteToBase,
  CANDIDATE_MIRRORS,
} from "./domain";

"use strict";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
// The mobile page carries the plain, playable stream URLs (the desktop page
// only carries ciphered xplayerSettings URLs). Use a mobile UA so the site
// serves the mobile layout with its <noscript> video tag and HLS preload.
const MOBILE_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

const MAX_STREAM_ATTEMPTS = 2;

function toMobileUrl(desktopUrl: string): string {
  try {
    const u = new URL(desktopUrl);
    if (!u.hostname.startsWith("m.")) {
      u.hostname = `m.${u.hostname}`;
    }
    return u.toString();
  } catch (e) {
    return desktopUrl;
  }
}

/**
 * Builds the mobile-page URLs to try, in order: the active mirror first,
 * then every other known mirror. Some videos' mobile pages carry no stream
 * URLs on one mirror but do on another, so a cross-mirror fallback is
 * required for reliable playback.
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
    } catch (e) {}
  }
  // Also try the plain desktop URL's mobile form on the default domain.
  try {
    const u = new URL(targetUrl);
    u.host = new URL("https://xhamster.com").host;
    add(toMobileUrl(u.toString()));
  } catch (e) {}
  return candidates;
}

export const getStream = async function ({
  link,
  type,
  signal,
  providerContext,
}: {
  link: string;
  type: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Stream[]> {
  const { axios, cheerio, kvStore } = providerContext;
  const streams: Stream[] = [];

  try {
    const baseUrl = await getBaseUrl(kvStore, axios);
    let targetUrl = link;
    if (!targetUrl.startsWith("http")) {
      targetUrl = `${baseUrl}${targetUrl.startsWith("/") ? "" : "/"}${targetUrl}`;
    }
    targetUrl = rewriteToBase(targetUrl, baseUrl);
    const mobileCandidates = buildMobileCandidates(targetUrl);

    let sessionCookie = "";
    if (kvStore && typeof kvStore.get === "function") {
      try {
        sessionCookie = String((await kvStore.get("sessionCookie")) || "")
          .replace(/^cookie\s*:\s*/i, "")
          .replace(/[\r\n\t]+/g, " ")
          .trim();
      } catch (e) {}
    }
    const cookieHeader = sessionCookie;

    const defaultHeaders = {
      Referer: targetUrl,
      "User-Agent": DEFAULT_USER_AGENT,
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    };

    const parseStreamHtml = (html: string) => {
      const $ = cheerio.load(html);
      let foundHls = "";
      let foundMp4 = "";

      const preload = $("link[rel='preload'][as='fetch'][href*='.m3u8']")
        .first()
        .attr("href");
      if (preload && preload.startsWith("http")) {
        foundHls = preload.trim();
      }
      if (!foundHls) {
        const m3u8Match = html.match(/https?:\/\/[^\s"'<>]*?\.m3u8/i);
        if (m3u8Match && m3u8Match[0].includes("xhcdn.com")) {
          foundHls = m3u8Match[0].trim();
        }
      }

      const noscriptMatch = html.match(/<noscript>\s*<video[^>]*src="([^"]+)"/i);
      if (noscriptMatch && noscriptMatch[1].startsWith("http")) {
        foundMp4 = noscriptMatch[1].trim();
      }
      if (!foundMp4) {
        const mp4Match = html.match(/https?:\/\/[^\s"'<>]*?\.h264\.mp4/i);
        if (mp4Match && !mp4Match[0].includes(".m3u8")) {
          foundMp4 = mp4Match[0].trim();
        }
      }
      return { hls: foundHls, mp4: foundMp4 };
    };

    const raceMirrors = mobileCandidates.slice(0, 4);
    const raceResult = await new Promise<{ hls: string; mp4: string } | null>((resolve) => {
      let resolved = false;
      let pending = raceMirrors.length;
      if (pending === 0) {
        resolve(null);
        return;
      }
      let bestFallbackMp4 = "";

      const attemptMirror = (mobileUrl: string, attempt: number) => {
        if (resolved || signal?.aborted) {
          pending--;
          if (pending === 0 && !resolved) {
            resolve(bestFallbackMp4 ? { hls: "", mp4: bestFallbackMp4 } : null);
          }
          return;
        }
        axios
          .get(mobileUrl, {
            headers: {
              "User-Agent": MOBILE_USER_AGENT,
              Accept:
                "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
              Referer: targetUrl,
              ...(cookieHeader ? { Cookie: cookieHeader } : {}),
            },
            signal,
            timeout: 8000,
            maxRedirects: 3,
          })
          .then((res: any) => {
            if (resolved) return;
            if (res.request && res.request.responseURL) {
              recordRedirect(kvStore, mobileUrl, res.request.responseURL).catch(() => {});
            }
            const parsed = parseStreamHtml(res.data || "");
            if (parsed.hls) {
              resolved = true;
              resolve(parsed);
              return;
            }
            if (parsed.mp4 && !bestFallbackMp4) {
              bestFallbackMp4 = parsed.mp4;
            }
            if (attempt < MAX_STREAM_ATTEMPTS && !signal?.aborted) {
              setTimeout(() => attemptMirror(mobileUrl, attempt + 1), 300);
              return;
            }
            pending--;
            if (pending === 0 && !resolved) {
              resolve(bestFallbackMp4 ? { hls: "", mp4: bestFallbackMp4 } : null);
            }
          })
          .catch(() => {
            if (resolved) return;
            if (attempt < MAX_STREAM_ATTEMPTS && !signal?.aborted) {
              setTimeout(() => attemptMirror(mobileUrl, attempt + 1), 300);
              return;
            }
            pending--;
            if (pending === 0 && !resolved) {
              resolve(bestFallbackMp4 ? { hls: "", mp4: bestFallbackMp4 } : null);
            }
          });
      };

      for (const mobileUrl of raceMirrors) {
        attemptMirror(mobileUrl, 1);
      }
    });

    const hlsUrl = raceResult?.hls || "";
    const mp4Url = raceResult?.mp4 || "";

    if (hlsUrl) {
      streams.push({
        server: "XHamster HLS",
        link: hlsUrl,
        type: "m3u8",
        quality: "1080p",
        headers: defaultHeaders,
      });
    } else if (mp4Url) {
      const qualMatch = mp4Url.match(/\/(\d+)p\.h264\.mp4/i);
      const qual = qualMatch ? `${qualMatch[1]}p` : "480p";
      streams.push({
        server: `XHamster Direct (${qual})`,
        link: mp4Url,
        type: "mp4",
        quality: qual,
        headers: defaultHeaders,
      });
    }

    return streams;
  } catch (err) {
    return [];
  }
};
