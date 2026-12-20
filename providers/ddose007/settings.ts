import { SettingsField } from "../types";

export const settings: SettingsField[] = [
  {
    key: "baseUrlOverride",
    type: "text",
    label: "Domain Override",
    description:
      "Override base website domain if blocked by your ISP (e.g. https://ddose007.co)",
    placeholder: "https://ddose007.co",
    defaultValue: "https://ddose007.co",
  },
];
