jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import CheckoutSummary from '../CheckoutSummary';
import SummaryRow from '../SummaryRow';
import SummaryTotal from '../SummaryTotal';

beforeAll(() => setI18nConfig());

const USD = { code: 'USD', base: 10, exponent: 2 };
const row = (id, label, amount, extra = {}) => ({
    id,
    label,
    amount: { amount, currency: USD, scale: 2 },
    formattedValue: `$${(amount / 100).toFixed(2)}`,
    ...extra,
});
const NET_FEE_LIST = [
    row('subTotal', 'subTotal', 425),
    row('smallOrderFee', 'smallOrderFee', 199, { description: 'Add $5.75 more to avoid it' }),
    row('total', 'total', 624),
];

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    return tree;
};

describe('CheckoutSummary', () => {
    it('draws each charge with its description, then the total under its own label', () => {
        const tree = render(<CheckoutSummary netFeeList={NET_FEE_LIST} />);

        const charges = tree.root.findAllByType(SummaryRow).map((summaryRow) => summaryRow.props);
        expect(charges.map((charge) => charge.value)).toEqual(['$4.25', '$1.99']);
        expect(charges[1].description).toBe('Add $5.75 more to avoid it');
        expect(tree.root.findByType(SummaryTotal).props).toEqual(expect.objectContaining({ value: '$6.24' }));
        expect(tree.root.findByType(SummaryTotal).props.title).not.toBe('Estimated total');
        act(() => tree.unmount());
    });

    // The cart's estimate before its review (plan 2026-12-08, item 34): the same receipt, its total titled as such.
    it('titles the total as the host says where it is an estimate', () => {
        const tree = render(<CheckoutSummary netFeeList={NET_FEE_LIST} totalTitle="Estimated total" />);

        expect(tree.root.findByType(SummaryTotal).props.title).toBe('Estimated total');
        act(() => tree.unmount());
    });
});
