import { ProviderContext, SettingsField } from "../types";
import { buildDesktopHeaders, raceWithTimeout } from "../http";
import { getBaseUrl, resetLearnedDomain } from "./domain";

"use strict";

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
}

function buildCookieHeader(sessionCookie: string): string {
  const parts: string[] = [];
  if (sessionCookie) parts.push(sessionCookie);
  if (!/(?:^|;\s*)siteMode=/i.test(sessionCookie)) parts.push("siteMode=desktop");
  if (!/(?:^|;\s*)locale=/i.test(sessionCookie)) parts.push("locale=en");
  return parts.join("; ");
}

function extractUserObject(html: string): any | null {
  const m = html.match(/"user"\s*:\s*\{/);
  if (!m || m.index === undefined) return null;
  const start = m.index + m[0].length - 1;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < Math.min(html.length, start + 2000); i++) {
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

async function checkFapHouseSession(
  axios: any,
  commonHeaders: Record<string, string> | undefined,
  baseUrl: string,
  sessionCookie: string
): Promise<{
  state: "working" | "failed" | "unknown";
  username: string;
  reason: string;
}> {
  const cookieHeader = buildCookieHeader(sessionCookie);
  try {
    const headers = buildDesktopHeaders(commonHeaders, {
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      Referer: `${baseUrl}/`,
      Cookie: cookieHeader,
    });

    const res = await raceWithTimeout<any>(
      axios.get(`${baseUrl}/`, {
        headers,
        timeout: 8000,
        maxRedirects: 5,
      }),
      8000
    );
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html || html.length < 500) {
      return {
        state: "unknown",
        username: "",
        reason: "empty response from FapHouse",
      };
    }

    const userObj = extractUserObject(html);
    if (userObj && typeof userObj === "object" && "isGuest" in userObj) {
      const id = Number(userObj.id) || 0;
      if (userObj.isGuest === false && id > 0) {
        const username =
          typeof userObj.username === "string" ? userObj.username.trim() : "";
        return { state: "working", username, reason: "" };
      }
      if (userObj.isGuest === true) {
        return {
          state: "failed",
          username: "",
          reason: "session is logged out (guest mode active)",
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
        reason: "session cookie is invalid or expired",
      };
    }
    return {
      state: "unknown",
      username: "",
      reason: "could not determine login state",
    };
  } catch {
    return {
      state: "unknown",
      username: "",
      reason: "the site did not answer the login check",
    };
  }
}

export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  const { axios, kvStore, commonHeaders } = providerContext || ({} as any);

  let statusLine: string;
  try {
    const rawCookie =
      kvStore && typeof kvStore.get === "function"
        ? await kvStore.get("sessionCookie")
        : "";
    const sessionCookie = normalizeCookie(rawCookie);

    if (!sessionCookie) {
      statusLine =
        "Status: Not logged in — guest mode (30-60s trailers only). Paste a working member cookie below to stream full videos.";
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
        statusLine = result.username
          ? `Status: Working — logged in as ${result.username}.`
          : "Status: Working — logged in.";
      } else if (result.state === "failed") {
        statusLine = `Status: Failed — ${result.reason}. Paste a fresh working cookie below.`;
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
      description:
        "Default: https://faphouse2.com. Override if blocked by your ISP (e.g. https://faphouse.com). Only HTTPS faphouse*.com domains are accepted.",
      placeholder: "https://faphouse2.com",
      defaultValue: "https://faphouse2.com",
    },
    {
      key: "only3D",
      type: "toggle",
      label: "3D content only",
      description:
        "When on, searches and catalogs focus strictly on 3D, CGI, and animation content.",
      defaultValue: false,
    },
    {
      key: "sessionCookie",
      type: "text",
      label: "Account Session Cookie (Optional)",
      description: `${statusLine}\n\nFapHouse is a paid platform that only provides 30-60s trailers to guests. Paste your member cookie (e.g. PHPSESSID=...) to stream full videos.`,
      placeholder: "PHPSESSID=your_session_cookie",
      defaultValue: "",
    },
    {
      key: "resetDomain",
      type: "button",
      label: "Reset Learned Domain / Cache",
      actionLabel: "Reset",
      description:
        "Clears the auto-learned domain and cached mirror URL so FapHouse reverts to its default domain.",
      destructive: true,
    },
  ];
};

export const onSettingsAction = async function ({
  key,
  providerContext,
}: {
  key: string;
  providerContext: ProviderContext;
}): Promise<{ ok: boolean; message?: string }> {
  const { kvStore } = providerContext || ({} as any);
  if (key === "resetDomain") {
    await resetLearnedDomain(kvStore);
    return { ok: true, message: "Learned domain and cache cleared." };
  }
  return { ok: false, message: "Unknown action." };
};
