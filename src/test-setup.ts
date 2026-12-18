import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';

// The texts are written in Spanish (the "source" locale of angular.json) and the tests run untranslated,
// so plurals and formats need the Spanish locale data under that name.
registerLocaleData(localeEs, 'source');
