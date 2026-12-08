jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import { setI18nConfig } from '../../Localization/Localization';
import {
    cartEntryKey,
    chosenOptions,
    formatCurrency,
    lineHasProblem,
    lineSupportingText,
    lineTotal,
} from '../cartLineModel';

// What a cart line says, apart from how it is drawn: the cart's line and the order's line read it the same way.

beforeAll(() => setI18nConfig());

const USD = { code: 'USD', base: 10, exponent: 2 };
const money = (amount) => ({ amount, currency: USD, scale: 2 });

const SIZE = {
    size: { id: 'size', parentId: null, taxonomyType: 'attributeGroup', title: 'Size' },
    large: {
        id: 'large',
        parentId: 'size',
        taxonomyType: 'attributeOption',
        title: 'Large',
        value: true,
        price: money(250),
    },
};

const line = (extra = {}) => ({ cartId: 'l1', cartQuantity: 2, price: money(700), availability: {}, ...extra });

describe('cartLineModel', () => {
    it('lists the chosen options under their groups, and none without options', () => {
        expect(chosenOptions(SIZE).map((option) => option.title)).toEqual(['Large']);
        expect(chosenOptions(undefined)).toEqual([]);
    });

    it("totals the line's units and its options, as the cart does", () => {
        expect(formatCurrency(lineTotal(line()))).toBe('$14.00');
        expect(formatCurrency(lineTotal(line({ attributeGroup: SIZE })))).toBe('$16.50');
    });

    it('says its units at their price, then its options, then its description only when asked', () => {
        const withOptions = line({ attributeGroup: SIZE, description: 'Grilled' });

        expect(lineSupportingText(withOptions)).toBe('2 × $7.00 · Large');
        expect(lineSupportingText(withOptions, { showDescription: true })).toBe('2 × $7.00 · Large · Grilled');
    });

    it('starts with what the line costs when its selector shows its units', () => {
        const withOptions = line({ attributeGroup: SIZE });

        expect(lineSupportingText(withOptions, { withSelector: true })).toBe('$16.50 · Large');
    });

    it('flags a refused or out-of-stock line only', () => {
        expect(lineHasProblem(line())).toBe(false);
        expect(lineHasProblem(line({ isValid: false }))).toBe(true);
        expect(lineHasProblem(line({ availability: { isOutofStock: true } }))).toBe(true);
    });

    it("keys a store apart from its industry title's key", () => {
        const store = { vendor: { id: 'a' }, cartIndustryId: 'Restaurant' };

        expect(cartEntryKey(store)).toBe('store-a-Restaurant');
        expect(cartEntryKey({ key: 'a-Restaurant' })).toBe('a-Restaurant');
    });
});
