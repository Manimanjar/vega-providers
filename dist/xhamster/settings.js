// @vega-provider xhamster
// @vega-version 1.0.9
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

// providers/xhamster/settings.ts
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

// providers/xhamster/domain.ts
var DEFAULT_BASE_URL = "https://xhamster.com";
var BASE_CACHE_KEY = "xhamster_baseUrlCacheV1";
var LEARNED_KEY = "xhamster_learnedDomain";
var ALLOWED_XH_HOST_RE = /(?:^|\.)xhamster\d*\.(?:com|desi)$/i;
var BASE_CACHE_TTL_MS = 18e5;
var LEARNED_TTL_MS = 864e5;
var DEFAULT_FALLBACK_TTL_MS = 3e5;
var memoryCache = { url: "", expiresAt: 0 };
function validateXHamsterDesktopOrigin(rawUrl) {
  const origin = normalizeValidOrigin(rawUrl, {
    allowedHostRe: ALLOWED_XH_HOST_RE,
    requireHttps: true
  });
  if (!origin) return "";
  try {
    const host = new URL(origin).hostname.toLowerCase();
    if (host.startsWith("m.")) return "";
    if (host === "xhamster.one" || host.endsWith(".xhamster.one")) return "";
    return origin;
  } catch {
    return "";
  }
}
async function getBaseUrl(kvStore, _axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const validated = validateXHamsterDesktopOrigin(custom);
        if (validated) return validated;
      }
    } catch {
    }
  }
  const now = Date.now();
  if (memoryCache.url && now < memoryCache.expiresAt) {
    const validated = validateXHamsterDesktopOrigin(memoryCache.url);
    if (validated) return validated;
    memoryCache = { url: "", expiresAt: 0 };
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          const validated = validateXHamsterDesktopOrigin(cached.url);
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
          learnedUrl = validateXHamsterDesktopOrigin(learnedRaw.url);
        }
      } else if (typeof learnedRaw === "string") {
        const trimmed = learnedRaw.trim();
        if (trimmed.startsWith("{")) {
          const parsed = JSON.parse(trimmed);
          const ts = Number(parsed && parsed.ts) || 0;
          if (ts > 0 && now - ts < LEARNED_TTL_MS) {
            learnedUrl = validateXHamsterDesktopOrigin(parsed && parsed.url);
          }
        } else {
          learnedUrl = validateXHamsterDesktopOrigin(trimmed);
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

// providers/xhamster/settings.ts
var CHECK_TIMEOUT_MS = 8e3;
var MAX_CHECK_ATTEMPTS = 2;
function normalizeCookie(raw) {
  return String(raw || "").replace(/^cookie\s*:\s*/i, "").replace(/[\r\n\t]+/g, " ").trim();
}
function isNonRetryableStatus(err) {
  const status = err && err.response && err.response.status;
  return status === 403 || status === 404 || status === 429;
}
async function getSessionCookie(kvStore) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const v = await kvStore.get("sessionCookie");
      return normalizeCookie(v);
    } catch {
    }
  }
  return "";
}
function extractLoggedInUser(html) {
  const userStart = html.indexOf('"user":{"modelName":"userModel"');
  if (userStart < 0) return { loggedIn: false, username: "" };
  const windowSlice = html.slice(userStart, userStart + 900);
  const idMatch = windowSlice.match(/"id"\s*:\s*(\d+)/);
  const id = idMatch ? Number(idMatch[1]) : 0;
  const isRetired = /"retired"\s*:\s*true/i.test(windowSlice);
  const isGuest = /"isGuest"\s*:\s*true/i.test(windowSlice);
  const nameMatch = windowSlice.match(/"name"\s*:\s*"([^"]+)"/);
  const username = nameMatch ? nameMatch[1].trim() : "";
  if (!id || id <= 0 || isRetired || isGuest || !username || /^guest$/i.test(username)) {
    return { loggedIn: false, username: "" };
  }
  return { loggedIn: true, username };
}
async function checkSession(axios, commonHeaders, baseUrl, cookieHeader) {
  const headers = buildDesktopHeaders(commonHeaders, {
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    Referer: `${baseUrl}/`,
    Cookie: cookieHeader
  });
  let sawShell = false;
  for (let attempt = 1; attempt <= MAX_CHECK_ATTEMPTS; attempt++) {
    let html = "";
    try {
      const res = await raceWithTimeout(
        axios.get(`${baseUrl}/my/subscriptions`, {
          headers,
          timeout: CHECK_TIMEOUT_MS,
          maxRedirects: 5
        }),
        CHECK_TIMEOUT_MS
      );
      html = res && typeof res.data === "string" ? res.data : "";
    } catch (err) {
      if (isNonRetryableStatus(err)) {
        return {
          state: "unknown",
          username: "",
          reason: "the site rejected the login check"
        };
      }
      return {
        state: "unknown",
        username: "",
        reason: "the site did not answer the login check"
      };
    }
    const userInfo = extractLoggedInUser(html);
    if (userInfo.loggedIn) {
      return { state: "working", username: userInfo.username, reason: "" };
    }
    if (html.includes("window.initials") || html.includes("videoThumbProps") || html.length > 8e4) {
      return {
        state: "logged-out",
        username: "",
        reason: "the session cookie is invalid, altered, or expired"
      };
    }
    sawShell = true;
    if (attempt < MAX_CHECK_ATTEMPTS) {
      await new Promise((r) => setTimeout(r, 700));
    }
  }
  return {
    state: "unknown",
    username: "",
    reason: sawShell ? "the site kept returning empty pages during the check" : "the site did not answer the login check"
  };
}
var getSettingsSchema = async function({
  providerContext
}) {
  const { axios, kvStore, commonHeaders } = providerContext || {};
  let statusLine;
  try {
    const cookieHeader = await getSessionCookie(kvStore);
    if (!cookieHeader) {
      statusLine = "Status: Not logged in \u2014 guest mode. The provider works without a cookie, but My Subscriptions will be empty. Paste a working session cookie below to log in as an account.";
    } else if (!axios) {
      statusLine = "Status: Could not check right now (HTTP client unavailable).";
    } else {
      const baseUrl = await getBaseUrl(kvStore, axios);
      const result = await checkSession(axios, commonHeaders, baseUrl, cookieHeader);
      if (result.state === "working") {
        statusLine = result.username ? `Status: Working \u2014 logged in as ${result.username}. My Subscriptions will show videos.` : "Status: Working \u2014 logged in. My Subscriptions will show videos.";
      } else if (result.state === "logged-out") {
        statusLine = `Status: Failed \u2014 ${result.reason}. Paste a fresh working cookie below.`;
      } else {
        statusLine = `Status: Could not check right now (${result.reason}).`;
      }
    }
  } catch {
    statusLine = "Status: Could not check right now.";
  }
  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Custom Domain / Mirror",
      description: "Default: https://xhamster.com. Only use a valid HTTPS XHamster mirror (*.xhamster.com or *.xhamster.desi) that serves window.initials data. Avoid lookalike domains.",
      placeholder: "https://xhamster.com",
      defaultValue: "https://xhamster.com"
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

Paste your logged-in XHamster session cookie to browse and stream as that account (e.g. _cfg=...; UID=...). Copy the FULL cookie string from a working cookie file \u2014 _cfg alone does not log in. Without it, the provider works as a guest.`,
      placeholder: "_cfg=your_session_cookie; UID=your_user_id",
      defaultValue: ""
    },
    {
      key: "resetDomain",
      type: "button",
      label: "Reset Learned Domain / Cache",
      actionLabel: "Reset",
      description: "Clears the auto-learned domain and cached mirror URL so XHamster reverts to its default domain.",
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
