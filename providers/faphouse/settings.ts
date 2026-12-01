import { ProviderContext, SettingsField } from "../types";
import { getBaseUrl } from "./domain";

"use strict";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function normalizeCookie(raw: any): string {
  return String(raw || "")
    .replace(/^cookie\s*:\s*/i, "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
}

async function checkFapHouseSession(
  axios: any,
  baseUrl: string,
  sessionCookie: string
): Promise<{
  state: "working" | "failed" | "unknown";
  username: string;
  reason: string;
}> {
  const cookieHeader = `siteMode=desktop; locale=en; ${sessionCookie}`;
  try {
    const res = await axios.get(`${baseUrl}/`, {
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        Referer: `${baseUrl}/`,
        Cookie: cookieHeader,
      },
      timeout: 8000,
      maxRedirects: 5,
    });
    const html = res && typeof res.data === "string" ? res.data : "";
    if (!html || html.length < 500) {
      return {
        state: "unknown",
        username: "",
        reason: "empty response from FapHouse",
      };
    }

    // FapHouse embeds `"user":{"isGuest":false,"id":12345,...,"username":"..."}` when logged in,
    // and `"user":{"isGuest":true,"id":null,...}` when guest / invalid / expired cookie.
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
        reason: "session is logged out (guest mode active)",
      };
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
  } catch (e) {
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
  const { axios, kvStore } = providerContext;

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
    } else {
      const baseUrl = await getBaseUrl(kvStore, axios);
      const result = await checkFapHouseSession(axios, baseUrl, sessionCookie);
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
  } catch (e) {
    statusLine = "Status: Could not verify right now.";
  }

  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Custom Domain / Mirror",
      description:
        "Default: https://faphouse2.com. Override if blocked by your ISP (e.g. https://faphouse.com).",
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
  ];
};
