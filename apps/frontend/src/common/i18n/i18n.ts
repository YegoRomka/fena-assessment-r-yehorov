import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_NAMESPACE, RESOURCES } from './resources.ts';

export const DEFAULT_LANGUAGE = 'en';

void i18n.use(initReactI18next).init({
  resources: RESOURCES,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  defaultNS: DEFAULT_NAMESPACE,
  interpolation: { escapeValue: false },
});

export { i18n };
