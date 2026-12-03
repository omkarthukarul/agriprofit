import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import catalog from './catalog.json';

const languages = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'mr', label: 'मराठी' },
];

const storageKey = 'agp_language';

function translate(language, message, values) {
  if (typeof message !== 'string') return message;
  const index = language === 'hi' ? 0 : language === 'mr' ? 1 : -1;
  const localized = index >= 0 && Object.hasOwn(catalog, message) ? catalog[message][index] : message;
  return values ? localized.replace(/\{(\w+)\}/g, (placeholder, key) => (
    Object.hasOwn(values, key) ? String(values[key] ?? '') : placeholder
  )) : localized;
}

function savedLanguage() {
  try {
    const value = localStorage.getItem(storageKey);
    return languages.some(({ id }) => id === value) ? value : 'en';
  } catch {
    return 'en';
  }
}

const AgpTranslationContext = createContext({
  language: 'en',
  setLanguage: () => {},
  t: (message, values) => translate('en', message, values),
});

export function AgpI18nProvider({ children }) {
  const [language, updateLanguage] = useState(savedLanguage);
  const setLanguage = useCallback((value) => {
    if (!languages.some(({ id }) => id === value)) return;
    document.documentElement.lang = value;
    try {
      localStorage.setItem(storageKey, value);
    } catch {
      // The current tab can still switch language when storage is unavailable.
    }
    updateLanguage(value);
  }, []);
  const t = useCallback((message, values) => translate(language, message, values), [language]);
  const context = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('AgriProfit — B2B & B2G Agricultural Commerce');
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // The current tab can still switch language when storage is unavailable.
    }
  }, [language, t]);

  return <AgpTranslationContext.Provider value={context}>{children}</AgpTranslationContext.Provider>;
}

export function useAgpTranslation() {
  return useContext(AgpTranslationContext);
}

export function AgpLanguageSelect({ className = '' }) {
  const { language, setLanguage, t } = useAgpTranslation();
  return (
    <select
      aria-label={t('Language')}
      className={`min-h-[44px] rounded-md border border-outline bg-surface-card px-2 text-sm text-on-surface ${className}`}
      value={language}
      onChange={(event) => setLanguage(event.target.value)}
    >
      {languages.map(({ id, label }) => <option key={id} value={id} lang={id}>{label}</option>)}
    </select>
  );
}
