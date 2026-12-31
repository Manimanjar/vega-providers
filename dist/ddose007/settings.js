// @vega-provider ddose007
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

// providers/ddose007/settings.ts
var settings_exports = {};
__export(settings_exports, {
  getSettingsSchema: () => getSettingsSchema,
  onSettingsAction: () => onSettingsAction
});
module.exports = __toCommonJS(settings_exports);

// providers/ddose007/domain.ts
var BASE_CACHE_KEY = "ddose007_baseUrlCacheV4";
var LEARNED_KEY = "ddose007_learnedDomainV2";
var memoryCache = { url: "", expiresAt: 0 };
async function resetDomainCache(kvStore) {
  memoryCache = { url: "", expiresAt: 0 };
  if (!kvStore) return;
  const keys = [BASE_CACHE_KEY, LEARNED_KEY, "baseUrlOverride"];
  for (const k of keys) {
    try {
      if (typeof kvStore.delete === "function") {
        await kvStore.delete(k);
      } else if (typeof kvStore.set === "function") {
        await kvStore.set(k, "");
      }
    } catch {
    }
  }
}

// providers/ddose007/settings.ts
var getSettingsSchema = async function({
  providerContext
}) {
  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Domain Override",
      description: "Default: https://ddose007.co. Override if blocked by your ISP (e.g. https://ddose007.co or https://ddose007.cc)",
      placeholder: "https://ddose007.co",
      defaultValue: "https://ddose007.co"
    },
    {
      key: "resetDomain",
      type: "button",
      label: "Reset Learned Domain / Cache",
      description: "Clear the cached/learned domain and reset any custom domain override.",
      actionLabel: "Reset",
      destructive: true
    }
  ];
};
var onSettingsAction = async function({
  actionKey,
  key,
  providerContext
}) {
  const target = actionKey || key;
  if (target === "resetDomain") {
    await resetDomainCache(providerContext?.kvStore);
    return {
      ok: true,
      message: "Cleared learned domain, cached mirror, and domain override."
    };
  }
  return { ok: false, message: "Unknown action" };
};
