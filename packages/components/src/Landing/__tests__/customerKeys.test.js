import en from '../../Localization/Translations/en.json';
import es from '../../Localization/Translations/es.json';

// The customer page's words are the catalogue's flat `customer…` keys (owner, 2026-11-30: the legacy translation
// system, no nested `onboarding.customer` block): every one in both languages, none empty.

const customerKeys = (catalogue) => Object.keys(catalogue).filter((key) => /^customer[A-Z]/.test(key));

describe('the customer page keys', () => {
    it('are the same flat keys in English and Spanish', () => {
        expect(customerKeys(en).length).toBeGreaterThan(60);
        expect(customerKeys(es).sort()).toEqual(customerKeys(en).sort());
    });

    it('are never empty', () => {
        [en, es].forEach((catalogue) =>
            customerKeys(catalogue).forEach((key) => expect([key, typeof catalogue[key]]).toEqual([key, 'string']))
        );
        [en, es].forEach((catalogue) =>
            customerKeys(catalogue).forEach((key) =>
                expect([key, catalogue[key].trim().length > 0]).toEqual([key, true])
            )
        );
    });

    it('no longer live in a nested onboarding block', () => {
        expect(en.onboarding).toBeUndefined();
        expect(es.onboarding).toBeUndefined();
    });
});
