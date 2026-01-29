import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { dict, DEFAULT_LANGUAGE, Language } from "./index";

type LanguageCtx = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: typeof dict["pt-BR"];
};

const LanguageContext = createContext<LanguageCtx | null>(null);

const STORAGE_KEY = "workout_timer_language";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as Language | null;
    return saved ?? DEFAULT_LANGUAGE();
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, language);
  }, [language]);

  const value = useMemo<LanguageCtx>(() => {
    return {
      language,
      setLanguage: (lang) => setLanguageState(lang),
      t: dict[language],
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useI18n must be used within LanguageProvider");
  return ctx;
}
