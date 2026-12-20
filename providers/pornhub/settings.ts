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
      description: "Default: https://www.pornhub.org. Override if blocked by your ISP (e.g. https://www.pornhub.com or https://www.pornhub.net)",
      placeholder: "https://www.pornhub.org",
      defaultValue: "https://www.pornhub.org",
    },
    {
      key: "only3D",
      type: "toggle",
      label: "3D content only",
      description:
        "When on, every category shows only 3D / animation videos (3D, CGI, SFM, MMD, Blender, animation and more). Videos under 2 minutes are hidden. Categories stay the same — only the content changes.",
      defaultValue: false,
    },
  ];
};
