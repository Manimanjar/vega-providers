// @vega-provider faphouse
// @vega-version 1.0.2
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
  getSettingsSchema: () => getSettingsSchema
});
module.exports = __toCommonJS(settings_exports);

// providers/faphouse/domain.ts
var URLS_ENDPOINT = "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
var DEFAULT_BASE_URL = "https://faphouse2.com";
var BASE_CACHE_KEY = "faphouse_baseUrlCacheV1";
var LEARNED_KEY = "faphouse_learnedDomain";
var CANDIDATE_MIRRORS = [
  "https://faphouse2.com",
  "https://faphouse.com",
  "https://pl.faphouse.com",
  "https://de.faphouse.com",
  "https://fr.faphouse.com",
  "https://it.faphouse.com",
  "https://es.faphouse.com"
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
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Cookie": "siteMode=desktop; locale=en;"
        },
        maxRedirects: 3
      }).then((res) => {
        if (!resolved && res.status >= 200 && res.status < 400) {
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
      if (res.data && res.data.faphouse && res.data.faphouse.url) {
        const remoteUrl = res.data.faphouse.url.replace(/\/+$/, "");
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

// providers/faphouse/settings.ts
var DEFAULT_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
function normalizeCookie(raw) {
  return String(raw || "").replace(/^cookie\s*:\s*/i, "").replace(/[\r\n\t]+/g, " ").trim();
}
async function checkFapHouseSession(axios, baseUrl, sessionCookie) {
  const cookieHeader = `siteMode=desktop; locale=en; ${sessionCookie}`;
  try {
    const res = await axios.get(`${baseUrl}/`, {
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        Referer: `${baseUrl}/`,
        Cookie: cookieHeader
      },
      timeout: 8e3,
      maxRedirects: 5
    });
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html || html.length < 500) {
      return {
        state: "unknown",
        username: "",
        reason: "empty response from FapHouse"
      };
    }
    const userIdx = html.indexOf('"user":{"isGuest":');
    if (userIdx >= 0) {
      const slice = html.slice(userIdx, userIdx + 400);
      const isGuest = /"isGuest"\s*:\s*true/i.test(slice);
      const idMatch = slice.match(/"id"\s*:\s*(\d+)/);
      const hasValidId = !!(idMatch && Number(idMatch[1]) > 0);
      if (!isGuest && hasValidId) {
        const nameMatch = slice.match(/"username"\s*:\s*"([^"]+)"/);
        const username = nameMatch ? nameMatch[1] : "";
        return { state: "working", username, reason: "" };
      }
      return {
        state: "failed",
        username: "",
        reason: "session is logged out (guest mode active)"
      };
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
  } catch (e) {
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
  const { axios, kvStore } = providerContext;
  let statusLine;
  try {
    const rawCookie = kvStore && typeof kvStore.get === "function" ? await kvStore.get("sessionCookie") : "";
    const sessionCookie = normalizeCookie(rawCookie);
    if (!sessionCookie) {
      statusLine = "Status: Not logged in \u2014 guest mode (30-60s trailers only). Paste a working member cookie below to stream full videos.";
    } else {
      const baseUrl = await getBaseUrl(kvStore, axios);
      const result = await checkFapHouseSession(axios, baseUrl, sessionCookie);
      if (result.state === "working") {
        statusLine = result.username ? `Status: Working \u2014 logged in as ${result.username}.` : "Status: Working \u2014 logged in.";
      } else if (result.state === "failed") {
        statusLine = `Status: Failed \u2014 ${result.reason}. Paste a fresh working cookie below.`;
      } else {
        statusLine = `Status: Could not verify right now (${result.reason}).`;
      }
    }
  } catch (e) {
    statusLine = "Status: Could not verify right now.";
  }
  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Custom Domain / Mirror",
      description: "Default: https://faphouse2.com. Override if blocked by your ISP (e.g. https://faphouse.com).",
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
    }
  ];
};
