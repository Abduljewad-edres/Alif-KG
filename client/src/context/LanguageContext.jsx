import { useCallback, useEffect, useState } from 'react';
import { LanguageContext } from './languageContextValue';
import { translations } from '../i18n/translations';

function resolveKey(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem('alif_kg_lang');
    return saved === 'am' ? 'am' : 'en';
  });

  useEffect(() => {
    localStorage.setItem('alif_kg_lang', lang);
    document.documentElement.lang = lang === 'am' ? 'am' : 'en';
  }, [lang]);

  const setLang = useCallback((nextLang) => {
    setLangState(nextLang === 'am' ? 'am' : 'en');
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'am' ? 'en' : 'am'));
  }, []);

  const t = useCallback(
    (key, vars = {}) => {
      const dict = translations[lang] || translations.en;
      let str = resolveKey(dict, key);
      if (str === undefined) {
        str = resolveKey(translations.en, key);
      }
      if (typeof str !== 'string') return key;
      return str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
    },
    [lang]
  );

  const tStatus = useCallback(
    (status) => {
      const dict = translations[lang]?.statuses || translations.en.statuses;
      return dict[status] || status;
    },
    [lang]
  );

  const tRole = useCallback(
    (role) => {
      const dict = translations[lang]?.roles || translations.en.roles;
      return dict[role] || role;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t, tStatus, tRole }}>
      {children}
    </LanguageContext.Provider>
  );
}
