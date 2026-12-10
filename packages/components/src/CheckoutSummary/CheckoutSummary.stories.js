import React from 'react';

import { localizeWithParam } from '../Accounting/Accounting';
import { setI18nConfig } from '../Localization/Localization';
import CheckoutSummary from './CheckoutSummary';
import SummaryRow from './SummaryRow';
import SummaryTotal from './SummaryTotal';

// A review's charges as the server lists them (`netFeeList`), the same capture the fees' own story draws.
import netFeeList from '../Accounting/mockData.json';

// The review's receipt and the two pieces it shares with the cart's summary (Cart.Summary).
setI18nConfig();

export default {
    title: 'packages/CheckoutSummary',
};

const subTotal = netFeeList.find((feeItem) => feeItem.id === 'subTotal');
const total = netFeeList.find((feeItem) => feeItem.id === 'total');

export const Receipt = () => <CheckoutSummary netFeeList={netFeeList} termsAndConditions="checkoutTermAndCondition" />;

export const Row = () => <SummaryRow title={localizeWithParam(subTotal.label)} value={subTotal.formattedValue} />;

export const Total = () => <SummaryTotal title={localizeWithParam(total.label)} value={total.formattedValue} />;
