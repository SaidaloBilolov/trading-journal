import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type Language = 'uz' | 'ru' | 'en';

const LANG_STORAGE_KEY = 'traderank_lang_v1';

const getInitialLanguage = (): Language => {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'uz' || saved === 'ru' || saved === 'en') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'uz';
};

export const MONTH_NAMES: Record<Language, string[]> = {
  uz: [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
    'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr',
  ],
  ru: [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
  ],
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],
};

export const WEEKDAY_NAMES_SHORT: Record<Language, string[]> = {
  uz: ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'],
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  tr: (uz: string, ru: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'uz',
  setLang: () => undefined,
  tr: (uz) => uz,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const tr = useCallback(
    (uz: string, ru: string, en: string): string => {
      if (lang === 'ru') return ru;
      if (lang === 'en') return en;
      return uz;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, tr }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextValue => useContext(LanguageContext);

export const LanguageSwitcher: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { lang, setLang } = useLanguage();
  const options: { id: Language; label: string; title: string }[] = [
    { id: 'uz', label: 'UZ', title: "O'zbekcha" },
    { id: 'ru', label: 'RU', title: 'Русский' },
    { id: 'en', label: 'EN', title: 'English' },
  ];

  return (
    <div
      className={`inline-flex items-center rounded-xl bg-slate-900/90 border border-slate-800 p-0.5 shrink-0 ${
        compact ? 'text-[10px]' : 'text-[11px]'
      }`}
      role="group"
      aria-label="Language switcher"
    >
      {options.map((opt) => {
        const active = lang === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setLang(opt.id)}
            title={opt.title}
            className={`px-2 py-1 rounded-lg font-mono font-bold transition cursor-pointer ${
              active
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
