import { createContext, useContext, useState, useMemo, useCallback } from 'react';

// Each language is its own small file, loaded only when it is used.
// main.jsx loads the saved language before the first render, so `t` is
// always ready and synchronous for components.
const LOADERS = import.meta.glob('../locales/*.json', { import: 'default' });
const ALL_TRANSLATIONS = {};
const SUPPORTED = ['bn', 'en', 'hi', 'or'];

export const getInitialLanguage = () => {
    const saved = localStorage.getItem('language');
    return SUPPORTED.includes(saved) ? saved : 'en';
};

export const loadLanguage = async (code) => {
    const lang = SUPPORTED.includes(code) ? code : 'en';
    if (!ALL_TRANSLATIONS[lang]) {
        ALL_TRANSLATIONS[lang] = await LOADERS[`../locales/${lang}.json`]();
    }
    return ALL_TRANSLATIONS[lang];
};

export const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
    const [language, setLanguage] = useState(getInitialLanguage);

    const changeLanguage = useCallback(async (newLang) => {
        await loadLanguage(newLang);
        setLanguage(newLang);
        localStorage.setItem('language', newLang);
        document.documentElement.lang = newLang;
    }, []);

    const toggleLanguage = useCallback(() => {
        const nextMap = { bn: 'en', en: 'hi', hi: 'or', or: 'bn' };
        changeLanguage(nextMap[language] || 'bn');
    }, [language, changeLanguage]);

    // Always returns the correct language's translations — instant, no async needed
    const t = useMemo(() => {
        return ALL_TRANSLATIONS[language] || {};
    }, [language]);

    const formatDigit = useCallback((num) => {
        if (language === 'bn') {
            const map = { '0':'০','1':'১','2':'২','3':'৩','4':'৪','5':'৫','6':'৬','7':'৭','8':'৮','9':'৯' };
            return String(num).split('').map(c => map[c] ?? c).join('');
        }
        if (language === 'or') {
            const map = { '0':'୦','1':'୧','2':'୨','3':'୩','4':'୪','5':'୫','6':'୬','7':'୭','8':'୮','9':'୯' };
            return String(num).split('').map(c => map[c] ?? c).join('');
        }
        return num;
    }, [language]);

    return (
        <LanguageContext.Provider value={{ language, toggleLanguage, changeLanguage, t, formatDigit }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => useContext(LanguageContext);
