/**
 * Shared Vega App v6.0.1 network, header, URL-safety, and KV-key helpers.
 * Bundled into each provider module by esbuild (zero runtime dependencies).
 */

export const ANDROID_CHROME_UA =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

export const DESKTOP_CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const DESKTOP_SEC_CH_UA =
  '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"';

export const ANDROID_SEC_CH_UA =
  '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"';

const CLIENT_HINT_KEYS = new Set([
  "user-agent",
  "sec-ch-ua",
  "sec-ch-ua-mobile",
  "sec-ch-ua-platform",
  "sec-ch-ua-full-version-list",
]);

function stripKeysCaseInsensitive(
  source: Record<string, string> | undefined | null,
  blocked: Set<string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!source || typeof source !== "object") return out;
  for (const [key, value] of Object.entries(source)) {
    if (value == null) continue;
    if (blocked.has(key.toLowerCase())) continue;
    out[key] = String(value);
  }
  return out;
}

/**
 * Build Desktop Windows Chrome headers without leaving contradictory
 * Android Client Hints from Vega's `commonHeaders`.
 * Note: Vega's `normalizeHeaders` seeds requests with `{...commonHeaders}`,
 * so we explicitly set matching lowercase keys matching `headers.ts`.
 */
export function buildDesktopHeaders(
  commonHeaders?: Record<string, string> | null,
  extra?: Record<string, string> | null,
): Record<string, string> {
  const base = stripKeysCaseInsensitive(commonHeaders, CLIENT_HINT_KEYS);
  const out: Record<string, string> = {
    ...base,
    "sec-ch-ua": DESKTOP_SEC_CH_UA,
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
    "User-Agent": DESKTOP_CHROME_UA,
  };
  if (extra && typeof extra === "object") {
    for (const [key, value] of Object.entries(extra)) {
      if (value == null) continue;
      // Avoid duplicate case-variant keys for client hints / UA.
      if (CLIENT_HINT_KEYS.has(key.toLowerCase())) {
        for (const existing of Object.keys(out)) {
          if (existing.toLowerCase() === key.toLowerCase()) delete out[existing];
        }
      }
      out[key] = String(value);
    }
  }
  return out;
}

/**
 * Build Mobile Android Chrome headers consistent with Vega's `commonHeaders`.
 */
export function buildMobileHeaders(
  commonHeaders?: Record<string, string> | null,
  extra?: Record<string, string> | null,
): Record<string, string> {
  const base = stripKeysCaseInsensitive(commonHeaders, CLIENT_HINT_KEYS);
  const out: Record<string, string> = {
    ...base,
    "sec-ch-ua": ANDROID_SEC_CH_UA,
    "sec-ch-ua-mobile": "?1",
    "sec-ch-ua-platform": '"Android"',
    "User-Agent": ANDROID_CHROME_UA,
  };
  if (extra && typeof extra === "object") {
    for (const [key, value] of Object.entries(extra)) {
      if (value == null) continue;
      if (CLIENT_HINT_KEYS.has(key.toLowerCase())) {
        for (const existing of Object.keys(out)) {
          if (existing.toLowerCase() === key.toLowerCase()) delete out[existing];
        }
      }
      out[key] = String(value);
    }
  }
  return out;
}

/**
 * Clean playback headers for offsite/direct CDN media URLs (no leaked site cookies
 * or contradictory Client Hints).
 */
export function buildMediaHeaders(opts?: {
  referer?: string;
  origin?: string;
  userAgent?: string;
}): Record<string, string> {
  const out: Record<string, string> = {
    "User-Agent": (opts && opts.userAgent) || DESKTOP_CHROME_UA,
  };
  if (opts && opts.referer) out.Referer = opts.referer;
  if (opts && opts.origin) out.Origin = opts.origin;
  return out;
}

/**
 * Client-side timeout + AbortSignal guard. Vega v6.0.1's `sandboxAxiosAdapter`
 * ignores `config.timeout` (30s native hard timeout) and does not forward `signal`.
 * Racing against this prevents callers from stalling for 30s+ on slow/dead hosts.
 */
export function raceWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  signal?: AbortSignal | null,
): Promise<T> {
  if (signal && signal.aborted) {
    const err: any = new Error("Aborted");
    err.name = "AbortError";
    err.code = "ERR_CANCELED";
    return Promise.reject(err);
  }
  if (!timeoutMs || timeoutMs <= 0) {
    return promise;
  }
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const onAbort = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const err: any = new Error("Aborted");
      err.name = "AbortError";
      err.code = "ERR_CANCELED";
      reject(err);
    };
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (signal && typeof signal.removeEventListener === "function") {
        signal.removeEventListener("abort", onAbort);
      }
      const err: any = new Error(`Request timed out after ${timeoutMs}ms`);
      err.name = "TimeoutError";
      err.code = "ETIMEDOUT";
      reject(err);
    }, timeoutMs);

    if (signal && typeof signal.addEventListener === "function") {
      signal.addEventListener("abort", onAbort, { once: true });
    }

    Promise.resolve(promise).then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (signal && typeof signal.removeEventListener === "function") {
          signal.removeEventListener("abort", onAbort);
        }
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (signal && typeof signal.removeEventListener === "function") {
          signal.removeEventListener("abort", onAbort);
        }
        reject(err);
      },
    );
  });
}

export function isAbortError(err: any, signal?: AbortSignal | null): boolean {
  if (signal && signal.aborted) return true;
  if (!err) return false;
  return err.name === "AbortError" || err.code === "ERR_CANCELED";
}

function isPrivateIpv4Parts(parts: number[]): boolean {
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

export function isPrivateOrLocalHostname(rawHost: string): boolean {
  let host = String(rawHost || "").trim().toLowerCase();
  if (!host) return true;
  if (host.startsWith("[") && host.endsWith("]")) {
    host = host.slice(1, -1);
  }
  const zoneIdx = host.indexOf("%");
  if (zoneIdx >= 0) host = host.slice(0, zoneIdx);
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".lan") ||
    host.endsWith(".home") ||
    host.endsWith(".internal") ||
    host.endsWith(".intranet") ||
    host.endsWith(".arpa")
  ) {
    return true;
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const parts = host.split(".").map((p) => Number(p));
    if (parts.every((p) => Number.isInteger(p) && p >= 0 && p <= 255)) {
      return isPrivateIpv4Parts(parts);
    }
    return true;
  }
  if (host.includes(":")) {
    return (
      host === "::" ||
      host === "::1" ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe8") ||
      host.startsWith("fe9") ||
      host.startsWith("fea") ||
      host.startsWith("feb") ||
      host.startsWith("::ffff:127.") ||
      host.startsWith("::ffff:10.") ||
      host.startsWith("::ffff:192.168.") ||
      host.startsWith("::ffff:169.254.")
    );
  }
  if (!host.includes(".")) return true;
  return false;
}

/**
 * Validate and normalize an origin URL (e.g. `https://example.com`).
 * Returns `""` if invalid, non-public, non-HTTPS (when required), has credentials,
 * or fails `allowedHostRe`.
 */
export function normalizeValidOrigin(
  rawUrl: unknown,
  opts?: { allowedHostRe?: RegExp; requireHttps?: boolean },
): string {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "";
  }
  const requireHttps = opts && opts.requireHttps !== undefined ? opts.requireHttps : true;
  if (requireHttps ? parsed.protocol !== "https:" : parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "";
  }
  if (parsed.username || parsed.password) return "";
  if (isPrivateOrLocalHostname(parsed.hostname)) return "";
  if (opts && opts.allowedHostRe && !opts.allowedHostRe.test(parsed.hostname.toLowerCase())) {
    return "";
  }
  return parsed.origin.replace(/\/+$/, "");
}

/**
 * Validate and normalize an HTTP(S) URL (resolving protocol-relative `//...`
 * and optional relative paths against `baseUrl`). Rejects non-http(s),
 * embedded credentials, and private/local hosts.
 */
export function normalizeSafeHttpUrl(rawUrl: unknown, baseUrl?: string): string {
  if (typeof rawUrl !== "string") return "";
  let trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("//")) {
    trimmed = "https:" + trimmed;
  } else if (/^(?:javascript|data|mailto|tel|vbscript|blob|file|intent):/i.test(trimmed)) {
    return "";
  }
  let parsed: URL;
  try {
    parsed = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed);
  } catch {
    return "";
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
  if (parsed.username || parsed.password) return "";
  if (isPrivateOrLocalHostname(parsed.hostname)) return "";
  return parsed.href;
}

/**
 * Extract the final URL after redirects from an Axios/fetch response across
 * Vega sandbox, React Native, and Node.
 */
export function extractFinalUrl(res: any, fallback = ""): string {
  const candidates = [
    res && res.url,
    res && res.request && res.request.responseURL,
    res && res.request && res.request.res && res.request.res.responseUrl,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && /^https?:\/\//i.test(c)) {
      return c;
    }
  }
  return fallback;
}

/**
 * Deterministic 32-bit FNV-1a hex hash (no Node `crypto` needed in Web Worker).
 */
export function fnv1aHex(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/**
 * Build a `kvStore` key guaranteed to stay well under Vega v6.0.1's 256-char limit
 * (leaving headroom for chunk suffixes like `:g123456:c99`).
 */
export function safeKvKey(prefix: string, suffix: string, maxLen = 210): string {
  const cleanSuffix = String(suffix || "");
  const full = prefix + cleanSuffix;
  if (full.length <= maxLen) return full;
  const hash = fnv1aHex(cleanSuffix);
  const avail = Math.max(0, maxLen - prefix.length - 10);
  return prefix + cleanSuffix.slice(0, avail) + "_" + hash;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "-",
  mdash: "-",
  hellip: "...",
  lsquo: "'",
  rsquo: "'",
  ldquo: '"',
  rdquo: '"',
};

export function decodeHtmlEntities(input: unknown): string {
  if (input == null) return "";
  const str = String(input);
  if (str.indexOf("&") === -1) return str;
  return str.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (full, ent: string) => {
    if (ent[0] === "#") {
      const code =
        ent[1] === "x" || ent[1] === "X"
          ? parseInt(ent.slice(2), 16)
          : parseInt(ent.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try {
          return String.fromCodePoint(code);
        } catch {
          return full;
        }
      }
      return full;
    }
    const mapped = NAMED_ENTITIES[ent.toLowerCase()];
    return mapped !== undefined ? mapped : full;
  });
}

/**
 * Safely collect `set-cookie` / `x-set-cookie` headers whether string or array.
 */
export function extractSetCookies(headers: any): string[] {
  if (!headers || typeof headers !== "object") return [];
  const raw =
    headers["set-cookie"] ??
    headers["Set-Cookie"] ??
    headers["x-set-cookie"] ??
    headers["X-Set-Cookie"];
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  const pairs: string[] = [];
  for (const entry of arr) {
    if (typeof entry !== "string") continue;
    // Handle comma-joined cookies without splitting inside Expires=Thu, 01 Jan ...
    for (const part of entry.split(/,(?=\s*[^;,\s]+=)/)) {
      const pair = part.split(";")[0].trim();
      if (pair && pair.includes("=")) pairs.push(pair);
    }
  }
  return pairs;
}

/**
 * Merge cookie header string from `providerContext.getCookies(url)` and optional
 * response `set-cookie` headers.
 */
export function mergeCookieHeader(
  baseMap?: Record<string, string> | null,
  extraPairs?: string[] | null,
): string {
  const map: Record<string, string> = {};
  if (baseMap && typeof baseMap === "object") {
    for (const [k, v] of Object.entries(baseMap)) {
      if (k && v != null) map[k] = String(v);
    }
  }
  if (Array.isArray(extraPairs)) {
    for (const pair of extraPairs) {
      const eq = pair.indexOf("=");
      if (eq > 0) {
        map[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
      }
    }
  }
  return Object.entries(map)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}
