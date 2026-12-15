import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import bn from './bn.json';
import en from './en.json';

const savedLang = typeof window !== 'undefined' ? localStorage.getItem('sl_lang') : null;
const initialLang = savedLang === 'bn' ? 'bn' : 'en';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    bn: { translation: bn }
  },
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLang;
}

i18n.on('languageChanged', (lng) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lng;
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('sl_lang', lng);
  }
});

export default i18n;
