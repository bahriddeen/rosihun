import 'i18next';

import type uz from './locales/uz.json';

// Typed translation keys: t('tabs.home') autocompletes, and a typo is a type error.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof uz };
  }
}
