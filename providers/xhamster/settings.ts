import { ProviderContext, SettingsField } from "../types";
import { getBaseUrl } from "./domain";

"use strict";

const CHECK_TIMEOUT_MS = 8000;

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
}

// The session cookie the user pasted in the settings (kvStore key
// "sessionCookie"). Empty when the user never pasted one (guest mode).
async function getSessionCookie(kvStore: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const v = await kvStore.get("sessionCookie");
      return normalizeCookie(v);
    } catch (e) {}
  }
  return "";
}

function extractLoggedInUser(html: string): { loggedIn: boolean; username: string } {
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

/**
 * Live-checks the pasted session cookie against /my/subscriptions.
 * Only a genuinely logged-in session with numeric userModel id > 0 passes.
 * Altered, expired, or partial cookies report "failed".
 */
async function checkSession(
  axios: any,
  baseUrl: string,
  cookieHeader: string
): Promise<{
  state: "working" | "logged-out" | "unknown";
  username: string;
  reason: string;
}> {
  const headers: Record<string, string> = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    Referer: `${baseUrl}/`,
    Cookie: cookieHeader,
  };

  let sawShell = false;
  for (let attempt = 1; attempt <= 3; attempt++) {
    let html = "";
    try {
      const res = await axios.get(`${baseUrl}/my/subscriptions`, {
        headers,
        timeout: CHECK_TIMEOUT_MS,
        maxRedirects: 5,
      });
      html = res && typeof res.data === "string" ? res.data : "";
    } catch (e) {
      return {
        state: "unknown",
        username: "",
        reason: "the site did not answer the login check",
      };
    }

    const userInfo = extractLoggedInUser(html);
    if (userInfo.loggedIn) {
      return { state: "working", username: userInfo.username, reason: "" };
    }

    if (html.includes("window.initials") || html.includes("videoThumbProps") || html.length > 80000) {
      return {
        state: "logged-out",
        username: "",
        reason: "the session cookie is invalid, altered, or expired",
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
    reason: sawShell
      ? "the site kept returning empty pages during the check"
      : "the site did not answer the login check",
  };
}

export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  const { axios, kvStore } = providerContext;

  // --- Live cookie status line (shown at the top of the cookie field) ---
  // Never throws: any failure degrades to a "could not check" status.
  let statusLine: string;
  try {
    const cookieHeader = await getSessionCookie(kvStore);
    if (!cookieHeader) {
      statusLine =
        "Status: Not logged in — guest mode. The provider works without a cookie, but My Subscriptions will be empty. Paste a working session cookie below to log in as an account.";
    } else {
      const baseUrl = await getBaseUrl(kvStore, axios);
      const result = await checkSession(axios, baseUrl, cookieHeader);
      if (result.state === "working") {
        statusLine = result.username
          ? `Status: Working — logged in as ${result.username}. My Subscriptions will show videos.`
          : "Status: Working — logged in. My Subscriptions will show videos.";
      } else if (result.state === "logged-out") {
        statusLine = `Status: Failed — ${result.reason}. Paste a fresh working cookie below.`;
      } else {
        statusLine = `Status: Could not check right now (${result.reason}).`;
      }
    }
  } catch (e) {
    statusLine =
      "Status: Could not check right now.";
  }

  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Custom Domain / Mirror",
      description:
        "Default: https://xhamster.com. Override if blocked by your ISP (e.g. https://xhamster.one).",
      placeholder: "https://xhamster.com",
      defaultValue: "https://xhamster.com",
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
      description: `${statusLine}\n\nPaste your logged-in XHamster session cookie to browse and stream as that account (e.g. _cfg=...; UID=...). Copy the FULL cookie string from a working cookie file — _cfg alone does not log in. Without it, the provider works as a guest.`,
      placeholder: "_cfg=your_session_cookie; UID=your_user_id",
      defaultValue: "",
    },
  ];
};
