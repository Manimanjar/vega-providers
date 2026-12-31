import { normalizeValidOrigin } from "../http";

"use strict";

export const DEFAULT_BASE_URL = "https://faphouse2.com";
export const BASE_CACHE_KEY = "faphouse_baseUrlCacheV1";
export const LEARNED_KEY = "faphouse_learnedDomain";

export const ALLOWED_FH_HOST_RE = /(?:^|\.)faphouse\d*\.com$/i;

const BASE_CACHE_TTL_MS = 1800000; // 30 min
const LEARNED_TTL_MS = 86400000; // 24 hours
const DEFAULT_FALLBACK_TTL_MS = 300000; // 5 min

let memoryCache = { url: "", expiresAt: 0 };

export function validateFaphouseOrigin(rawUrl: unknown): string {
  return normalizeValidOrigin(rawUrl, {
    allowedHostRe: ALLOWED_FH_HOST_RE,
    requireHttps: true,
  });
}

export function isSameOrigin(targetUrl: string, baseUrl: string): boolean {
  try {
    return new URL(targetUrl).origin === new URL(baseUrl).origin;
  } catch {
    return false;
  }
}

/**
 * Rewrites a link's origin to the active base URL origin only if it is already
 * an allowed FapHouse host (or relative path). Preserves path, query, and hash.
 */
export function rewriteToBase(link: string, baseUrl: string): string {
  if (!link || !baseUrl) return link;
  try {
    const base = new URL(baseUrl);
    const trimmed = link.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      return new URL(trimmed, base.origin).toString();
    }
    const u = new URL(trimmed);
    if (!ALLOWED_FH_HOST_RE.test(u.hostname.toLowerCase())) {
      return trimmed;
    }
    if (u.origin !== base.origin) {
      u.protocol = base.protocol;
      u.host = base.host;
      return u.toString();
    }
    return trimmed;
  } catch {
    return link;
  }
}

/**
 * Validates a urls.json payload for FapHouse against the strict host allowlist.
 */
export function parseUrlsJsonFaphouseOrigin(data: any): string {
  const raw = data && data.faphouse && data.faphouse.url;
  return validateFaphouseOrigin(raw);
}

/**
 * Resolves the active FapHouse base domain:
 * 1. User manual override from settings (validated, honored even if equal to default)
 * 2. In-memory cached URL (30 min TTL)
 * 3. Persistent cache from kvStore
 * 4. Learned domain from kvStore (24h TTL; backward-compat legacy string)
 * 5. Hardcoded default mirror fallback (no un-awaited background HTTP on cold start)
 */
export async function getBaseUrl(kvStore: any, _axios?: any): Promise<string> {
  // 1. User settings override (honored even if equal to DEFAULT_BASE_URL)
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const validated = validateFaphouseOrigin(custom);
        if (validated) return validated;
      }
    } catch {}
  }

  const now = Date.now();

  // 2. In-memory cache
  if (memoryCache.url && now < memoryCache.expiresAt) {
    const validated = validateFaphouseOrigin(memoryCache.url);
    if (validated) return validated;
    memoryCache = { url: "", expiresAt: 0 };
  }

  // 3. Persistent cache from kvStore
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached =
          typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validated = validateFaphouseOrigin(cached.url);
          if (validated) {
            memoryCache = { url: validated, expiresAt: cached.expiresAt };
            return validated;
          }
        }
      }
    } catch {}
  }

  // 4. Persistent learned domain (24h TTL; backward-compat with legacy string)
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learnedRaw = await kvStore.get(LEARNED_KEY);
      let learnedUrl = "";
      if (learnedRaw && typeof learnedRaw === "object") {
        const ts = Number(learnedRaw.ts) || 0;
        if (ts > 0 && now - ts < LEARNED_TTL_MS) {
          learnedUrl = validateFaphouseOrigin(learnedRaw.url);
        }
      } else if (typeof learnedRaw === "string") {
        const trimmed = learnedRaw.trim();
        if (trimmed.startsWith("{")) {
          const parsed = JSON.parse(trimmed);
          const ts = Number(parsed && parsed.ts) || 0;
          if (ts > 0 && now - ts < LEARNED_TTL_MS) {
            learnedUrl = validateFaphouseOrigin(parsed && parsed.url);
          }
        } else {
          // Legacy plain URL string
          learnedUrl = validateFaphouseOrigin(trimmed);
        }
      }
      if (learnedUrl) {
        memoryCache = { url: learnedUrl, expiresAt: now + BASE_CACHE_TTL_MS };
        return learnedUrl;
      }
    } catch {}
  }

  // 5. Immediate default fallback (avoids leaking un-awaited pool threads in fresh Workers)
  memoryCache = { url: DEFAULT_BASE_URL, expiresAt: now + DEFAULT_FALLBACK_TTL_MS };
  return DEFAULT_BASE_URL;
}

/**
 * Automatically records a redirect when a request redirects to another
 * allowlisted HTTPS FapHouse domain.
 */
export async function recordRedirect(
  kvStore: any,
  requestedUrl: string,
  finalUrl: string
): Promise<void> {
  if (!requestedUrl || !finalUrl || requestedUrl === finalUrl) return;
  try {
    const origOrigin = validateFaphouseOrigin(requestedUrl);
    const finalOrigin = validateFaphouseOrigin(finalUrl);
    if (!finalOrigin) return;
    if (origOrigin !== finalOrigin) {
      const now = Date.now();
      memoryCache = { url: finalOrigin, expiresAt: now + BASE_CACHE_TTL_MS };
      if (kvStore && typeof kvStore.set === "function") {
        try {
          await kvStore.set(
            LEARNED_KEY,
            JSON.stringify({ url: finalOrigin, ts: now })
          );
        } catch {}
        try {
          await kvStore.set(BASE_CACHE_KEY, JSON.stringify(memoryCache));
        } catch {}
      }
    }
  } catch {}
}

/**
 * Clears the learned domain and cached base URL so the provider reverts to default.
 */
export async function resetLearnedDomain(kvStore: any): Promise<void> {
  memoryCache = { url: "", expiresAt: 0 };
  if (kvStore && typeof kvStore.delete === "function") {
    try {
      await kvStore.delete(LEARNED_KEY);
    } catch {}
    try {
      await kvStore.delete(BASE_CACHE_KEY);
    } catch {}
  }
}
