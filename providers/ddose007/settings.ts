import { ProviderContext, SettingsField } from "../types";
import { resetDomainCache } from "./domain";

export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext?: ProviderContext;
}): Promise<SettingsField[]> {
  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Domain Override",
      description:
        "Default: https://ddose007.co. Override if blocked by your ISP (e.g. https://ddose007.co or https://ddose007.cc)",
      placeholder: "https://ddose007.co",
      defaultValue: "https://ddose007.co",
    },
    {
      key: "resetDomain",
      type: "button",
      label: "Reset Learned Domain / Cache",
      description:
        "Clear the cached/learned domain and reset any custom domain override.",
      actionLabel: "Reset",
      destructive: true,
    },
  ];
};

export const onSettingsAction = async function ({
  actionKey,
  key,
  providerContext,
}: {
  actionKey?: string;
  key?: string;
  providerContext?: ProviderContext;
}): Promise<{ ok: boolean; message: string }> {
  const target = actionKey || key;
  if (target === "resetDomain") {
    await resetDomainCache(providerContext?.kvStore);
    return {
      ok: true,
      message: "Cleared learned domain, cached mirror, and domain override.",
    };
  }
  return { ok: false, message: "Unknown action" };
};
