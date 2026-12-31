import { Stream, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  buildMediaHeaders,
  decodeHtmlEntities,
  extractFinalUrl,
  isAbortError,
  normalizeSafeHttpUrl,
  normalizeValidOrigin,
  raceWithTimeout,
} from "../http";

const DEFAULT_BASE_URL = "https://www.xvideos.com";
const BASE_CACHE_KEY = "xvideos_baseUrlCacheV1";
const XVIDEOS_HOST_RE = /(?:^|\.)xvideos\d*\.com$/i;
let memoryCache = { data: null as any, expiresAt: 0 };

async function getBase(kvStore: any): Promise<{ baseUrl: string; hasOverride: boolean }> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      const validCustom = normalizeValidOrigin(custom);
      if (validCustom) {
        return { baseUrl: validCustom, hasOverride: true };
      }
    } catch (e) {}
  }

  const now = Date.now();
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learned = await kvStore.get("xvideos_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: XVIDEOS_HOST_RE });
      if (validLearned) {
        return { baseUrl: validLearned, hasOverride: false };
      }
    } catch (e) {}
  }

  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["xvideos"];
    const validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: XVIDEOS_HOST_RE,
    });
    if (validMem) {
      return { baseUrl: validMem, hasOverride: false };
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached =
          typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validCached = normalizeValidOrigin(String(cached.url), {
            allowedHostRe: XVIDEOS_HOST_RE,
          });
          if (validCached) {
            return { baseUrl: validCached, hasOverride: false };
          }
        }
      }
    } catch (e) {}
  }

  return { baseUrl: DEFAULT_BASE_URL, hasOverride: false };
}

function raceStreamMirrors(
  candidateBases: string[],
  pathPart: string,
  axios: any,
  commonHeaders: any,
  signal?: AbortSignal,
  maxAttemptsPerMirror = 2
): Promise<{ html: string; workingBase: string } | null> {
  return new Promise((resolve) => {
    let resolved = false;
    let pending = candidateBases.length;
    const timers: any[] = [];

    const finish = (val: { html: string; workingBase: string } | null) => {
      if (resolved) return;
      resolved = true;
      for (const t of timers) clearTimeout(t);
      resolve(val);
    };

    if (pending === 0 || signal?.aborted) {
      finish(null);
      return;
    }

    const attemptMirror = (curBase: string, attempt: number) => {
      if (resolved || signal?.aborted) {
        pending--;
        if (pending === 0 && !resolved) finish(null);
        return;
      }
      const targetUrl = `${curBase}${pathPart}`;
      const reqHeaders = buildDesktopHeaders(commonHeaders, {
        Referer: `${curBase}/`,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      });
      raceWithTimeout(
        axios.get(targetUrl, {
          headers: reqHeaders,
          signal,
          timeout: 4500,
          maxRedirects: 5,
        }),
        4500,
        signal
      )
        .then((res: any) => {
          if (resolved) return;
          if (
            res &&
            typeof res.data === "string" &&
            res.data.includes("html5player")
          ) {
            const finalUrl = extractFinalUrl(res, curBase);
            const validOrigin = normalizeValidOrigin(finalUrl, {
              allowedHostRe: XVIDEOS_HOST_RE,
            });
            finish({ html: res.data, workingBase: validOrigin || curBase });
            return;
          }
          pending--;
          if (pending === 0 && !resolved) finish(null);
        })
        .catch((err: any) => {
          if (resolved) return;
          if (isAbortError(err, signal)) {
            finish(null);
            return;
          }
          const status = err?.response?.status;
          if (!signal?.aborted && !status && attempt < maxAttemptsPerMirror) {
            const timer = setTimeout(() => attemptMirror(curBase, attempt + 1), 150);
            timers.push(timer);
            return;
          }
          pending--;
          if (pending === 0 && !resolved) finish(null);
        });
    };

    for (const curBase of candidateBases) {
      attemptMirror(curBase, 1);
    }
  });
}

function cleanExtractedUrl(raw: string | undefined, baseUrl: string): string {
  if (!raw) return "";
  return normalizeSafeHttpUrl(decodeHtmlEntities(raw).trim(), baseUrl);
}

export const getStream = async function (params: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const { link, signal, providerContext, isDownload } = params || ({} as any);
  const { axios, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !link) return [];
  if (signal?.aborted) return [];

  const { baseUrl, hasOverride } = await getBase(kvStore);

  let pathPart = String(link || "").trim();
  if (/^https?:\/\//i.test(pathPart) || pathPart.startsWith("//")) {
    try {
      const parsed = new URL(pathPart.startsWith("//") ? "https:" + pathPart : pathPart);
      pathPart = parsed.pathname + parsed.search;
    } catch (e) {}
  }
  if (!pathPart.startsWith("/")) {
    pathPart = "/" + pathPart;
  }

  const candidateBases = [
    baseUrl,
    DEFAULT_BASE_URL,
    "https://www.xvideos3.com",
    "https://www.xvideos2.com",
  ].filter((b, idx, arr) => b && arr.indexOf(b) === idx);

  try {
    let winner = await raceStreamMirrors(candidateBases, pathPart, axios, commonHeaders, signal);
    if (!winner && !signal?.aborted) {
      winner = await raceStreamMirrors(candidateBases, pathPart, axios, commonHeaders, signal, 1);
    }
    if (!winner) return [];

    const { html, workingBase } = winner;
    if (!hasOverride && kvStore && typeof kvStore.set === "function" && workingBase) {
      const validLearned = normalizeValidOrigin(workingBase, {
        allowedHostRe: XVIDEOS_HOST_RE,
      });
      if (validLearned) {
        await Promise.resolve(kvStore.set("xvideos_learnedDomain", validLearned)).catch(() => {});
      }
    }

    const pageHeaders = buildDesktopHeaders(commonHeaders, {
      Referer: `${workingBase}/`,
    });
    const streamHeaders = buildMediaHeaders({
      referer: `${workingBase}/`,
      origin: workingBase,
    });

    const highMatch = html.match(
      /html5player\.setVideoUrlHigh\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const lowMatch = html.match(
      /html5player\.setVideoUrlLow\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const hlsMatch = html.match(
      /html5player\.setVideoHLS\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );

    const highUrl = cleanExtractedUrl(highMatch?.[1], workingBase);
    const lowUrl = cleanExtractedUrl(lowMatch?.[1], workingBase);
    const rawHlsUrl = cleanExtractedUrl(hlsMatch?.[1], workingBase);

    let masterHlsUrl = "";
    const hlsVariants: {
      server: string;
      url: string;
      quality: string;
    }[] = [];

    // Do not block on HLS playlist fetches when downloading and direct MP4 already exists.
    const shouldFetchHls = Boolean(rawHlsUrl) && !(isDownload && highUrl);
    if (shouldFetchHls && !signal?.aborted) {
      const upgradedHlsUrl = rawHlsUrl.replace(/\/hls_low\.m3u8/i, "/hls.m3u8");
      try {
        const hlsRes: any = await raceWithTimeout(
          axios.get(upgradedHlsUrl, {
            headers: pageHeaders,
            timeout: 4500,
            signal,
          }),
          4500,
          signal
        );
        if (hlsRes && typeof hlsRes.data === "string" && hlsRes.data.includes("#EXTM3U")) {
          const playlist = hlsRes.data;
          masterHlsUrl = upgradedHlsUrl;
          const lines = playlist.split(/\r?\n/);
          const variants: {
            name: string;
            url: string;
            quality: string;
            bandwidth: number;
          }[] = [];

          for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line.startsWith("#EXT-X-STREAM-INF:")) continue;
            // Skip blank and comment lines between #EXT-X-STREAM-INF and its URI.
            let j = i + 1;
            let uriLine = "";
            while (j < lines.length) {
              const cand = lines[j].trim();
              if (!cand || cand.startsWith("#")) {
                j++;
                continue;
              }
              uriLine = cand;
              break;
            }
            if (!uriLine) continue;
            i = j;

            let subUrl = "";
            try {
              subUrl = normalizeSafeHttpUrl(new URL(uriLine, masterHlsUrl).href);
            } catch (e) {
              continue;
            }
            if (!subUrl) continue;

            const nameMatch = line.match(/NAME="([^"]+)"/i);
            const resMatch = line.match(/RESOLUTION=(\d+)x(\d+)/i);
            const bwMatch = line.match(/BANDWIDTH=(\d+)/i);

            const height = resMatch ? resMatch[2] : "";
            const qualityName = nameMatch
              ? nameMatch[1]
              : height
              ? `${height}p`
              : "HD";
            const qualNumber = qualityName.replace(/[^0-9]/g, "");
            const bandwidth = bwMatch ? parseInt(bwMatch[1], 10) : 0;

            variants.push({
              name: qualityName,
              url: subUrl,
              quality: qualNumber || "1080",
              bandwidth,
            });
          }

          variants.sort((a, b) => b.bandwidth - a.bandwidth);

          for (const v of variants) {
            let label = `Direct ${v.name} (HLS)`;
            if (v.quality === "2160") label = "Direct 4K Ultra HD (HLS)";
            else if (v.quality === "1440") label = "Direct 2K QHD (HLS)";
            else if (v.quality === "1080") label = "Direct 1080p Full HD (HLS)";
            else if (v.quality === "720") label = "Direct 720p HD (HLS)";

            hlsVariants.push({
              server: label,
              url: v.url,
              quality: v.quality,
            });
          }
        }
      } catch (e) {
        // Never block returning direct MP4 if HLS fails.
        if (rawHlsUrl) masterHlsUrl = rawHlsUrl;
      }
    }

    const streams: Stream[] = [];
    const seen = new Set<string>();
    const pushStream = (
      server: string,
      url: string,
      streamType: "mp4" | "m3u8",
      quality: string
    ) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      streams.push({
        server,
        link: url,
        type: streamType,
        quality,
        headers: streamHeaders,
      });
    };

    if (isDownload) {
      if (highUrl) pushStream("Direct MP4 (High)", highUrl, "mp4", "1080");
      if (lowUrl) pushStream("Direct MP4 (Low)", lowUrl, "mp4", "360");
      if (masterHlsUrl) pushStream("Auto Adaptive (Master HLS)", masterHlsUrl, "m3u8", "auto");
      for (const v of hlsVariants) pushStream(v.server, v.url, "m3u8", v.quality);
    } else {
      if (highUrl) pushStream("Direct MP4 (High)", highUrl, "mp4", "1080");
      if (masterHlsUrl) pushStream("Auto Adaptive (Master HLS)", masterHlsUrl, "m3u8", "auto");
      for (const v of hlsVariants) pushStream(v.server, v.url, "m3u8", v.quality);
      if (lowUrl) pushStream("Direct MP4 (Low)", lowUrl, "mp4", "360");
    }

    return streams;
  } catch (err: any) {
    console.error("XVideos stream extraction error:", err?.message || err);
    return [];
  }
};
