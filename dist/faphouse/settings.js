// @vega-provider faphouse
// @vega-version 1.0.7
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// providers/faphouse/settings.ts
var settings_exports = {};
__export(settings_exports, {
  getSettingsSchema: () => getSettingsSchema,
  onSettingsAction: () => onSettingsAction
});
module.exports = __toCommonJS(settings_exports);

// providers/http.ts
var DESKTOP_CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var DESKTOP_SEC_CH_UA = '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"';
var CLIENT_HINT_KEYS = /* @__PURE__ */ new Set([
  "user-agent",
  "sec-ch-ua",
  "sec-ch-ua-mobile",
  "sec-ch-ua-platform",
  "sec-ch-ua-full-version-list"
]);
function stripKeysCaseInsensitive(source, blocked) {
  const out = {};
  if (!source || typeof source !== "object") return out;
  for (const [key, value] of Object.entries(source)) {
    if (value == null) continue;
    if (blocked.has(key.toLowerCase())) continue;
    out[key] = String(value);
  }
  return out;
}
function buildDesktopHeaders(commonHeaders, extra) {
  const base = stripKeysCaseInsensitive(commonHeaders, CLIENT_HINT_KEYS);
  const out = {
    ...base,
    "sec-ch-ua": DESKTOP_SEC_CH_UA,
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
    "User-Agent": DESKTOP_CHROME_UA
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
function raceWithTimeout(promise, timeoutMs, signal) {
  if (signal && signal.aborted) {
    const err = new Error("Aborted");
    err.name = "AbortError";
    err.code = "ERR_CANCELED";
    return Promise.reject(err);
  }
  if (!timeoutMs || timeoutMs <= 0) {
    return promise;
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const onAbort = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const err = new Error("Aborted");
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
      const err = new Error(`Request timed out after ${timeoutMs}ms`);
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
      }
    );
  });
}
function isPrivateIpv4Parts(parts) {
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
function isPrivateOrLocalHostname(rawHost) {
  let host = String(rawHost || "").trim().toLowerCase();
  if (!host) return true;
  if (host.startsWith("[") && host.endsWith("]")) {
    host = host.slice(1, -1);
  }
  const zoneIdx = host.indexOf("%");
  if (zoneIdx >= 0) host = host.slice(0, zoneIdx);
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".lan") || host.endsWith(".home") || host.endsWith(".internal") || host.endsWith(".intranet") || host.endsWith(".arpa")) {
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
    return host === "::" || host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe8") || host.startsWith("fe9") || host.startsWith("fea") || host.startsWith("feb") || host.startsWith("::ffff:127.") || host.startsWith("::ffff:10.") || host.startsWith("::ffff:192.168.") || host.startsWith("::ffff:169.254.");
  }
  if (!host.includes(".")) return true;
  return false;
}
function normalizeValidOrigin(rawUrl, opts) {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "";
  }
  const requireHttps = opts && opts.requireHttps !== void 0 ? opts.requireHttps : true;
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

// providers/faphouse/domain.ts
var DEFAULT_BASE_URL = "https://faphouse2.com";
var BASE_CACHE_KEY = "faphouse_baseUrlCacheV1";
var LEARNED_KEY = "faphouse_learnedDomain";
var ALLOWED_FH_HOST_RE = /(?:^|\.)faphouse\d*\.com$/i;
var BASE_CACHE_TTL_MS = 18e5;
var LEARNED_TTL_MS = 864e5;
var DEFAULT_FALLBACK_TTL_MS = 3e5;
var memoryCache = { url: "", expiresAt: 0 };
function validateFaphouseOrigin(rawUrl) {
  return normalizeValidOrigin(rawUrl, {
    allowedHostRe: ALLOWED_FH_HOST_RE,
    requireHttps: true
  });
}
async function getBaseUrl(kvStore, _axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const validated = validateFaphouseOrigin(custom);
        if (validated) return validated;
      }
    } catch {
    }
  }
  const now = Date.now();
  if (memoryCache.url && now < memoryCache.expiresAt) {
    const validated = validateFaphouseOrigin(memoryCache.url);
    if (validated) return validated;
    memoryCache = { url: "", expiresAt: 0 };
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validated = validateFaphouseOrigin(cached.url);
          if (validated) {
            memoryCache = { url: validated, expiresAt: cached.expiresAt };
            return validated;
          }
        }
      }
    } catch {
    }
  }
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
          learnedUrl = validateFaphouseOrigin(trimmed);
        }
      }
      if (learnedUrl) {
        memoryCache = { url: learnedUrl, expiresAt: now + BASE_CACHE_TTL_MS };
        return learnedUrl;
      }
    } catch {
    }
  }
  memoryCache = { url: DEFAULT_BASE_URL, expiresAt: now + DEFAULT_FALLBACK_TTL_MS };
  return DEFAULT_BASE_URL;
}
async function resetLearnedDomain(kvStore) {
  memoryCache = { url: "", expiresAt: 0 };
  if (kvStore && typeof kvStore.delete === "function") {
    try {
      await kvStore.delete(LEARNED_KEY);
    } catch {
    }
    try {
      await kvStore.delete(BASE_CACHE_KEY);
    } catch {
    }
  }
}

// providers/faphouse/settings.ts
function normalizeCookie(raw) {
  return String(raw || "").replace(/^cookie\s*:\s*/i, "").replace(/[\r\n\t]+/g, " ").trim();
}
function buildCookieHeader(sessionCookie) {
  const parts = [];
  if (sessionCookie) parts.push(sessionCookie);
  if (!/(?:^|;\s*)siteMode=/i.test(sessionCookie)) parts.push("siteMode=desktop");
  if (!/(?:^|;\s*)locale=/i.test(sessionCookie)) parts.push("locale=en");
  return parts.join("; ");
}
function extractUserObject(html) {
  const m = html.match(/"user"\s*:\s*\{/);
  if (!m || m.index === void 0) return null;
  const start = m.index + m[0].length - 1;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < Math.min(html.length, start + 2e3); i++) {
    const ch = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(start, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}
async function checkFapHouseSession(axios, commonHeaders, baseUrl, sessionCookie) {
  const cookieHeader = buildCookieHeader(sessionCookie);
  try {
    const headers = buildDesktopHeaders(commonHeaders, {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      Referer: `${baseUrl}/`,
      Cookie: cookieHeader
    });
    const res = await raceWithTimeout(
      axios.get(`${baseUrl}/`, {
        headers,
        timeout: 8e3,
        maxRedirects: 5
      }),
      8e3
    );
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html || html.length < 500) {
      return {
        state: "unknown",
        username: "",
        reason: "empty response from FapHouse"
      };
    }
    const userObj = extractUserObject(html);
    if (userObj && typeof userObj === "object" && "isGuest" in userObj) {
      const id = Number(userObj.id) || 0;
      if (userObj.isGuest === false && id > 0) {
        const username = typeof userObj.username === "string" ? userObj.username.trim() : "";
        return { state: "working", username, reason: "" };
      }
      if (userObj.isGuest === true) {
        return {
          state: "failed",
          username: "",
          reason: "session is logged out (guest mode active)"
        };
      }
    }
    if (html.includes("/logout")) {
      return { state: "working", username: "", reason: "" };
    }
    if (html.includes("/login") || html.includes("Sign in")) {
      return {
        state: "failed",
        username: "",
        reason: "session cookie is invalid or expired"
      };
    }
    return {
      state: "unknown",
      username: "",
      reason: "could not determine login state"
    };
  } catch {
    return {
      state: "unknown",
      username: "",
      reason: "the site did not answer the login check"
    };
  }
}
var getSettingsSchema = async function({
  providerContext
}) {
  const { axios, kvStore, commonHeaders } = providerContext || {};
  let statusLine;
  try {
    const rawCookie = kvStore && typeof kvStore.get === "function" ? await kvStore.get("sessionCookie") : "";
    const sessionCookie = normalizeCookie(rawCookie);
    if (!sessionCookie) {
      statusLine = "Status: Not logged in \u2014 guest mode (30-60s trailers only). Paste a working member cookie below to stream full videos.";
    } else if (!axios) {
      statusLine = "Status: Could not verify right now (HTTP client unavailable).";
    } else {
      const baseUrl = await getBaseUrl(kvStore, axios);
      const result = await checkFapHouseSession(
        axios,
        commonHeaders,
        baseUrl,
        sessionCookie
      );
      if (result.state === "working") {
        statusLine = result.username ? `Status: Working \u2014 logged in as ${result.username}.` : "Status: Working \u2014 logged in.";
      } else if (result.state === "failed") {
        statusLine = `Status: Failed \u2014 ${result.reason}. Paste a fresh working cookie below.`;
      } else {
        statusLine = `Status: Could not verify right now (${result.reason}).`;
      }
    }
  } catch {
    statusLine = "Status: Could not verify right now.";
  }
  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Custom Domain / Mirror",
      description: "Default: https://faphouse2.com. Override if blocked by your ISP (e.g. https://faphouse.com). Only HTTPS faphouse*.com domains are accepted.",
      placeholder: "https://faphouse2.com",
      defaultValue: "https://faphouse2.com"
    },
    {
      key: "only3D",
      type: "toggle",
      label: "3D content only",
      description: "When on, searches and catalogs focus strictly on 3D, CGI, and animation content.",
      defaultValue: false
    },
    {
      key: "sessionCookie",
      type: "text",
      label: "Account Session Cookie (Optional)",
      description: `${statusLine}

FapHouse is a paid platform that only provides 30-60s trailers to guests. Paste your member cookie (e.g. PHPSESSID=...) to stream full videos.`,
      placeholder: "PHPSESSID=your_session_cookie",
      defaultValue: ""
    },
    {
      key: "resetDomain",
      type: "button",
      label: "Reset Learned Domain / Cache",
      actionLabel: "Reset",
      description: "Clears the auto-learned domain and cached mirror URL so FapHouse reverts to its default domain.",
      destructive: true
    }
  ];
};
var onSettingsAction = async function({
  key,
  providerContext
}) {
  const { kvStore } = providerContext || {};
  if (key === "resetDomain") {
    await resetLearnedDomain(kvStore);
    return { ok: true, message: "Learned domain and cache cleared." };
  }
  return { ok: false, message: "Unknown action." };
};
