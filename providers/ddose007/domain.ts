"use strict";

import {
  buildDesktopHeaders,
  extractFinalUrl,
  normalizeValidOrigin,
  raceWithTimeout,
} from "../http";

const URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
const DEFAULT_BASE_URL = "https://ddose007.co";
const BASE_CACHE_KEY = "ddose007_baseUrlCacheV4";
const LEARNED_KEY = "ddose007_learnedDomainV2";

const CACHE_TTL_MS = 1800000; // 30 min
const FALLBACK_TTL_MS = 300000; // 5 min
const LEARNED_TTL_MS = 86400000; // 24 h

const CANDIDATE_MIRRORS = [
  "https://ddose007.co",
  "https://ddose007.cc",
];

const ALLOWED_DDOSE_HOST_RE = /(?:^|\.)ddose007\.(?:co|cc)$/i;

let memoryCache = { url: "", expiresAt: 0 };

function validateDdoseOrigin(rawUrl: unknown): string {
  const origin = normalizeValidOrigin(rawUrl, {
    allowedHostRe: ALLOWED_DDOSE_HOST_RE,
    requireHttps: true,
  });
  if (!origin || origin.toLowerCase().includes("instavipclub")) return "";
  return origin;
}

async function saveCache(kvStore: any, origin: string, now: number, ttl = CACHE_TTL_MS): Promise<void> {
  if (!kvStore || typeof kvStore.set !== "function") return;
  try {
    await kvStore.set(
      BASE_CACHE_KEY,
      JSON.stringify({ url: origin, expiresAt: now + ttl })
    );
  } catch {}
  try {
    await kvStore.set(
      LEARNED_KEY,
      JSON.stringify({ url: origin, expiresAt: now + LEARNED_TTL_MS })
    );
  } catch {}
}

export async function resetDomainCache(kvStore: any): Promise<void> {
  memoryCache = { url: "", expiresAt: 0 };
  if (!kvStore) return;
  const keys = [BASE_CACHE_KEY, LEARNED_KEY, "baseUrlOverride"];
  for (const k of keys) {
    try {
      if (typeof kvStore.delete === "function") {
        await kvStore.delete(k);
      } else if (typeof kvStore.set === "function") {
        await kvStore.set(k, "");
      }
    } catch {}
  }
}

async function isHealthyMirror(axios: any, mirror: string): Promise<boolean> {
  const validMirror = validateDdoseOrigin(mirror);
  if (!axios || !validMirror) return false;
  try {
    const res = await raceWithTimeout(
      axios.get(validMirror, {
        headers: buildDesktopHeaders(null),
        maxRedirects: 3,
      }),
      4000
    );
    if (res && res.status >= 200 && res.status < 400) {
      const dataStr = typeof res.data === "string" ? res.data : "";
      const finalOrigin = validateDdoseOrigin(extractFinalUrl(res, validMirror));
      const hasMarker =
        dataStr.includes("video-block") ||
        /ddose007/i.test(dataStr);
      if (
        finalOrigin &&
        hasMarker &&
        !dataStr.includes("Just a moment...") &&
        !dataStr.includes("cf-mitigated") &&
        !res.headers?.["cf-mitigated"]
      ) {
        return true;
      }
    }
  } catch {}
  return false;
}

/**
 * Probes candidate mirrors in order and returns the first healthy alive mirror.
 */
async function probeMirrors(axios: any, mirrors: string[]): Promise<string | null> {
  if (!axios || !mirrors || mirrors.length === 0) return null;
  for (const mirror of mirrors) {
    const valid = validateDdoseOrigin(mirror);
    if (!valid) continue;
    const ok = await isHealthyMirror(axios, valid);
    if (ok) return valid;
  }
  return null;
}

/**
 * Resolves the active Ddose007 base domain with multi-tier failover and auto-update.
 */
export async function getBaseUrl(kvStore: any, axios: any): Promise<string> {
  // 1. User settings override (honored for ddose007.co and ddose007.cc)
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const validOverride = validateDdoseOrigin(custom);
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
          const validCached = validateDdoseOrigin(cached.url);
          if (validCached) {
            memoryCache.url = validCached;
            memoryCache.expiresAt = cached.expiresAt;
            return validCached;
          }
        }
      }
    } catch {}
  }

  // 4. Check previously learned domain (24h TTL)
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learnedRaw = await kvStore.get(LEARNED_KEY);
      if (learnedRaw) {
        const learned =
          typeof learnedRaw === "string" && learnedRaw.trim().startsWith("{")
            ? JSON.parse(learnedRaw)
            : learnedRaw;
        if (learned && typeof learned === "object" && learned.url && learned.expiresAt > now) {
          const validLearned = validateDdoseOrigin(learned.url);
          if (validLearned) {
            memoryCache.url = validLearned;
            memoryCache.expiresAt = now + FALLBACK_TTL_MS;
            return validLearned;
          }
        }
      }
    } catch {}
  }

  // 5. Awaited urls.json check (bounded timeout; never leaks background pool threads)
  if (axios) {
    try {
      const res = await raceWithTimeout(axios.get(URLS_ENDPOINT), 3000);
      const entry = res && res.data && res.data.ddose007;
      if (entry) {
        const candidates: string[] = [];
        const primary = validateDdoseOrigin(entry.url);
        if (primary) candidates.push(primary);
        if (Array.isArray(entry.mirrors)) {
          for (const m of entry.mirrors) {
            const vm = validateDdoseOrigin(m);
            if (vm && !candidates.includes(vm)) candidates.push(vm);
          }
        }
        const healthy = await probeMirrors(
          axios,
          candidates.length > 0 ? candidates : CANDIDATE_MIRRORS
        );
        if (healthy) {
          memoryCache.url = healthy;
          memoryCache.expiresAt = now + CACHE_TTL_MS;
          await saveCache(kvStore, healthy, now, CACHE_TTL_MS);
          return healthy;
        }
      }
    } catch {}
  }

  // 6. Fallback to canonical DEFAULT_BASE_URL and cache briefly to avoid repeated stalls
  memoryCache.url = DEFAULT_BASE_URL;
  memoryCache.expiresAt = now + FALLBACK_TTL_MS;
  if (kvStore && typeof kvStore.set === "function") {
    try {
      await kvStore.set(
        BASE_CACHE_KEY,
        JSON.stringify({ url: DEFAULT_BASE_URL, expiresAt: memoryCache.expiresAt })
      );
    } catch {}
  }
  return DEFAULT_BASE_URL;
}

/**
 * Intercepts HTTP response URL and updates the learned domain if Ddose007 redirected to a new TLD.
 */
export function recordRedirect(res: any, currentBase: string, kvStore: any): void {
  const finalUrl = extractFinalUrl(res, "");
  if (!finalUrl) return;
  const origin = validateDdoseOrigin(finalUrl);
  if (origin && origin !== currentBase) {
    const now = Date.now();
    memoryCache.url = origin;
    memoryCache.expiresAt = now + CACHE_TTL_MS;
    Promise.resolve(saveCache(kvStore, origin, now, CACHE_TTL_MS)).catch(() => {});
  }
}
