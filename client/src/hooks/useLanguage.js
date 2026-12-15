import { useTranslation } from 'react-i18next';
import { pickLocalized } from '../config/constants.js';

export function useLanguage() {
  const { i18n, t } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const setLanguage = (nextLang) => {
    const normalized = nextLang === 'bn' ? 'bn' : 'en';
    i18n.changeLanguage(normalized);
  };

  const toggleLanguage = () => {
    setLanguage(lang === 'en' ? 'bn' : 'en');
  };

  const localize = (value) => pickLocalized(value, lang);

  return { lang, setLanguage, toggleLanguage, localize, t };
}
