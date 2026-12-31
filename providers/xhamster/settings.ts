import { ProviderContext, SettingsField } from "../types";
import { buildDesktopHeaders, raceWithTimeout } from "../http";
import { getBaseUrl, resetLearnedDomain } from "./domain";

"use strict";

const CHECK_TIMEOUT_MS = 8000;
const MAX_CHECK_ATTEMPTS = 2;

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
}

function isNonRetryableStatus(err: any): boolean {
  const status = err && err.response && err.response.status;
  return status === 403 || status === 404 || status === 429;
}

// The session cookie the user pasted in the settings (kvStore key
// "sessionCookie"). Empty when the user never pasted one (guest mode).
async function getSessionCookie(kvStore: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const v = await kvStore.get("sessionCookie");
      return normalizeCookie(v);
    } catch {}
  }
  return "";
}

function extractLoggedInUser(html: string): { loggedIn: boolean; username: string } {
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

/**
 * Live-checks the pasted session cookie against /my/subscriptions.
 * Only a genuinely logged-in session with numeric userModel id > 0 passes.
 * Altered, expired, or partial cookies report "failed".
 */
async function checkSession(
  axios: any,
  commonHeaders: Record<string, string> | undefined,
  baseUrl: string,
  cookieHeader: string
): Promise<{
  state: "working" | "logged-out" | "unknown";
  username: string;
  reason: string;
}> {
  const headers = buildDesktopHeaders(commonHeaders, {
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    Referer: `${baseUrl}/`,
    Cookie: cookieHeader,
  });

  let sawShell = false;
  for (let attempt = 1; attempt <= MAX_CHECK_ATTEMPTS; attempt++) {
    let html = "";
    try {
      const res = await raceWithTimeout<any>(
        axios.get(`${baseUrl}/my/subscriptions`, {
          headers,
          timeout: CHECK_TIMEOUT_MS,
          maxRedirects: 5,
        }),
        CHECK_TIMEOUT_MS
      );
      html = res && typeof res.data === "string" ? res.data : "";
    } catch (err) {
      if (isNonRetryableStatus(err)) {
        return {
          state: "unknown",
          username: "",
          reason: "the site rejected the login check",
        };
      }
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

    if (
      html.includes("window.initials") ||
      html.includes("videoThumbProps") ||
      html.length > 80000
    ) {
      return {
        state: "logged-out",
        username: "",
        reason: "the session cookie is invalid, altered, or expired",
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
  const { axios, kvStore, commonHeaders } = providerContext || ({} as any);

  // --- Live cookie status line (shown at the top of the cookie field) ---
  // Never throws: any failure degrades to a "could not check" status.
  let statusLine: string;
  try {
    const cookieHeader = await getSessionCookie(kvStore);
    if (!cookieHeader) {
      statusLine =
        "Status: Not logged in — guest mode. The provider works without a cookie, but My Subscriptions will be empty. Paste a working session cookie below to log in as an account.";
    } else if (!axios) {
      statusLine = "Status: Could not check right now (HTTP client unavailable).";
    } else {
      const baseUrl = await getBaseUrl(kvStore, axios);
      const result = await checkSession(axios, commonHeaders, baseUrl, cookieHeader);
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
  } catch {
    statusLine = "Status: Could not check right now.";
  }

  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Custom Domain / Mirror",
      description:
        "Default: https://xhamster.com. Only use a valid HTTPS XHamster mirror (*.xhamster.com or *.xhamster.desi) that serves window.initials data. Avoid lookalike domains.",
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
    {
      key: "resetDomain",
      type: "button",
      label: "Reset Learned Domain / Cache",
      actionLabel: "Reset",
      description:
        "Clears the auto-learned domain and cached mirror URL so XHamster reverts to its default domain.",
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
