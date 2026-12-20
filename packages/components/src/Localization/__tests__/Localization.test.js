// ADR-0017 §5.4 and §7 rebanada 2 — the repaired `Localization` suite.
//
// WHAT WAS HERE. Two files that had never run: a fixture component importing
// `../IMLocalization`, a module that does not exist in this package, and a
// test rendering it through `@testing-library/react-native`, which is not a
// dependency. Both failed at resolution, so the suite reported «failed to
// run» and nothing about localization was ever checked — which is how
// `localized` came to detect a missing key by searching the rendered text for
// the substring «missing» without anyone noticing (§2.2).
//
// What replaces them tests the three things that were actually wrong, with no
// renderer: the fallback chain, missing-key detection, and the locale in the
// memo key.
import i18n from 'i18n-js';

jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'es', isRTL: false })),
}));

import * as RNLocalize from 'react-native-localize';

import { localized, setI18nConfig, registerFlatCatalog, currentLocale } from '../Localization';
import { formatDateTime, formatMoney, formatTime } from '../format';
import { narrationText, merge, SUPPORTED_LOCALES, FALLBACK_LOCALE } from '../catalog';

const useLocale = (tag) => {
    RNLocalize.findBestLanguageTag.mockReturnValue({ languageTag: tag, isRTL: false });
    setI18nConfig();
};

beforeEach(() => {
    useLocale('es');
});

describe('catalog — the narration catalogue is flat, and stays flat', () => {
    it('merges deeply, the shape the library\'s own nested catalogues have', () => {
        expect(merge({ order: { a: '1', b: '2' } }, { order: { b: '3' } })).toEqual({
            order: { a: '1', b: '3' },
        });
    });

    it('carries both locales and falls back to en', () => {
        expect(SUPPORTED_LOCALES).toContain('en');
        expect(SUPPORTED_LOCALES).toContain('es');
        expect(FALLBACK_LOCALE).toBe('en');
    });

    it('resolves a narration key by exact match, in each language', () => {
        expect(narrationText('order.status.in_transit', 'en')).toBeTruthy();
        expect(narrationText('order.status.in_transit', 'es')).toBeTruthy();
        expect(narrationText('order.status.in_transit', 'en')).not.toBe(
            narrationText('order.status.in_transit', 'es')
        );
    });

    it('answers null for a key the narration does not own', () => {
        expect(narrationText('order.receipt', 'es')).toBeNull();
    });

    // THE REASON THE CATALOGUE IS NOT NESTED. A headline key is a prefix of
    // its own detail, so as a tree one of the two must destroy the other.
    it('keeps a headline AND its detail, which a nested tree could not', () => {
        expect(narrationText('order.message.placed.any.customer', 'en')).toBeTruthy();
        expect(narrationText('order.message.placed.any.customer.detail', 'en')).toBeTruthy();
        expect(narrationText('order.message.placed.any.customer', 'en')).not.toBe(
            narrationText('order.message.placed.any.customer.detail', 'en')
        );
    });

    it('a narration key renders as a string, never as the subtree under it', () => {
        expect(typeof localized('order.message.placed.any.customer', { vendor: 'Casa Nostra' })).toBe('string');
    });
});

describe('setI18nConfig — a real fallback chain (§2.2 defect 1)', () => {
    it('installs every supported locale, not only the device one', () => {
        expect(Object.keys(i18n.translations).sort()).toEqual([...SUPPORTED_LOCALES].sort());
        expect(i18n.locale).toBe('es');
        expect(i18n.fallbacks).toBe(true);
        expect(i18n.defaultLocale).toBe('en');
    });

    it('falls back es -> en instead of rendering the raw key', () => {
        i18n.translations.en = merge(i18n.translations.en, { probe: { onlyInEnglish: 'Only in English' } });
        i18n.translations.es = merge(i18n.translations.es, { probe: {} });
        localized.cache.clear();

        expect(localized('probe.onlyInEnglish')).toBe('Only in English');
    });

    it('falls back to English when the device language is one we do not carry', () => {
        RNLocalize.findBestLanguageTag.mockReturnValue(null);
        setI18nConfig();

        expect(i18n.locale).toBe('en');
    });
});

describe('localized — missing keys by the API, not by substring (§2.2 defect 2)', () => {
    it('returns the key when no locale of the chain has it', () => {
        expect(localized('this.key.does.not.exist')).toBe('this.key.does.not.exist');
    });

    it('returns a real translation that CONTAINS the word «missing»', () => {
        // The old implementation asked `i18n.t(key).includes('missing')` — a
        // substring test against the rendered TEXT — so this string was
        // reported absent and the user was shown the key.
        i18n.translations.es = merge(i18n.translations.es, { probe: { withWord: 'Two items are missing' } });
        localized.cache.clear();

        expect(localized('probe.withWord')).toBe('Two items are missing');
    });

    it('interpolates with the catalogue syntax %{name}', () => {
        i18n.translations.es = merge(i18n.translations.es, { probe: { greet: 'Hola %{name}' } });
        localized.cache.clear();

        expect(localized('probe.greet', { name: 'Marcos' })).toBe('Hola Marcos');
    });
});

describe('localized — the memo carries the locale (§2.2 defect 3)', () => {
    it('answers in the new language after a locale change, without clearing the cache', () => {
        i18n.translations.es = merge(i18n.translations.es, { probe: { word: 'Conductor' } });
        i18n.translations.en = merge(i18n.translations.en, { probe: { word: 'Driver' } });
        localized.cache.clear();

        expect(localized('probe.word')).toBe('Conductor');

        // Deliberately NOT clearing the memo: the resolver must key on the
        // locale, which is what makes the first render after a language change
        // correct rather than stale.
        i18n.locale = 'en';
        expect(localized('probe.word')).toBe('Driver');
    });
});

describe('registerFlatCatalog — a host catalogue, flat and dotted (C-25)', () => {
    const PARTNER_LIKE = {
        en: {
            'probe.flat.status.active': 'Active',
            'probe.flat.reason.rejected.fraud': 'Fraud',
            'probe.flat.greet': 'Hello %{name}',
            'probe.flat.onlyEn': 'Only in English',
        },
        es: {
            'probe.flat.status.active': 'Activo',
            'probe.flat.reason.rejected.fraud': 'Fraude',
            'probe.flat.greet': 'Hola %{name}',
        },
    };

    it('answers a key looked up BEFORE the registration once it is registered', () => {
        // The memo cached the miss as the key itself; registering clears it.
        expect(localized('probe.flat.status.active')).toBe('probe.flat.status.active');
        registerFlatCatalog(PARTNER_LIKE);
        expect(localized('probe.flat.status.active')).toBe('Activo');
    });

    it('resolves a key whose VALUE is itself dotted, by exact match', () => {
        registerFlatCatalog(PARTNER_LIKE);
        expect(localized('probe.flat.reason.rejected.fraud')).toBe('Fraude');
    });

    it('interpolates %{name} and falls back es -> en', () => {
        registerFlatCatalog(PARTNER_LIKE);
        expect(localized('probe.flat.greet', { name: 'Marcos' })).toBe('Hola Marcos');
        expect(localized('probe.flat.onlyEn')).toBe('Only in English');
    });

    it('survives a language change, which replaces i18n.translations wholesale', () => {
        registerFlatCatalog(PARTNER_LIKE);
        useLocale('en');
        expect(localized('probe.flat.status.active')).toBe('Active');
        useLocale('es');
        expect(localized('probe.flat.status.active')).toBe('Activo');
    });
});

describe('format.js — the locale is the app\'s, read from the active twin', () => {
    const INSTANT = Date.UTC(2026, 8, 26, 15, 30);
    const LONG_DATE = { dateStyle: 'long', timeZone: 'UTC' };

    it('formats in the app language', () => {
        expect(currentLocale()).toBe('es');
        expect(formatDateTime(INSTANT, LONG_DATE)).toBe('26 de septiembre de 2026');
        useLocale('en');
        expect(formatDateTime(INSTANT, LONG_DATE)).toBe('September 26, 2026');
    });

    it("writes an amount the market's way in both languages", () => {
        const total = { amount: 123450, currency: { code: 'USD' }, scale: 2 };
        expect(formatMoney(total)).toBe('$1,234.50');
        useLocale('en');
        expect(formatMoney(total)).toBe('$1,234.50');
    });

    it("writes the clock the market's way in both languages", () => {
        const evening = new Date(2026, 8, 26, 18, 42);
        expect(formatTime(evening)).toMatch(/^6:42\sp\.\s?m\.$/);
        useLocale('en');
        expect(formatTime(evening)).toMatch(/^6:42\sPM$/);
    });

    it('answers null for an absent instant instead of «Invalid Date»', () => {
        expect(formatDateTime(undefined)).toBeNull();
        expect(formatDateTime('not a date')).toBeNull();
    });
});

describe('the catalogue says the rule as it is', () => {
    // daxir-qa #127: owner 2026-11-16 (REG-STORE-025, «Tu contraseña debe tener al menos seis caracteres.»): the weak
    // password text names the one rule there is, six characters; letters and numbers are asked by no one.
    it('#127: the weak password text asks for no letters and numbers', () => {
        useLocale('es');
        expect(localized('auth/weak-password')).not.toMatch(/letras y números/);
        useLocale('en');
        expect(localized('auth/weak-password')).not.toMatch(/letters and numbers/);
    });

    // daxir-qa #395: FCRA 15 U.S.C. §1681b(b)(2)(A)(i) asks a «clear and conspicuous» disclosure, and owner decision
    // 2026-12-19 counts the card as an error: «granting someone access», not «granting someone to access».
    it('#395: the English background check notice is worded «granting new drivers access»', () => {
        useLocale('en');
        expect(localized('grantingNewDriverAccess')).not.toMatch(/granting new drivers to access/);
        // The owner's text (TEXTOS-PENDIENTES-DUENO-2026-12-20 T91).
        expect(localized('grantingNewDriverAccess')).toBe('Before granting new drivers access to the platform,');
    });

    // daxir-qa #17: the reset answer is the same whether or not the account exists (owner's text, T24).
    it('#17: the reset link text does not say whether the account exists', () => {
        useLocale('es');
        expect(localized('resetLinkSent')).toMatch(/^Si hay una cuenta con ese correo/);
        useLocale('en');
        expect(localized('resetLinkSent')).toMatch(/^If there's an account with that email/);
    });
});
