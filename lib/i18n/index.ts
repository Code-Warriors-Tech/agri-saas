import { enMessages, type MessageKey } from "./en";
import { frOverrides, haOverrides, igOverrides, swOverrides, yoOverrides } from "./locales";

export type Locale = "en" | "ha" | "yo" | "ig" | "fr" | "sw";

export const LOCALES: { code: Locale; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ha", label: "Hausa" },
  { code: "yo", label: "Yoruba" },
  { code: "ig", label: "Igbo" },
  { code: "fr", label: "Français" },
  { code: "sw", label: "Kiswahili" },
];

type Messages = Record<MessageKey, string>;

function buildMessages(overrides: Partial<Messages>): Messages {
  return { ...enMessages, ...overrides } as Messages;
}

const messagesByLocale: Record<Locale, Messages> = {
  en: enMessages as Messages,
  ha: buildMessages(haOverrides),
  yo: buildMessages(yoOverrides),
  ig: buildMessages(igOverrides),
  fr: buildMessages(frOverrides),
  sw: buildMessages(swOverrides),
};

export type TranslateParams = Record<string, string | number>;

export function translate(locale: Locale, key: string, params?: TranslateParams): string {
  const catalog = messagesByLocale[locale] ?? messagesByLocale.en;
  let text = catalog[key as MessageKey] ?? messagesByLocale.en[key as MessageKey] ?? key;

  if (params) {
    for (const [paramKey, value] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${paramKey}\\}`, "g"), String(value));
    }
  }

  return text;
}

export function getRoleLabel(locale: Locale, role?: string | null) {
  const labels: Record<string, MessageKey> = {
    SUPER_ADMIN: "roles.superAdmin",
    ADMIN: "roles.admin",
    FARM_MANAGER: "roles.farmManager",
    STAFF: "roles.staff",
    VIEWER: "roles.viewer",
  };
  const key = labels[role ?? ""];
  return key ? translate(locale, key) : translate(locale, "roles.farmManager");
}

export function getRoleSummary(locale: Locale, role?: string | null) {
  const key = `roles.${role ?? "VIEWER"}` as MessageKey;
  return translate(locale, key);
}

export function getDateLocale(locale: Locale) {
  const map: Record<Locale, string> = {
    en: "en-US",
    ha: "ha-NG",
    yo: "yo-NG",
    ig: "ig-NG",
    fr: "fr-FR",
    sw: "sw-KE",
  };
  return map[locale] ?? "en-US";
}

export { enMessages };
