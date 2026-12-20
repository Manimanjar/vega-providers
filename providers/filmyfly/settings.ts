import { ProviderContext, SettingsField } from "../types";

export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  return [
    {
      key: "baseUrlOverride",
      type: "text",
      label: "Custom Domain / Mirror",
      description:
        "Default: https://filmyfly.ml. Override if blocked or changed (e.g. https://filmyfly.ee)",
      placeholder: "https://filmyfly.ml",
      defaultValue: "https://filmyfly.ml",
    },
  ];
};
