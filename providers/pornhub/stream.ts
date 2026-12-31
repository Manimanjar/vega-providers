import { Stream, ProviderContext } from "../types";
import {
  buildDesktopHeaders,
  buildMediaHeaders,
  decodeHtmlEntities,
  extractFinalUrl,
  isAbortError,
  mergeCookieHeader,
  normalizeSafeHttpUrl,
  normalizeValidOrigin,
  raceWithTimeout,
} from "../http";

const DEFAULT_BASE_URL = "https://www.pornhub.org";
const BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";
const DDOS_KEYS_CACHE_KEY = "pornhub_ddosKeysV1";
const PORNHUB_HOST_RE = /(?:^|\.)pornhub\.(?:org|com|net)$/i;
const RELAY_BASE = "https://vega-tv.vercel.app";

function relayUrl(url: string, effectiveOrigin: string): string {
  if (!url || !/^https?:\/\//i.test(url)) return "";
  const origin = effectiveOrigin || DEFAULT_BASE_URL;
  return (
    RELAY_BASE +
    "/api/proxy?referer=" +
    encodeURIComponent(origin + "/") +
    "&origin=" +
    encodeURIComponent(origin) +
    "&url=" +
    encodeURIComponent(url)
  );
}

let memoryCache = { data: null as any, expiresAt: 0 };
let ddosKeysMemory: Record<string, string> | null = null;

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
      const learned = await kvStore.get("pornhub_learnedDomain");
      const validLearned = normalizeValidOrigin(learned, { allowedHostRe: PORNHUB_HOST_RE });
      if (validLearned) {
        return { baseUrl: validLearned, hasOverride: false };
      }
    } catch (e) {}
  }

  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["pornhub"];
    const validMem = normalizeValidOrigin(cachedEntry && cachedEntry.url, {
      allowedHostRe: PORNHUB_HOST_RE,
    });
    if (validMem) {
      return { baseUrl: validMem, hasOverride: false };
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validCached = normalizeValidOrigin(String(cached.url), {
            allowedHostRe: PORNHUB_HOST_RE,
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

function getDistinctMirrors(baseUrl: string): string[] {
  const list = [baseUrl, DEFAULT_BASE_URL, "https://rt.pornhub.com"];
  const out: string[] = [];
  for (const item of list) {
    const valid =
      normalizeValidOrigin(item, { allowedHostRe: PORNHUB_HOST_RE }) ||
      normalizeValidOrigin(item);
    if (valid && out.indexOf(valid) === -1) out.push(valid);
  }
  return out.slice(0, 3);
}

// Some IPs get a small DDoS-Guard JS challenge page instead of the video page
// (HTTP 200, no mediaDefinitions). Solve the deterministic arithmetic challenge
// locally and retry with the KEY cookie so playback does not silently return [].
function leastFactor(n: number): number {
  if (isNaN(n) || !isFinite(n)) return NaN;
  if (n === 0) return 0;
  if (n % 1 || n * n < 2) return 1;
  if (n % 2 === 0) return 2;
  if (n % 3 === 0) return 3;
  if (n % 5 === 0) return 5;
  const m = Math.sqrt(n);
  for (let i = 7; i <= m; i += 30) {
    if (n % i === 0) return i;
    if (n % (i + 4) === 0) return i + 4;
    if (n % (i + 6) === 0) return i + 6;
    if (n % (i + 10) === 0) return i + 10;
    if (n % (i + 12) === 0) return i + 12;
    if (n % (i + 16) === 0) return i + 16;
    if (n % (i + 22) === 0) return i + 22;
    if (n % (i + 24) === 0) return i + 24;
  }
  return n;
}

function solveDdosChallenge(html: any): string {
  if (typeof html !== "string" || html.indexOf("leastFactor") === -1) return "";
  if (html.indexOf('document.cookie="KEY=') === -1 && html.indexOf("document.cookie='KEY=") === -1) return "";
  const pM = html.match(/var\s+p\s*=\s*(\d+)\s*;\s*var\s+s\s*=\s*(\d+)\s*;/);
  if (!pM) return "";
  let p = Number(pM[1]);
  const s = Number(pM[2]);
  if (!isFinite(p) || !isFinite(s)) return "";

  const clean = html
    .replace(/<!--|-->/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ");

  const cleanPM = clean.match(/var\s+p\s*=\s*(\d+)\s*;\s*var\s+s\s*=\s*(\d+)\s*;/);
  if (!cleanPM || cleanPM.index === undefined) return "";
  const startPos = cleanPM.index + cleanPM[0].length;
  let endPos = clean.length;
  const cookieIdx = clean.indexOf("document.cookie", startPos);
  const lfIdx = clean.indexOf("function leastFactor", startPos);
  const varNRel = clean.slice(startPos).search(/\bvar\s+n\s*=/);
  if (cookieIdx !== -1 && cookieIdx < endPos) endPos = cookieIdx;
  if (lfIdx !== -1 && lfIdx < endPos) endPos = lfIdx;
  if (varNRel !== -1 && startPos + varNRel < endPos) endPos = startPos + varNRel;

  const mutSection = clean.slice(startPos, endPos);

  const condRe =
    /if\s*\(\s*\(\s*s\s*>>\s*(\d+)\s*\)\s*&\s*1\s*\)\s*p\s*(\+=|-=)\s*(\d+)(?:\s*\*\s*(\d+))?\s*;\s*else\s*p\s*(\+=|-=)\s*(\d+)(?:\s*\*\s*(\d+))?\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = condRe.exec(mutSection))) {
    const shift = Number(m[1]);
    const valIf = Number(m[3]) * (m[4] ? Number(m[4]) : 1);
    const valElse = Number(m[6]) * (m[7] ? Number(m[7]) : 1);
    if ((s >> shift) & 1) p += m[2] === "+=" ? valIf : -valIf;
    else p += m[5] === "+=" ? valElse : -valElse;
  }

  condRe.lastIndex = 0;
  const rest = mutSection.replace(condRe, " ");
  // Abort if any unmatched if/else remains so unRe can never execute both branches.
  if (/\bif\s*\(/i.test(rest) || /\belse\b/i.test(rest)) {
    return "";
  }

  const unRe = /p\s*(\+=|-=)\s*(\d+)(?:\s*\*\s*(\d+))?\s*;/g;
  while ((m = unRe.exec(rest))) {
    const val = Number(m[2]) * (m[3] ? Number(m[3]) : 1);
    p += m[1] === "+=" ? val : -val;
  }

  const saltM = clean.match(
    /document\.cookie\s*=\s*["']KEY=["']\s*\+\s*n\s*\+\s*["']\*["']\s*\+\s*p\s*\/\s*n\s*\+\s*["']:["']\s*\+\s*s\s*\+\s*["']:(\d+):1;path=\/;["']/
  );
  if (!saltM) return "";
  const n = leastFactor(p);
  if (!n || !isFinite(n) || p % n !== 0) return "";
  return n + "*" + p / n + ":" + s + ":" + saltM[1] + ":1";
}

function originOf(url: string): string {
  try {
    return new URL(url).origin.replace(/\/+$/, "");
  } catch (e) {
    return String(url || "").trim().replace(/\/+$/, "");
  }
}

async function readDdosKeys(kvStore: any): Promise<Record<string, string>> {
  if (ddosKeysMemory) return ddosKeysMemory;
  const map: Record<string, string> = {};
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const raw = await kvStore.get(DDOS_KEYS_CACHE_KEY);
      if (raw) {
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
        if (parsed && typeof parsed === "object") {
          for (const k of Object.keys(parsed)) {
            if (typeof parsed[k] === "string" && parsed[k]) map[k] = parsed[k];
          }
        }
      }
    } catch (e) {}
  }
  ddosKeysMemory = map;
  return map;
}

async function saveDdosKey(kvStore: any, origin: string, key: string): Promise<void> {
  if (!origin || !key) return;
  if (!ddosKeysMemory) ddosKeysMemory = {};
  ddosKeysMemory[origin] = key;
  if (kvStore && typeof kvStore.set === "function") {
    try {
      await Promise.resolve(
        kvStore.set(DDOS_KEYS_CACHE_KEY, JSON.stringify(ddosKeysMemory))
      ).catch(() => {});
    } catch (e) {}
  }
}

function extractMediaDefinitions(html: string): any[] {
  if (typeof html !== "string" || !html) return [];
  const marker = '"mediaDefinitions":';
  const startIdx = html.indexOf(marker);
  if (startIdx === -1) return [];

  // Verify the next non-whitespace character after "mediaDefinitions": is '['.
  let bracketStart = startIdx + marker.length;
  while (bracketStart < html.length && /\s/.test(html[bracketStart])) {
    bracketStart++;
  }
  if (bracketStart >= html.length || html[bracketStart] !== "[") {
    return [];
  }

  let depth = 0;
  let inString = false;
  let escape = false;
  let endIdx = -1;

  for (let i = bracketStart; i < html.length; i++) {
    const ch = html[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === "[") depth++;
      else if (ch === "]") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
  }

  if (endIdx !== -1) {
    const jsonStr = html.substring(bracketStart, endIdx + 1);
    try {
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
  }
  return [];
}

function normalizeQuality(
  rawQuality: any,
  rawHeight: any,
  fallback: string
): { quality: string; height: number } {
  if (Array.isArray(rawQuality)) {
    if (rawQuality.length > 1) {
      return { quality: "auto", height: 0 };
    }
    rawQuality = rawQuality[0];
  }
  const hNum = parseInt(String(rawHeight || ""), 10) || parseInt(String(rawQuality || ""), 10) || 0;
  const qStr =
    rawQuality != null && String(rawQuality).trim() !== "" && !String(rawQuality).includes(",")
      ? String(rawQuality).replace(/p$/i, "").trim()
      : hNum > 0
      ? String(hNum)
      : fallback;
  return { quality: qStr, height: hNum };
}

function cleanMediaUrl(raw: any, baseUrl?: string): string {
  if (!raw) return "";
  const u = decodeHtmlEntities(String(raw).trim().replace(/\\\//g, "/"));
  if (!u || /^javascript:/i.test(u)) return "";
  return normalizeSafeHttpUrl(u, baseUrl);
}

async function buildCookieHeader(
  providerContext: any,
  url: string,
  cachedKey?: string
): Promise<string> {
  let jarCookies: Record<string, string> | null = null;
  if (providerContext && typeof providerContext.getCookies === "function") {
    try {
      const got = await providerContext.getCookies(url);
      if (got && typeof got === "object") jarCookies = got;
    } catch (e) {}
  }
  const extras: string[] = [];
  if (!jarCookies || !jarCookies.platform) extras.push("platform=pc");
  if (!jarCookies || !jarCookies.bs) extras.push("bs=0");
  if (cachedKey) extras.push(`KEY=${cachedKey}`);
  return mergeCookieHeader(jarCookies, extras);
}

async function resolveGetMediaUrls(
  defs: any[],
  effectiveOrigin: string,
  axios: any,
  commonHeaders: any,
  providerContext: any,
  cachedKey: string | undefined,
  signal?: AbortSignal
): Promise<{
  mp4s: { quality: string; height: number; url: string }[];
  hls: { quality: string; height: number; url: string }[];
}> {
  const mp4s: { quality: string; height: number; url: string }[] = [];
  const hls: { quality: string; height: number; url: string }[] = [];
  const getMediaUrls = defs
    .filter((d: any) => d && d.videoUrl && String(d.videoUrl).includes("/video/get_media"))
    .map((d: any) => cleanMediaUrl(d.videoUrl, effectiveOrigin))
    .filter(Boolean);
  const uniqueUrls = Array.from(new Set(getMediaUrls)).slice(0, 2);
  for (const gmUrl of uniqueUrls) {
    if (signal && signal.aborted) break;
    try {
      const cookieHeader = await buildCookieHeader(providerContext, gmUrl, cachedKey);
      const res: any = await raceWithTimeout(
        axios.get(gmUrl, {
          headers: buildDesktopHeaders(commonHeaders, {
            Accept: "application/json, */*",
            Referer: `${effectiveOrigin}/`,
            Origin: effectiveOrigin,
            ...(cookieHeader ? { Cookie: cookieHeader } : {}),
          }),
          signal,
          timeout: 5000,
          maxRedirects: 5,
        }),
        5000,
        signal
      );
      let data = res && res.data;
      if (typeof data === "string") {
        try { data = JSON.parse(data); } catch (e) { data = null; }
      }
      const list = Array.isArray(data)
        ? data
        : data && Array.isArray(data.mediaDefinitions)
        ? data.mediaDefinitions
        : [];
      for (const item of list) {
        if (!item || !item.videoUrl) continue;
        if (String(item.videoUrl).includes("/video/get_media")) continue;
        const clean = cleanMediaUrl(item.videoUrl, effectiveOrigin);
        if (!clean) continue;
        const fmt = String(item.format || "").toLowerCase();
        const q = normalizeQuality(item.quality, item.height, fmt === "hls" ? "auto" : "720");
        if (fmt === "mp4" || /\.mp4(?:\?|$)/i.test(clean)) {
          mp4s.push({ quality: q.quality, height: q.height, url: clean });
        } else if (fmt === "hls" || /\.m3u8(?:\?|$)/i.test(clean)) {
          hls.push({ quality: q.quality, height: q.height, url: clean });
        }
      }
      if (mp4s.length > 0) break;
    } catch (e: any) {
      if (isAbortError(e, signal)) break;
    }
  }
  return { mp4s, hls };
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
  if (signal && signal.aborted) return [];

  const { baseUrl, hasOverride } = await getBase(kvStore);
  let pathPart = String(link).trim();
  if (/^https?:\/\//i.test(pathPart) || pathPart.startsWith("//")) {
    try {
      const parsedUrl = new URL(pathPart.startsWith("//") ? "https:" + pathPart : pathPart);
      pathPart = parsedUrl.pathname + parsedUrl.search;
    } catch (e) {}
  }
  if (!pathPart.startsWith("/")) {
    pathPart = "/" + pathPart;
  }

  const candidateBases = getDistinctMirrors(baseUrl);
  const ddosKeys = await readDdosKeys(kvStore);
  let defs: any[] = [];
  let effectiveOrigin = baseUrl;

  for (const curBase of candidateBases) {
    if (signal && signal.aborted) return [];
    const targetUrl = `${curBase}${pathPart}`;
    const curOrigin = originOf(curBase);
    let gotNotFound = false;
    let challengeRetries = 0;
    let sameKeyRetries = 0;
    let networkRetries = 0;
    for (;;) {
      if (signal && signal.aborted) return [];
      const cachedKey = ddosKeys[curOrigin];
      const cookieHeader = await buildCookieHeader(providerContext, targetUrl, cachedKey);
      try {
        const res: any = await raceWithTimeout(
          axios.get(targetUrl, {
            headers: buildDesktopHeaders(commonHeaders, {
              Accept:
                "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
              "Accept-Language": "en-US,en;q=0.9",
              Referer: `${curBase}/`,
              ...(cookieHeader ? { Cookie: cookieHeader } : {}),
            }),
            signal,
            timeout: 6000,
            maxRedirects: 5,
          }),
          6000,
          signal
        );
        effectiveOrigin = curBase;
        const finalUrl = extractFinalUrl(res, targetUrl);
        if (finalUrl) {
          const validOrigin = normalizeValidOrigin(finalUrl, { allowedHostRe: PORNHUB_HOST_RE });
          if (validOrigin) {
            effectiveOrigin = validOrigin;
            if (!hasOverride && kvStore && typeof kvStore.set === "function") {
              await Promise.resolve(kvStore.set("pornhub_learnedDomain", validOrigin)).catch(() => {});
            }
          }
        }
        const html = res && typeof res.data === "string" ? res.data : "";
        const challengeKey = solveDdosChallenge(html);
        if (challengeKey) {
          if (cachedKey && sameKeyRetries < 1) {
            sameKeyRetries++;
            continue;
          }
          if (challengeRetries < 2) {
            const responseOrigin = originOf(effectiveOrigin);
            await saveDdosKey(kvStore, responseOrigin, challengeKey);
            ddosKeys[responseOrigin] = challengeKey;
            if (curOrigin !== responseOrigin) {
              await saveDdosKey(kvStore, curOrigin, challengeKey);
              ddosKeys[curOrigin] = challengeKey;
            }
            challengeRetries++;
            sameKeyRetries = 0;
            continue;
          }
          break;
        }
        const found = extractMediaDefinitions(html);
        if (found.length > 0) {
          defs = found;
          break;
        }
        break;
      } catch (err: any) {
        if (isAbortError(err, signal)) return [];
        const status = err && err.response && err.response.status;
        if (status === 404 || status === 410) {
          gotNotFound = true;
          break;
        }
        if ((!status || status >= 500 || status === 429) && networkRetries < 1) {
          networkRetries++;
          await new Promise((r) => setTimeout(r, status === 429 ? 500 : 250));
          continue;
        }
        break;
      }
    }
    if (defs.length > 0 || gotNotFound) break;
  }

  if (defs.length === 0) return [];

  const streamHeaders = buildMediaHeaders({
    referer: `${effectiveOrigin}/`,
    origin: effectiveOrigin,
  });

  const hlsDefs = defs
    .filter((d: any) => d && d.format === "hls" && d.videoUrl && !String(d.videoUrl).includes("/video/get_media"))
    .map((d: any) => {
      const q = normalizeQuality(d.quality, d.height, "auto");
      return { quality: q.quality, height: q.height, url: cleanMediaUrl(d.videoUrl, effectiveOrigin) };
    })
    .filter((v) => !!v.url);

  const mp4Defs = defs
    .filter((d: any) => d && d.format === "mp4" && d.videoUrl && !String(d.videoUrl).includes("/video/get_media"))
    .map((d: any) => {
      const q = normalizeQuality(d.quality, d.height, "720");
      return { quality: q.quality, height: q.height, url: cleanMediaUrl(d.videoUrl, effectiveOrigin) };
    })
    .filter((v) => !!v.url);

  // Resolve /video/get_media JSON endpoint when downloading or when inline mp4Defs is empty.
  if (isDownload || mp4Defs.length === 0) {
    const resolved = await resolveGetMediaUrls(
      defs,
      effectiveOrigin,
      axios,
      commonHeaders,
      providerContext,
      ddosKeys[originOf(effectiveOrigin)],
      signal
    );
    mp4Defs.push(...resolved.mp4s);
    hlsDefs.push(...resolved.hls);
  }

  hlsDefs.sort((a, b) => b.height - a.height);
  mp4Defs.sort((a, b) => b.height - a.height);

  const streams: Stream[] = [];
  const seen = new Set<string>();

  const formatQualityLabel = (q: string) => (q === "auto" ? "Auto" : `${q}p`);

  const pushStream = (server: string, url: string, streamType: "m3u8" | "mp4", q: string) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    streams.push({
      server,
      link: url,
      type: streamType,
      quality: q,
      headers: streamHeaders,
    });
  };

  if (isDownload) {
    mp4Defs.forEach((v) => pushStream(`Direct MP4 ${formatQualityLabel(v.quality)}`, v.url, "mp4", v.quality));
    hlsDefs.forEach((v) => pushStream(`HLS ${formatQualityLabel(v.quality)}`, v.url, "m3u8", v.quality));
  } else {
    // Direct-first for Vega v6.0.1 WARP/ByeDPI/DoH; Relay stays AFTER direct as Alt Route.
    hlsDefs.forEach((v) => pushStream(`HLS ${formatQualityLabel(v.quality)}`, v.url, "m3u8", v.quality));
    mp4Defs.forEach((v) => pushStream(`Direct MP4 ${formatQualityLabel(v.quality)}`, v.url, "mp4", v.quality));
    hlsDefs.forEach((v) => {
      const relayed = relayUrl(v.url, effectiveOrigin);
      if (relayed) {
        pushStream(`Relay HLS ${formatQualityLabel(v.quality)} (Alt Route)`, relayed, "m3u8", v.quality);
      }
    });
  }

  return streams;
};
