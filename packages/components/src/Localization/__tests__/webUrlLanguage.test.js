// The web twin's language, from its address: a page that names its language (`/us/es/terms`, or `?lang=es` as an
// e-mail's action link does) is shown in it before the first render, the visit is not remembered, and only a person's
// own choice (chooseLanguage) is.
//
// As web.test.js does, the twin is required by its own path on the native resolution; the detector reads
// `window.location` and `window.localStorage` at init, which the react-native test environment does not define. The
// storage lives inside the factory: jest hoists the factory above the file's own declarations.
jest.mock('../Localization', () => {
    const values = new Map();
    global.window.location = { search: '', hash: '', pathname: '/us/es/terms' };
    global.window.localStorage = {
        getItem: (key) => (values.has(key) ? values.get(key) : null),
        setItem: (key, value) => values.set(key, String(value)),
        removeItem: (key) => values.delete(key),
    };
    return jest.requireActual('../Localization.web');
});

import i18n from 'i18next';

import { chooseLanguage, currentLocale } from '../Localization';

// What i18next itself resolves a page to: the detector's candidates, in its order, matched to a supported language.
const languageOf = (pathname, search = '') => {
    window.location.pathname = pathname;
    window.location.search = search;
    return i18n.services.languageUtils.getBestMatchFromCodes(i18n.services.languageDetector.detect());
};

describe('the language of a web page', () => {
    afterEach(() => {
        window.location.pathname = '/us/es/terms';
        window.location.search = '';
        window.localStorage.removeItem('i18nextLng');
    });

    it('is the one its address names, from the start, and the visit is not remembered', () => {
        expect(currentLocale()).toBe('es');
        expect(window.localStorage.getItem('daxirChosenLng.v1')).toBeNull();
        expect(window.localStorage.getItem('i18nextLng')).toBeNull();
    });

    it('takes no path segment that is not a language for one', () => {
        expect(i18n.services.languageUtils.isSupportedCode('history')).toBe(false);
    });

    it('ignores the language an older version cached for every visit (daxir-qa #354)', () => {
        window.localStorage.setItem('i18nextLng', 'es');

        expect(languageOf('/orders')).toBe('en');
    });

    it("remembers a person's own choice, under its own key", async () => {
        await chooseLanguage('en');

        expect(currentLocale()).toBe('en');
        expect(window.localStorage.getItem('daxirChosenLng.v1')).toBe('en');
        expect(window.localStorage.getItem('i18nextLng')).toBeNull();
    });

    it('ignores a choice kept under the unversioned key the 0.18 releases wrote', () => {
        window.localStorage.setItem('daxirChosenLng', 'es');

        expect(languageOf('/orders')).toBe('en');
        window.localStorage.removeItem('daxirChosenLng');
    });

    it('reads that choice on a page whose address names no language, after the address', async () => {
        await chooseLanguage('es');

        expect(languageOf('/orders')).toBe('es');
        expect(languageOf('/us/en/terms')).toBe('en');
    });

    it("follows the language an e-mail's link names in its query, before a remembered choice (daxir-qa #130)", async () => {
        await chooseLanguage('en');

        expect(languageOf('/auth/action', '?mode=resetPassword&oobCode=abc&lang=es')).toBe('es');
        expect(window.localStorage.getItem('daxirChosenLng.v1')).toBe('en');
    });

    it('lets the path win over the query', () => {
        expect(languageOf('/us/en/terms', '?lang=es')).toBe('en');
    });
});
