"use client";

import { useState, useEffect, useCallback } from "react";
import { translations, Language } from "./translations";

const LANG_STORAGE_KEY = "app_language";
const LANG_EVENT_NAME = "tariffiq-language-change";

export function useLanguage() {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const stored = localStorage.getItem(LANG_STORAGE_KEY) as Language | null;
        if (stored && (stored === "en" || stored === "si" || stored === "ta")) {
          setLanguageState(stored);
          document.documentElement.lang = stored;
        }
      } catch (e) {}
    };

    syncFromStorage();

    const handleCustomEvent = (e: Event) => {
      const next = (e as CustomEvent<Language>).detail;
      if (next && (next === "en" || next === "si" || next === "ta")) {
        setLanguageState(next);
        document.documentElement.lang = next;
      }
    };

    window.addEventListener("storage", syncFromStorage);
    window.addEventListener(LANG_EVENT_NAME, handleCustomEvent);
    return () => {
      window.removeEventListener("storage", syncFromStorage);
      window.removeEventListener(LANG_EVENT_NAME, handleCustomEvent);
    };
  }, []);

  const setLanguage = useCallback((nextLang: Language) => {
    setLanguageState(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
      document.documentElement.lang = nextLang;
      window.dispatchEvent(new CustomEvent<Language>(LANG_EVENT_NAME, { detail: nextLang }));
    } catch (e) {}
  }, []);

  const t = translations[language] || translations.en;

  return { language, setLanguage, t };
}
