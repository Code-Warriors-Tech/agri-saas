"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { FiGlobe } from "react-icons/fi";
import { LOCALES, translate, type Locale, type TranslateParams } from "../lib/i18n";

type LanguageContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: TranslateParams) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = localStorage.getItem("agri-locale") as Locale | null;
    if (saved && LOCALES.some((item) => item.code === saved)) {
      setLocaleState(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  function setLocale(next: Locale) {
    setLocaleState(next);
    localStorage.setItem("agri-locale", next);
    document.documentElement.lang = next;
  }

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t: (key: string, params?: TranslateParams) => translate(locale, key, params),
    }),
    [locale]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}

export function LanguageSelector() {
  const { locale, setLocale, t } = useLanguage();

  return (
    <label className="language-selector">
      <FiGlobe aria-hidden="true" />
      <span className="sr-only">{t("language")}</span>
      <select value={locale} onChange={(event) => setLocale(event.target.value as Locale)} aria-label={t("language")}>
        {LOCALES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
