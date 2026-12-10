jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import { setI18nConfig } from '../../Localization/Localization';
import {
    cartEntryKey,
    chosenOptions,
    formatCurrency,
    isCartStore,
    lineHasProblem,
    lineSupportingText,
    lineTotal,
    optionPrice,
} from '../cartLineModel';

// What a cart line says, apart from how it is drawn: the cart's pieces and the order's line read it the same way.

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

    it('says what the line costs, then its options, its units being its quantity control', () => {
        expect(lineSupportingText(line({ attributeGroup: SIZE, description: 'Grilled' }))).toBe('$16.50 · Large');
        expect(lineSupportingText(line())).toBe('$14.00');
    });

    it("reads an option's price from its snapshot", () => {
        expect(formatCurrency(optionPrice(SIZE.large))).toBe('$2.50');
    });

    it('flags a refused or out-of-stock line only', () => {
        expect(lineHasProblem(line())).toBe(false);
        expect(lineHasProblem(line({ isValid: false }))).toBe(true);
        expect(lineHasProblem(line({ refusedText: 'No longer available' }))).toBe(true);
        expect(lineHasProblem(line({ availability: { isOutofStock: true } }))).toBe(true);
    });

    it("keys a store apart from its industry title's key", () => {
        const store = { vendor: { id: 'a' }, cartIndustryId: 'Restaurant' };

        expect(cartEntryKey(store)).toBe('store-a-Restaurant');
        expect(cartEntryKey({ key: 'a-Restaurant' })).toBe('a-Restaurant');
    });

    it("tells a store from a formatted list's titles", () => {
        expect(isCartStore({ vendor: { id: 'a' }, cartIndustryId: 'Restaurant' })).toBe(true);
        expect(isCartStore({ key: 'Restaurant-industryTitle', type: 'industryTitle', data: [{}] })).toBe(false);
    });
});
