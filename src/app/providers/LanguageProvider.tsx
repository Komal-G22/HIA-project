
'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

export type Language = 'en' | 'kn';

export const SUPPORTED_LANGUAGES: Language[] = ['en', 'kn'];

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

function isSupportedLanguage(value: string | null): value is Language {
  return (
    value !== null &&
    SUPPORTED_LANGUAGES.includes(value as Language)
  );
}

function setLocaleCookie(locale: Language) {
  if (typeof document === 'undefined') return;

  document.cookie =
    `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
}

export function LanguageProvider({
  children,
  initialLanguage = 'en',
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
}) {
  const [language, setLanguageState] = useState<Language>(
    isSupportedLanguage(initialLanguage) ? initialLanguage : 'en'
  );

  useEffect(() => {
    try {
      localStorage.setItem('hia-language', initialLanguage);
    } catch (error) {
      console.warn('[LanguageProvider] Local storage unavailable:', error);
    }
    setLocaleCookie(initialLanguage);
  }, [initialLanguage]);

  // Synchronize the document with the server-provided language.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (newLanguage: Language) => {
    if (!SUPPORTED_LANGUAGES.includes(newLanguage)) return;

    // Update React state immediately.
    setLanguageState(newLanguage);

    // Persist the selection for future visits.
    try {
      localStorage.setItem('hia-language', newLanguage);
    } catch (error) {
      console.warn('[LanguageProvider] Local storage unavailable:', error);
    }

    // Keep the server-side locale synchronized.
    setLocaleCookie(newLanguage);

    document.documentElement.lang = newLanguage;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }

  return context;
}
