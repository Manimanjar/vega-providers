// @vega-provider xhamster
// @vega-version 1.0.4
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
  getSettingsSchema: () => getSettingsSchema
});
module.exports = __toCommonJS(settings_exports);

// providers/xhamster/domain.ts
var URLS_ENDPOINT = "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://xhamster.com";
var BASE_CACHE_KEY = "xhamster_baseUrlCacheV1";
var LEARNED_KEY = "xhamster_learnedDomain";
var CANDIDATE_MIRRORS = [
  "https://xhamster.com",
  "https://xhamster.desi"
];
var memoryCache = { url: "", expiresAt: 0 };
async function probeMirrors(axios, mirrors) {
  if (!axios || !mirrors || mirrors.length === 0) return null;
  return new Promise((resolve) => {
    let resolved = false;
    let pending = mirrors.length;
    for (const mirror of mirrors) {
      axios.get(mirror, {
        timeout: 4e3,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        },
        maxRedirects: 3
      }).then((res) => {
        const body = typeof res.data === "string" ? res.data : "";
        const isRealListing = res.status >= 200 && res.status < 400 && body.includes("videoThumbProps");
        if (!resolved && isRealListing) {
          resolved = true;
          let origin = mirror;
          if (res.request && res.request.responseURL) {
            try {
              origin = new URL(res.request.responseURL).origin;
            } catch (e) {
            }
          }
          resolve(origin.replace(/\/+$/, ""));
        }
      }).catch(() => {
      }).finally(() => {
        pending--;
        if (pending === 0 && !resolved) resolve(null);
      });
    }
    setTimeout(() => {
      if (!resolved) resolve(null);
    }, 4500);
  });
}
async function getBaseUrl(kvStore, axios) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const clean = custom.trim().replace(/\/+$/, "");
        if (clean !== DEFAULT_BASE_URL) return clean;
      }
    } catch (e) {
    }
  }
  const now = Date.now();
  if (memoryCache.url && now < memoryCache.expiresAt) {
    return memoryCache.url;
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          memoryCache = cached;
          return cached.url;
        }
      }
    } catch (e) {
    }
  }
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const learned = await kvStore.get(LEARNED_KEY);
      if (learned && typeof learned === "string" && learned.startsWith("http")) {
        const clean = learned.trim().replace(/\/+$/, "");
        memoryCache = { url: clean, expiresAt: now + 18e5 };
        return clean;
      }
    } catch (e) {
    }
  }
  if (axios) {
    try {
      const res = await axios.get(URLS_ENDPOINT, { timeout: 3500 });
      if (res.data && res.data.xhamster && res.data.xhamster.url) {
        const remoteUrl = res.data.xhamster.url.replace(/\/+$/, "");
        memoryCache = { url: remoteUrl, expiresAt: now + 18e5 };
        if (kvStore && typeof kvStore.set === "function") {
          try {
            await kvStore.set(BASE_CACHE_KEY, JSON.stringify(memoryCache));
          } catch (e) {
          }
        }
        return remoteUrl;
      }
    } catch (e) {
    }
  }
  const probed = await probeMirrors(axios, CANDIDATE_MIRRORS);
  if (probed) {
    memoryCache = { url: probed, expiresAt: now + 18e5 };
    if (kvStore && typeof kvStore.set === "function") {
      try {
        await kvStore.set(BASE_CACHE_KEY, JSON.stringify(memoryCache));
      } catch (e) {
      }
    }
    return probed;
  }
  return DEFAULT_BASE_URL;
}

// providers/xhamster/settings.ts
var CHECK_TIMEOUT_MS = 8e3;
function normalizeCookie(raw) {
  return String(raw || "").replace(/^cookie\s*:\s*/i, "").replace(/[\r\n\t]+/g, " ").trim();
}
async function getSessionCookie(kvStore) {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const v = await kvStore.get("sessionCookie");
      return normalizeCookie(v);
    } catch (e) {
    }
  }
  return "";
}
function extractLoggedInUser(html) {
  const userStart = html.indexOf('"user":{"modelName":"userModel"');
  if (userStart < 0) return { loggedIn: false, username: "" };
  const window = html.slice(userStart, userStart + 900);
  const idMatch = window.match(/"id"\s*:\s*(\d+)/);
  const id = idMatch ? Number(idMatch[1]) : 0;
  const isRetired = /"retired"\s*:\s*true/i.test(window);
  const isGuest = /"isGuest"\s*:\s*true/i.test(window);
  const nameMatch = window.match(/"name"\s*:\s*"([^"]+)"/);
  const username = nameMatch ? nameMatch[1].trim() : "";
  if (!id || id <= 0 || isRetired || isGuest || !username || /^guest$/i.test(username)) {
    return { loggedIn: false, username: "" };
  }
  return { loggedIn: true, username };
}
async function checkSession(axios, baseUrl, cookieHeader) {
  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    Referer: `${baseUrl}/`,
    Cookie: cookieHeader
  };
  let sawShell = false;
  for (let attempt = 1; attempt <= 3; attempt++) {
    let html = "";
    try {
      const res = await axios.get(`${baseUrl}/my/subscriptions`, {
        headers,
        timeout: CHECK_TIMEOUT_MS,
        maxRedirects: 5
      });
      html = res && typeof res.data === "string" ? res.data : "";
    } catch (e) {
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
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 700 * attempt));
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
  const { axios, kvStore } = providerContext;
  let statusLine;
  try {
    const cookieHeader = await getSessionCookie(kvStore);
    if (!cookieHeader) {
      statusLine = "Status: Not logged in \u2014 guest mode. The provider works without a cookie, but My Subscriptions will be empty. Paste a working session cookie below to log in as an account.";
    } else {
      const baseUrl = await getBaseUrl(kvStore, axios);
      const result = await checkSession(axios, baseUrl, cookieHeader);
      if (result.state === "working") {
        statusLine = result.username ? `Status: Working \u2014 logged in as ${result.username}. My Subscriptions will show videos.` : "Status: Working \u2014 logged in. My Subscriptions will show videos.";
      } else if (result.state === "logged-out") {
        statusLine = `Status: Failed \u2014 ${result.reason}. Paste a fresh working cookie below.`;
      } else {
        statusLine = `Status: Could not check right now (${result.reason}).`;
      }
    }
  } catch (e) {
    statusLine = "Status: Could not check right now.";
  }
  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Custom Domain / Mirror",
      description: "Default: https://xhamster.com. Override if blocked by your ISP (e.g. https://xhamster.one).",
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
    }
  ];
};
