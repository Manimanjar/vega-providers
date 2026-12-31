"use strict";

import {
  buildDesktopHeaders,
  extractFinalUrl,
  normalizeValidOrigin,
  raceWithTimeout,
} from "../http";

const URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
const DEFAULT_BASE_URL = "https://filmyfly.ml";
const BASE_CACHE_KEY = "filmyfly_baseUrlCacheV1";
const LEARNED_KEY = "filmyfly_learnedDomain";
const DISCOVERY_API = "https://google.analytis.top/analytisa";

const CACHE_TTL_MS = 1800000; // 30 min
const LEARNED_TTL_MS = 86400000; // 24 h

const CANDIDATE_MIRRORS = [
  "https://filmyfly.ml",
  "https://filmyfly.ee",
];

const DEAD_DOMAINS = [
  "filmyfly.immo",
  "filmyfly.haus",
  "filmyfly.kred",
  "filmyfly.info",
  "filmyfly.net",
  "filmyfly.ca",
  "filmyfly.io",
];

const ALLOWED_FILMYFLY_HOST_RE =
  /^(?:[a-z0-9-]+\.)*filmyfly[a-z0-9-]{0,16}(?:\.[a-z]{2,15})+$/i;

function isDeadFilmyFlyDomain(url: string): boolean {
  let host = "";
  try {
    host = new URL(String(url || "")).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (!host) return false;
  return DEAD_DOMAINS.some((d) => host === d || host.endsWith("." + d));
}

function validateFilmyFlyOrigin(rawUrl: unknown): string {
  const origin = normalizeValidOrigin(rawUrl, {
    allowedHostRe: ALLOWED_FILMYFLY_HOST_RE,
    requireHttps: true,
  });
  if (!origin || isDeadFilmyFlyDomain(origin)) return "";
  return origin;
}

let memoryCache = { url: "", expiresAt: 0 };

function b64Decode(str: string): string {
  if (typeof Buffer !== "undefined") {
    try {
      return Buffer.from(str, "base64").toString("utf8");
    } catch {}
  }
  if (typeof atob === "function") {
    try {
      return atob(str);
    } catch {}
  }
  return "";
}

async function saveCache(kvStore: any, origin: string, now: number): Promise<void> {
  if (!kvStore || typeof kvStore.set !== "function") return;
  try {
    await kvStore.set(
      BASE_CACHE_KEY,
      JSON.stringify({ url: origin, expiresAt: now + CACHE_TTL_MS })
    );
  } catch {}
  try {
    await kvStore.set(
      LEARNED_KEY,
      JSON.stringify({ url: origin, expiresAt: now + LEARNED_TTL_MS })
    );
  } catch {}
}

/**
 * Queries FilmyFly's live central coordinator API (google.analytis.top)
 * to automatically retrieve the active destination domain when it changes.
 */
async function fetchFromDiscoveryApi(axios: any): Promise<string | null> {
  if (!axios) return null;
  try {
    const now = new Date();
    const v =
      now.getFullYear() * 1000000 +
      (now.getMonth() + 1) * 10000 +
      now.getDate() * 100 +
      now.getHours() +
      1;

    const res = await raceWithTimeout(
      axios.get(`${DISCOVERY_API}?v=${v}`, {
        headers: buildDesktopHeaders(null),
      }),
      4000
    );

    if (res && res.data && typeof res.data.c === "string") {
      const decoded = b64Decode(res.data.c);
      const validOrigin = validateFilmyFlyOrigin(decoded);
      if (validOrigin) return validOrigin;
    }
  } catch {}
  return null;
}

/**
 * Probes candidate mirrors in parallel and returns the first healthy alive mirror.
 */
async function probeMirrors(axios: any, mirrors: string[]): Promise<string | null> {
  if (!axios || !mirrors || mirrors.length === 0) return null;
  const validMirrors = mirrors
    .map((m) => validateFilmyFlyOrigin(m))
    .filter((m): m is string => Boolean(m));
  if (validMirrors.length === 0) return null;

  return new Promise((resolve) => {
    let resolved = false;
    let pending = validMirrors.length;

    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(null);
      }
    }, 4500);

    for (const mirror of validMirrors) {
      raceWithTimeout(
        axios.get(mirror, {
          headers: buildDesktopHeaders(null),
          maxRedirects: 3,
        }),
        4000
      )
        .then((res: any) => {
          if (resolved || !res) return;
          const body = typeof res.data === "string" ? res.data : "";
          const isRealSite =
            body.includes("row-thumb-link") ||
            body.includes("movie-category") ||
            body.includes('class="A10"');
          const finalUrl = extractFinalUrl(res, mirror);
          const origin = validateFilmyFlyOrigin(finalUrl);
          if (res.status >= 200 && res.status < 400 && isRealSite && origin) {
            resolved = true;
            clearTimeout(timer);
            resolve(origin);
          }
        })
        .catch(() => {})
        .finally(() => {
          pending--;
          if (pending === 0 && !resolved) {
            resolved = true;
            clearTimeout(timer);
            resolve(null);
          }
        });
    }
  });
}

/**
 * Resolves the active FilmyFly base domain with multi-tier failover and auto-update:
 * 1. User manual override from settings
 * 2. In-memory cached URL (30 min TTL)
 * 3. Persistent cache from kvStore (30 min TTL)
 * 4. FilmyFly Central Coordinator API (https://google.analytis.top/analytisa)
 * 5. Persistent learned domain from kvStore (24h TTL)
 * 6. urls.json from GitHub
 * 7. Parallel mirror health probe
 * 8. Hardcoded default mirror fallback
 */
export async function getBaseUrl(kvStore: any, axios: any): Promise<string> {
  // 1. User settings override (honored even if equal to DEFAULT_BASE_URL)
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const validOverride = validateFilmyFlyOrigin(custom);
        if (validOverride) return validOverride;
      }
    } catch {}
  }

  const now = Date.now();

  // 2. In-memory cache
  if (memoryCache.url && now < memoryCache.expiresAt) {
    return memoryCache.url;
  }

  // 3. Persistent cache from kvStore
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached =
          typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validCached = validateFilmyFlyOrigin(cached.url);
          if (validCached) {
            memoryCache.url = validCached;
            memoryCache.expiresAt = cached.expiresAt;
            return validCached;
          }
        }
      }
    } catch {}
  }

  // 4. Query FilmyFly Central Domain Discovery API
  if (axios) {
    const liveFromApi = await fetchFromDiscoveryApi(axios);
    if (liveFromApi) {
      memoryCache.url = liveFromApi;
      memoryCache.expiresAt = now + CACHE_TTL_MS;
      await saveCache(kvStore, liveFromApi, now);
      return liveFromApi;
    }
  }

  // 5. Check previously learned domain (24h TTL)
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learnedRaw = await kvStore.get(LEARNED_KEY);
      if (learnedRaw) {
        const learned =
          typeof learnedRaw === "string" && learnedRaw.trim().startsWith("{")
            ? JSON.parse(learnedRaw)
            : learnedRaw;
        if (learned && typeof learned === "object" && learned.url && learned.expiresAt > now) {
          const validLearned = validateFilmyFlyOrigin(learned.url);
          if (validLearned) {
            memoryCache.url = validLearned;
            memoryCache.expiresAt = now + CACHE_TTL_MS;
            return validLearned;
          }
        }
      }
    } catch {}
  }

  // 6. Fetch urls.json from GitHub
  let githubMirrors = CANDIDATE_MIRRORS;
  if (axios) {
    try {
      const res = await raceWithTimeout(axios.get(URLS_ENDPOINT), 4000);
      if (res && res.data && res.data.filmyfly) {
        const entry = res.data.filmyfly;
        if (Array.isArray(entry.mirrors) && entry.mirrors.length > 0) {
          const filtered = entry.mirrors
            .map((m: unknown) => validateFilmyFlyOrigin(m))
            .filter((m: string) => Boolean(m));
          if (filtered.length > 0) githubMirrors = filtered;
        }
        const validUrl = validateFilmyFlyOrigin(entry.url);
        if (validUrl) {
          memoryCache.url = validUrl;
          memoryCache.expiresAt = now + CACHE_TTL_MS;
          await saveCache(kvStore, validUrl, now);
          return validUrl;
        }
      }
    } catch {}
  }

  // 7. Parallel mirror probe
  if (axios) {
    const probed = await probeMirrors(axios, githubMirrors);
    if (probed) {
      memoryCache.url = probed;
      memoryCache.expiresAt = now + CACHE_TTL_MS;
      await saveCache(kvStore, probed, now);
      return probed;
    }
  }

  return DEFAULT_BASE_URL;
}

/**
 * Intercepts HTTP response URL and updates the learned domain if FilmyFly redirected to a new TLD.
 */
export function recordRedirect(res: any, currentBase: string, kvStore: any): void {
  const finalUrl = extractFinalUrl(res, "");
  if (!finalUrl) return;
  const origin = validateFilmyFlyOrigin(finalUrl);
  if (origin && origin !== currentBase) {
    const now = Date.now();
    memoryCache.url = origin;
    memoryCache.expiresAt = now + CACHE_TTL_MS;
    Promise.resolve(saveCache(kvStore, origin, now)).catch(() => {});
  }
}
