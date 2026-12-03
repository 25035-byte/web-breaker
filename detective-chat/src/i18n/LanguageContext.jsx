import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { translations } from './translations.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ defaultLang = 'fr', children }) {
  const [lang, setLang] = useState(translations[defaultLang] ? defaultLang : 'fr');

  const toggle = useCallback(() => {
    setLang((current) => (current === 'fr' ? 'en' : 'fr'));
  }, []);

  const value = useMemo(
    () => ({
      lang,
      t: translations[lang],
      otherLang: lang === 'fr' ? 'en' : 'fr',
      setLang,
      toggle,
    }),
    [lang, setLang, toggle]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLang must be used inside <LanguageProvider>');
  }
  return context;
}
