import { Stream, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  buildMediaHeaders,
  decodeHtmlEntities,
  normalizeSafeHttpUrl,
  raceWithTimeout,
} from "../http";

"use strict";

const MAX_RECURSION_DEPTH = 3;

function extractQuality(str: string): "2160" | "1080" | "720" | "480" | "auto" {
  if (/\b(?:2160p?|4k|uhd)\b/i.test(str)) return "2160";
  if (/\b(?:1080p?|fhd)\b/i.test(str)) return "1080";
  if (/\b(?:720p?)\b/i.test(str)) return "720";
  if (/\b(?:480p?|sd)\b/i.test(str)) return "480";
  if (/\bhd\b/i.test(str)) return "720";
  return "auto";
}

function qualityLabel(q: string): string {
  return q && q !== "auto" ? `${q}p` : "HD";
}

function qualityRank(q?: string): number {
  if (q === "2160") return 4;
  if (q === "1080") return 3;
  if (q === "720") return 2;
  if (q === "480") return 1;
  return 0;
}

function detectStreamType(url: string): "m3u8" | "mkv" | "mp4" {
  const clean = String(url || "").split("#")[0].split("?")[0].toLowerCase();
  if (clean.endsWith(".m3u8") || /\.m3u8(?:\b|[/?&#])/i.test(url)) return "m3u8";
  if (clean.endsWith(".mkv") || /\.mkv(?:\b|[/?&#])/i.test(url)) return "mkv";
  return "mp4";
}

function isFilesdlHost(rawUrl: string): boolean {
  try {
    return new URL(rawUrl).hostname.toLowerCase().includes("filesdl");
  } catch {
    return false;
  }
}

function isLinkmakeHost(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === "linkmake.in" || host.endsWith(".linkmake.in");
  } catch {
    return false;
  }
}

function isCloudOrDrivePath(rawUrl: string): boolean {
  try {
    const path = new URL(rawUrl).pathname;
    return /(?:^|\/)(?:cloud|drive)\/[A-Za-z0-9_-]+/.test(path);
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

function isExcludedLink(href: string, text = ""): boolean {
  const lowHref = href.toLowerCase();
  const lowText = text.toLowerCase();
  return (
    lowHref.includes("/tg/") ||
    lowHref.includes("t.me/") ||
    lowHref.includes("t.me?") ||
    lowText.includes("telegram")
  );
}

function sortStreams(streams: Stream[], isDownload: boolean): Stream[] {
  streams.sort((a, b) => {
    if (isDownload) {
      const aDirect = a.type === "mp4" || a.type === "mkv" ? 1 : 0;
      const bDirect = b.type === "mp4" || b.type === "mkv" ? 1 : 0;
      if (aDirect !== bDirect) return bDirect - aDirect;
    }
    return qualityRank(b.quality) - qualityRank(a.quality);
  });
  return streams;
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

async function extractFromFilesdl(
  filesdlUrl: string,
  axios: any,
  cheerio: any,
  commonHeaders: Record<string, string> | undefined,
  signal?: AbortSignal
): Promise<Stream[]> {
  const streams: Stream[] = [];
  const seen = new Set<string>();

  // Normalize /drive/ to /cloud/ on filesdl hosts to bypass challenge interstitial
  const targetUrl = normalizeFilesdlDriveUrl(filesdlUrl);

  try {
    const res = await raceWithTimeout(
      axios.get(targetUrl, {
        headers: buildDesktopHeaders(commonHeaders, {
          Referer: "https://linkmake.in/",
        }),
        signal,
      }),
      8000,
      signal
    );

    if (!res || typeof res.data !== "string") return streams;
    const html = res.data;
    const $ = cheerio.load(html);

    const titleText = decodeHtmlEntities($(".title").first().text().trim() || "");
    const q = extractQuality(titleText);
    const qLabel = qualityLabel(q);

    // 1. Direct Download links: live reesdesh.shop / a.download-link / a#autoDlBtn + legacy zdownload.php / fffast
    const directCandidates: { href: string; text: string }[] = [];
    const seenCandidates = new Set<string>();
    $(
      "a.download-link, a#autoDlBtn, a[href*='reesdesh.shop'], a[href*='zdownload.php'], a[href*='fffast']"
    ).each((_: any, el: any) => {
      const rawHref = decodeHtmlEntities($(el).attr("href") || "");
      const href = normalizeSafeHttpUrl(rawHref, targetUrl);
      const text = decodeHtmlEntities($(el).text().trim() || "");
      if (!href || isExcludedLink(href, text) || seenCandidates.has(href)) return;
      seenCandidates.add(href);
      directCandidates.push({ href, text });
    });

    for (const cand of directCandidates) {
      const isRedirector = /zdownload\.php|fffast/i.test(cand.href);
      const itemQ = extractQuality(cand.text) !== "auto" ? extractQuality(cand.text) : q;
      const itemQLabel = qualityLabel(itemQ);

      if (isRedirector) {
        try {
          const redRes = await raceWithTimeout(
            axios.get(cand.href, {
              headers: buildDesktopHeaders(commonHeaders, {
                Referer: targetUrl,
              }),
              maxRedirects: 0,
              validateStatus: (s: number) => s >= 200 && s < 400,
              signal,
            }),
            4000,
            signal
          );
          const rawLocation =
            redRes && redRes.headers
              ? redRes.headers.location ?? redRes.headers.Location
              : undefined;
          const locStr = Array.isArray(rawLocation) ? rawLocation[0] : rawLocation;
          const safeLocation = normalizeSafeHttpUrl(locStr, cand.href);

          if (safeLocation && !seen.has(safeLocation)) {
            seen.add(safeLocation);
            streams.push({
              server: `Google Direct Fast Stream (10Gbps) [${itemQLabel}]`,
              link: safeLocation,
              type: detectStreamType(safeLocation),
              quality: itemQ,
              headers: buildMediaHeaders(),
            });
            continue;
          }
        } catch {}

        if (!seen.has(cand.href)) {
          seen.add(cand.href);
          streams.push({
            server: `Fast Direct Stream (10Gbps) [${itemQLabel}]`,
            link: cand.href,
            type: detectStreamType(cand.href),
            quality: itemQ,
            headers: buildMediaHeaders({ referer: targetUrl }),
          });
        }
      } else if (!seen.has(cand.href)) {
        seen.add(cand.href);
        streams.push({
          server: `Cloud Direct Fast Stream [${itemQLabel}]`,
          link: cand.href,
          type: detectStreamType(cand.href),
          quality: itemQ,
          headers: buildMediaHeaders({ referer: targetUrl }),
        });
      }
    }

    // 2. Cloud Direct (.r2.dev direct high-speed video streaming — no fake token mutation)
    $("a[href*='.r2.dev']").each((_: any, el: any) => {
      const rawHref = decodeHtmlEntities($(el).attr("href") || "");
      const href = normalizeSafeHttpUrl(rawHref, targetUrl);
      const text = decodeHtmlEntities($(el).text().trim() || titleText);
      if (!href || isExcludedLink(href, text)) return;

      if (!seen.has(href)) {
        seen.add(href);
        const itemQ = extractQuality(text) !== "auto" ? extractQuality(text) : q;

        streams.push({
          server: `Cloud Direct (High Speed) [${qualityLabel(itemQ)}]`,
          link: href,
          type: detectStreamType(href),
          quality: itemQ,
          headers: buildMediaHeaders({ referer: targetUrl }),
        });
      }
    });

    // 3. Pixeldrain Direct API (including live iwebp.top/u/ and pixeldrain.dev/u/ mirrors)
    $(
      "a[href*='pixeldrain.com/u/'], a[href*='pixeldrain.dev/u/'], a[href*='iwebp.store/u/'], a[href*='iwebp.top/u/']"
    ).each((_: any, el: any) => {
      const rawHref = decodeHtmlEntities($(el).attr("href") || "");
      const href = normalizeSafeHttpUrl(rawHref, targetUrl);
      if (!href) return;
      const match = href.match(/\/u\/([a-zA-Z0-9]+)/);
      if (match) {
        const pid = match[1];
        if (pid.toLowerCase() === "bigxxx") return; // placeholder on filesdl for oversized files
        const streamUrl = `https://pixeldrain.com/api/file/${pid}`;
        if (!seen.has(streamUrl)) {
          seen.add(streamUrl);
          streams.push({
            server: `Pixeldrain Fast Stream [${qLabel}]`,
            link: streamUrl,
            type: "mp4",
            quality: q,
            headers: buildMediaHeaders(),
          });
        }
      }
    });

    // 4. Fallback: Any direct media URL in raw HTML
    if (streams.length === 0) {
      const mediaRe =
        /https?:\/\/[^"'\s<>);,\\]+\.(?:mp4|mkv|m3u8)(?!\.(?:jpe?g|png|webp|gif|html?|svg|ico)\b)(?:\?[^"'\s<>);,\\]*)?/gi;
      let m: RegExpExecArray | null;
      while ((m = mediaRe.exec(html)) !== null) {
        const raw = decodeHtmlEntities(m[0]);
        const u = normalizeSafeHttpUrl(raw, targetUrl);
        if (!u || seen.has(u)) continue;
        seen.add(u);
        const sType = detectStreamType(u);
        const itemQ = extractQuality(u) !== "auto" ? extractQuality(u) : q;
        streams.push({
          server:
            sType === "m3u8"
              ? `Direct HLS Stream [${qualityLabel(itemQ)}]`
              : `Direct Video Stream [${qualityLabel(itemQ)}]`,
          link: u,
          type: sType,
          quality: itemQ,
          headers: buildMediaHeaders({ referer: targetUrl }),
        });
      }
    }
  } catch (err: any) {
    console.error("FilesDL parse error:", err?.message || err);
  }

  return streams;
}

async function resolveStream(
  link: string,
  type: string,
  signal: AbortSignal | undefined,
  providerContext: ProviderContext,
  isDownload: boolean,
  depth: number,
  visited: Set<string>
): Promise<Stream[]> {
  const { axios, cheerio, commonHeaders } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) return [];
  if (depth > MAX_RECURSION_DEPTH) return [];

  const safeLink = normalizeSafeHttpUrl(link);
  if (!safeLink || isExcludedLink(safeLink)) return [];

  // Normalize /drive/ to /cloud/ on filesdl hosts
  const cleanLink = normalizeFilesdlDriveUrl(safeLink);
  if (visited.has(cleanLink)) return [];
  visited.add(cleanLink);

  // Case 1: link is a direct video/stream URL
  if (/\.(m3u8|mp4|mkv)(\?|$)/i.test(cleanLink)) {
    return [
      {
        server: "Direct Stream",
        link: cleanLink,
        type: detectStreamType(cleanLink),
        quality: extractQuality(cleanLink),
        headers: buildMediaHeaders(),
      },
    ];
  }

  // Case 2: link is a filesdl link or /cloud/<id> or /drive/<id> path
  if (isFilesdlHost(cleanLink) || isCloudOrDrivePath(cleanLink)) {
    const streams = await extractFromFilesdl(cleanLink, axios, cheerio, commonHeaders, signal);
    return sortStreams(streams, isDownload);
  }

  // Case 3: link is a linkmake.in protector link
  if (isLinkmakeHost(cleanLink)) {
    try {
      const res = await raceWithTimeout(
        axios.get(cleanLink, {
          headers: buildDesktopHeaders(commonHeaders),
          signal,
        }),
        8000,
        signal
      );
      if (!res || typeof res.data !== "string") return [];
      const $ = cheerio.load(res.data);

      // Extract all filesdl links, sort by quality BEFORE slicing to top 10
      const filesdlEntries: { url: string; rank: number }[] = [];
      const seenFurls = new Set<string>();
      $(".dlink a, a[href*='filesdl']").each((_: any, a: any) => {
        const rawHref = decodeHtmlEntities($(a).attr("href") || "");
        let href = normalizeSafeHttpUrl(rawHref, cleanLink);
        const text = decodeHtmlEntities($(a).text().trim() || "");
        if (!href || isExcludedLink(href, text)) return;
        href = normalizeFilesdlDriveUrl(href);
        if (!seenFurls.has(href)) {
          seenFurls.add(href);
          const q = extractQuality(`${text} ${href}`);
          filesdlEntries.push({ url: href, rank: qualityRank(q) });
        }
      });

      filesdlEntries.sort((a, b) => b.rank - a.rank);
      const topUrls = filesdlEntries.slice(0, 10).map((e) => e.url);

      // Fetch in batches of 2 to avoid saturating Vega's 4-thread HTTP pool
      const batchResults = await mapInBatches(topUrls, 2, (furl) =>
        extractFromFilesdl(furl, axios, cheerio, commonHeaders, signal).catch(() => [])
      );
      const allStreams: Stream[] = [];
      const seenLinks = new Set<string>();
      for (const list of batchResults) {
        for (const s of list) {
          if (s.link && !seenLinks.has(s.link)) {
            seenLinks.add(s.link);
            allStreams.push(s);
          }
        }
      }
      return sortStreams(allStreams, isDownload);
    } catch {
      return [];
    }
  }

  // Case 4: link is a movie page URL (depth-limited & cycle-guarded)
  try {
    const res = await raceWithTimeout(
      axios.get(cleanLink, {
        headers: buildDesktopHeaders(commonHeaders),
        signal,
      }),
      8000,
      signal
    );
    if (!res || typeof res.data !== "string") return [];
    const $ = cheerio.load(res.data);

    let nextHref = "";
    $(".dlbtn a, a.bg2, a[href*='linkmake'], a[href*='filesdl']").each((_: any, el: any) => {
      if (nextHref) return;
      const rawHref = decodeHtmlEntities($(el).attr("href") || "");
      const text = decodeHtmlEntities($(el).text().trim() || "");
      const candidate = normalizeSafeHttpUrl(rawHref, cleanLink);
      if (!candidate || isExcludedLink(candidate, text)) return;
      const normalized = normalizeFilesdlDriveUrl(candidate);
      if (normalized !== cleanLink && !visited.has(normalized)) {
        nextHref = normalized;
      }
    });

    if (nextHref) {
      return resolveStream(
        nextHref,
        type,
        signal,
        providerContext,
        isDownload,
        depth + 1,
        visited
      );
    }
  } catch {}

  return [];
}

export const getStream = async function ({
  link,
  type,
  signal,
  providerContext,
  isDownload,
}: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  return resolveStream(
    link,
    type,
    signal,
    providerContext,
    Boolean(isDownload),
    0,
    new Set<string>()
  );
};
