import { calculateCartProductListQuantity } from '@jmstechnologiesinc/cart';
import { formatQuantity } from '@jmstechnologiesinc/commons';

import { localized } from '../Localization/Localization';
import { formatCurrency, lineTotal } from './cartLineModel';

const { add, dinero } = require('dinero.js');

/**
 * The cart's stories' data: two stores and their lines as the cart holds them (`vendor`, `cartIndustryId`, lines in
 * `data`), with the cases a line can be in. A refused line says why with the server's own wording (commons
 * formatQuantity, as syncCartProductList writes it).
 */

const USD = { code: 'USD', base: 10, exponent: 2 };
const money = (amount) => ({ amount, currency: USD, scale: 2 });

const MCDONALDS = {
    id: 'e54a3551-1d83-457f-99f2-7cdeec4ff263',
    title: "McDonald's® (50 BROADWAY)",
    photos: ['https://cdn.pixabay.com/photo/2022/11/10/02/35/burger-7581817_1280.jpg'],
};
const VAKA = {
    id: '1AcokVeq5fO68QfNrjdg',
    title: 'Vaka Restaurant',
    photos: ['https://cdn.pixabay.com/photo/2017/10/16/09/00/sushi-2856545_1280.jpg'],
};

const SAUCE = {
    sauce: { id: 'sauce', parentId: null, taxonomyType: 'attributeGroup', title: 'Sauce' },
    bbq: { id: 'bbq', parentId: 'sauce', taxonomyType: 'attributeOption', title: 'BBQ', value: true, price: money(50) },
    ranch: {
        id: 'ranch',
        parentId: 'sauce',
        taxonomyType: 'attributeOption',
        title: 'Ranch',
        value: true,
        price: money(75),
    },
};

export const NUGGETS_MEAL = {
    id: 'AEAWa1RV0WZ7Xsk1C1jp',
    cartId: 'acf1c345-d3e7-4587-8287-141710e41911',
    title: '10 pc. Chicken McNuggets® Meal',
    photo: 'vendors/e54a3551-1d83-457f-99f2-7cdeec4ff263/products/b6118218-5141-4361-afe6-63b7eecbea11.jpg',
    price: money(1249),
    cartQuantity: 4,
    availability: { minQuantity: 1 },
    attributeGroup: {},
};

export const NUGGETS_WITH_SAUCES = {
    id: 'jIyMAPZUdrPlt30YBHfX',
    cartId: 'b9100892-9af5-4d8c-8ed2-779cdbc4be8c',
    title: '10 pc. Chicken McNuggets®',
    photo: 'vendors/e54a3551-1d83-457f-99f2-7cdeec4ff263/products/14ada38f-8578-4243-95ee-e179c6ba3904.jpg',
    price: money(829),
    cartQuantity: 2,
    availability: { minQuantity: 1, maxQuantity: 5 },
    attributeGroup: SAUCE,
};

export const FRIES = {
    id: 'PLmzjnBHflGMbEfz6qw9',
    cartId: 'a3a74edc-ce9f-4467-af81-7ce1dec51649',
    title: 'Medium French Fries',
    photo: 'https://cdn.pixabay.com/photo/2022/11/10/02/35/burger-7581817_1280.jpg',
    price: money(589),
    cartQuantity: 1,
    availability: { minQuantity: 1 },
    attributeGroup: {},
};

export const FRIES_OUT_OF_STOCK = { ...FRIES, availability: { minQuantity: 1, isOutofStock: true } };

// Over its most: the server refuses its quantity (syncCartProductList: `isValid` false, `formattedQuantity` why). Its
// own cart line, as the same product added again is.
export const NUGGETS_REFUSED = {
    ...NUGGETS_WITH_SAUCES,
    cartId: '5d0f3c2a-7b1e-4c8e-9a61-2f4b8d9e0c17',
    cartQuantity: 7,
    isValid: false,
    formattedQuantity: formatQuantity(7, 1, 5, localized),
};

export const NUGGETS_AT_MOST = { ...NUGGETS_WITH_SAUCES, cartQuantity: 5 };

export const BENTO_NO_PHOTO = {
    id: 'anwQKH16Sc2PoVROS6O8',
    cartId: 'ae02fcdc-276a-45d0-bb7e-50272a9ae414',
    title: 'Bento Box Specials with Salmon, Tuna, Shrimp Tempura and Seasonal Vegetables',
    photo: null,
    price: money(1000),
    cartQuantity: 3,
    availability: { minQuantity: 1 },
    attributeGroup: {},
};

export const STORE = {
    vendor: MCDONALDS,
    cartIndustryId: 'Restaurant',
    data: [NUGGETS_MEAL, NUGGETS_WITH_SAUCES, FRIES],
};

export const STORE_WITHOUT_PHOTO = {
    vendor: { ...VAKA, photos: [] },
    cartIndustryId: 'Restaurant',
    data: [BENTO_NO_PHOTO],
};

export const OTHER_STORE = { vendor: VAKA, cartIndustryId: 'Restaurant', data: [BENTO_NO_PHOTO] };

// The review's breakdown gives each store its tips (TipsFilter's own story values).
export const TIPS_FILTER = {
    description:
        '100% of your tips go to support your courier. Tips are calculated based on your order total of $10.49',
    selectedTipsPercentIndex: 2,
    options: [
        { value: 0, formattedValue: '0' },
        { value: 3, formattedValue: '3%' },
        { value: 5, formattedValue: '5%' },
        { value: 10, formattedValue: '10%' },
    ],
};

/** A store with its count and total, as the cart's reducer adds them (what Cart.Summary reads). */
export const withTotals = (store) => ({
    ...store,
    cartQuantity: calculateCartProductListQuantity(store.data),
    total: {
        formattedValue: formatCurrency(
            store.data.map(lineTotal).reduce((sum, amount) => add(sum, amount), dinero(money(0)))
        ),
    },
});
