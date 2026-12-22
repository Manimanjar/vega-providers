import { Stream, ProviderContext } from "../types";

const DEFAULT_BASE_URL = "https://www.pornhub.org";
const BASE_CACHE_KEY = "pornhub_baseUrlCacheV1";
const DDOS_KEYS_CACHE_KEY = "pornhub_ddosKeysV1";
const HTTP_ORIGIN_RE = /^https?:\/\//i;
// Many ISPs throttle PornHub's phncdn.com edge hard (measured well under
// 0.5 MB/s per connection, which cannot sustain 1080p). The Vega edge relay
// has far better peering to phncdn and rewrites HLS child playlists and
// segments (keeping the Referer) so the whole chain plays through it.
const RELAY_BASE = "https://vega-tv.vercel.app";
const RELAY_ORIGIN = "https://www.pornhub.org";
function relayUrl(url: string): string {
  if (!url || !HTTP_ORIGIN_RE.test(url)) return "";
  return (
    RELAY_BASE +
    "/api/proxy?referer=" +
    encodeURIComponent(RELAY_ORIGIN + "/") +
    "&origin=" +
    encodeURIComponent(RELAY_ORIGIN) +
    "&url=" +
    encodeURIComponent(url)
  );
}
let memoryCache = { data: null as any, expiresAt: 0 };
let ddosKeysMemory: Record<string, string> | null = null;

async function getBase(kvStore: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string") {
        const cleanCustom = custom.trim().replace(/\/+$/, "");
        if (cleanCustom && HTTP_ORIGIN_RE.test(cleanCustom) && cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["pornhub"];
    if (cachedEntry && cachedEntry.url && HTTP_ORIGIN_RE.test(String(cachedEntry.url))) {
      return String(cachedEntry.url).trim().replace(/\/+$/, "");
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && HTTP_ORIGIN_RE.test(String(cached.url)) && cached.expiresAt > now) {
          return String(cached.url).trim().replace(/\/+$/, "");
        }
      }
    } catch (e) {}
    try {
      const learned = await kvStore.get("pornhub_learnedDomain");
      if (learned && typeof learned === "string" && HTTP_ORIGIN_RE.test(learned.trim())) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  return DEFAULT_BASE_URL;
}

function getDistinctMirrors(baseUrl: string): string[] {
  const list = [baseUrl, DEFAULT_BASE_URL, "https://de.pornhub.com"];
  const out: string[] = [];
  for (const item of list) {
    const b = String(item || "").trim().replace(/\/+$/, "");
    if (b && HTTP_ORIGIN_RE.test(b) && out.indexOf(b) === -1) out.push(b);
  }
  return out.slice(0, 2);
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
  const pM = html.match(/var\s+p\s*=\s*(\d+)\s*;\s*var\s+s\s*=\s*(\d+)/);
  if (!pM) return "";
  let p = Number(pM[1]);
  const s = Number(pM[2]);
  if (!isFinite(p) || !isFinite(s)) return "";

  const clean = html
    .replace(/<!--|-->/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ");
  const condRe =
    /if\s*\(\s*\(\s*s\s*>>\s*(\d+)\s*\)\s*&\s*1\s*\)\s*p\s*(\+=|-=)\s*(\d+)(?:\s*\*\s*(\d+))?\s*;\s*else\s*p\s*(\+=|-=)\s*(\d+)(?:\s*\*\s*(\d+))?\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = condRe.exec(clean))) {
    const shift = Number(m[1]);
    const valIf = Number(m[3]) * (m[4] ? Number(m[4]) : 1);
    const valElse = Number(m[6]) * (m[7] ? Number(m[7]) : 1);
    if ((s >> shift) & 1) p += m[2] === "+=" ? valIf : -valIf;
    else p += m[5] === "+=" ? valElse : -valElse;
  }
  const rest = clean.replace(condRe, " ");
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

function saveDdosKey(kvStore: any, origin: string, key: string): void {
  if (!origin || !key) return;
  if (!ddosKeysMemory) ddosKeysMemory = {};
  ddosKeysMemory[origin] = key;
  if (kvStore && typeof kvStore.set === "function") {
    try {
      Promise.resolve(kvStore.set(DDOS_KEYS_CACHE_KEY, JSON.stringify(ddosKeysMemory))).catch(() => {});
    } catch (e) {}
  }
}

function extractMediaDefinitions(html: string): any[] {
  if (typeof html !== "string" || !html) return [];
  const marker = '"mediaDefinitions":';
  const startIdx = html.indexOf(marker);
  if (startIdx === -1) return [];

  const bracketStart = html.indexOf("[", startIdx);
  if (bracketStart === -1) return [];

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

function normalizeQuality(rawQuality: any, rawHeight: any, fallback: string): { quality: string; height: number } {
  const qVal = Array.isArray(rawQuality) ? rawQuality[0] : rawQuality;
  const hNum = parseInt(String(rawHeight || ""), 10) || parseInt(String(qVal || ""), 10) || 0;
  const qStr = qVal != null && String(qVal).trim() !== "" && !String(qVal).includes(",")
    ? String(qVal).replace(/p$/i, "").trim()
    : hNum > 0
    ? String(hNum)
    : fallback;
  return { quality: qStr, height: hNum };
}

function cleanMediaUrl(raw: any): string {
  const u = String(raw || "").trim().replace(/\\\//g, "/").replace(/&amp;/g, "&");
  if (!u || /^javascript:/i.test(u)) return "";
  if (u.startsWith("//")) return "https:" + u;
  return HTTP_ORIGIN_RE.test(u) ? u : "";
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

  let hasOverride = false;
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const ov = await kvStore.get("baseUrlOverride");
      if (ov && typeof ov === "string" && HTTP_ORIGIN_RE.test(ov.trim()) && ov.trim().replace(/\/+$/, "") !== DEFAULT_BASE_URL) {
        hasOverride = true;
      }
    } catch (e) {}
  }

  const baseUrl = await getBase(kvStore);
  let pathPart = String(link).trim();
  if (HTTP_ORIGIN_RE.test(pathPart) || pathPart.startsWith("//")) {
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
      const cookieHeader = (cachedKey ? `KEY=${cachedKey}; ` : "") + "platform=pc; bs=0";
      try {
        const res = await axios.get(targetUrl, {
          headers: {
            ...(commonHeaders || {}),
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            "Sec-CH-UA": '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
            "Sec-CH-UA-Mobile": "?0",
            "Sec-CH-UA-Platform": '"Windows"',
            Referer: `${curBase}/`,
            Cookie: cookieHeader,
          },
          signal,
          timeout: 6000,
          maxRedirects: 5,
        });
        effectiveOrigin = curBase;
        if (res && res.request && res.request.responseURL) {
          try {
            const origin = originOf(res.request.responseURL);
            if (origin && HTTP_ORIGIN_RE.test(origin)) {
              effectiveOrigin = origin;
              if (!hasOverride && kvStore && typeof kvStore.set === "function") {
                Promise.resolve(kvStore.set("pornhub_learnedDomain", origin)).catch(() => {});
              }
            }
          } catch (e) {}
        }
        const html = res && typeof res.data === "string" ? res.data : "";
        const challengeKey = solveDdosChallenge(html);
        if (challengeKey) {
          // The first request carrying a freshly solved KEY can still get one
          // more challenge page; retrying once with the SAME KEY is accepted.
          if (cachedKey && sameKeyRetries < 1) {
            sameKeyRetries++;
            continue;
          }
          if (challengeRetries < 2) {
            const responseOrigin = originOf(effectiveOrigin);
            saveDdosKey(kvStore, responseOrigin, challengeKey);
            ddosKeys[responseOrigin] = challengeKey;
            if (curOrigin !== responseOrigin) {
              saveDdosKey(kvStore, curOrigin, challengeKey);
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
        if (signal && signal.aborted) return [];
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

  const streamHeaders = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Referer: `${effectiveOrigin}/`,
    Origin: effectiveOrigin,
  };

  const streams: Stream[] = [];
  const seen = new Set<string>();

  const hlsDefs = defs
    .filter((d: any) => d && d.format === "hls" && d.videoUrl)
    .map((d: any) => {
      const q = normalizeQuality(d.quality, d.height, "1080");
      return { quality: q.quality, height: q.height, url: cleanMediaUrl(d.videoUrl) };
    })
    .filter((v) => !!v.url)
    .sort((a, b) => b.height - a.height);

  const mp4Defs = defs
    .filter((d: any) => d && d.format === "mp4" && d.videoUrl && !String(d.videoUrl).includes("/video/get_media"))
    .map((d: any) => {
      const q = normalizeQuality(d.quality, d.height, "720");
      return { quality: q.quality, height: q.height, url: cleanMediaUrl(d.videoUrl) };
    })
    .filter((v) => !!v.url)
    .sort((a, b) => b.height - a.height);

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
    mp4Defs.forEach((v) => pushStream(`Direct MP4 ${v.quality}p`, v.url, "mp4", v.quality));
    hlsDefs.forEach((v) => pushStream(`HLS ${v.quality}p`, v.url, "m3u8", v.quality));
  } else {
    // Relay-first: the player auto-picks streams[0]. Direct phncdn is
    // ISP-throttled, so the relayed HLS chain comes first and the direct
    // links stay as instant failover servers.
    hlsDefs.forEach((v) => {
      const relayed = relayUrl(v.url);
      if (relayed) pushStream(`HLS ${v.quality}p (Relay Fast)`, relayed, "m3u8", v.quality);
    });
    hlsDefs.forEach((v) => pushStream(`HLS ${v.quality}p`, v.url, "m3u8", v.quality));
    mp4Defs.forEach((v) => pushStream(`Direct MP4 ${v.quality}p`, v.url, "mp4", v.quality));
  }

  return streams;
};
