import { calculateCartProductTotal } from '@jmstechnologiesinc/cart';
import { interpunct } from '@jmstechnologiesinc/commons';
import I18n from 'i18n-js';

const { dinero, toDecimal } = require('dinero.js');

/**
 * What a cart line says, apart from how it is drawn: the cart's pieces (Cart.Line, Cart.LineOptions) and the order's
 * line (Order.ProductList) read a line through these, so all of them name its options and count its money the same way.
 */

const collectChildOptions = (parentId, attributeGroup) => {
    const results = [];
    for (const optionId in attributeGroup) {
        if (attributeGroup[optionId].parentId === parentId) {
            results.push({ ...attributeGroup[optionId], ...collectChildOptions(optionId, attributeGroup) });
        }
    }
    return results;
};

/**
 * A line's chosen options, under each top group in the order they were chosen in.
 *
 * @param {object} [attributeGroup] the line's options, keyed by id; each `{ id, parentId, title, price, value }`
 * @returns {object[]}
 */
export const chosenOptions = (attributeGroup) => {
    const results = [];
    for (const groupId in attributeGroup) {
        const group = attributeGroup[groupId];
        if (group.parentId === null && group.id) {
            results.push(...collectChildOptions(group.id, attributeGroup));
        }
    }
    return results;
};

/** An amount (a Dinero object) in the app's currency format. */
export const formatCurrency = (amount) => I18n.l('currency', toDecimal(amount));

/** A line's unit price, read from its snapshot (the cart's lines and the server's review lines both carry it). */
export const linePrice = (line) => dinero(line.price);

/** A chosen option's price, read from its snapshot. */
export const optionPrice = (option) => dinero(option.price);

/** What the line costs: its units and its options, as the cart totals it (calculateCartProductTotal). */
export const lineTotal = (line) => calculateCartProductTotal([{ ...line, price: linePrice(line) }]);

/**
 * The cart line's supporting text: what the line costs, then its chosen options (owner, 2026-12-08: «put the price on
 * the description»; its units are its quantity control's).
 */
export const lineSupportingText = (line) =>
    interpunct([formatCurrency(lineTotal(line)), ...chosenOptions(line.attributeGroup).map((option) => option.title)]);

/**
 * A line the cart cannot order as it is: the server refused its quantity or the line itself (`refusedText`, why, in
 * its words), or it is out of stock.
 */
export const lineHasProblem = (line) =>
    line.isValid === false || Boolean(line.refusedText) || Boolean(line.availability?.isOutofStock);

/**
 * An entry's key in the cart's list: the formatted list's own key (its titles and checkouts carry one), else the
 * store's. A store carries none, and `<store>-<industry>` is already its industry title's key (formattedCartList).
 */
export const cartEntryKey = (entry) => entry.key ?? `store-${entry.vendor?.id}-${entry.cartIndustryId}`;

/**
 * A store among a formatted cart list's entries (formattedCartList): its industry titles carry no store and draw
 * nothing, so a host lists only these (Cart.List `stores`).
 */
export const isCartStore = (entry) => Boolean(entry?.vendor);
