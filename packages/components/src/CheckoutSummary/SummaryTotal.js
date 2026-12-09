import React from 'react';

import * as JMSList from '../List/List';

/**
 * A receipt's closing amount (the review's total, the cart's subtotal) in title medium, next to the action it leads to
 * (m3 layout, spacing: «buttons should be close to the content they're affecting»). The host sets it apart from rows
 * above it with the list's divider (CheckoutSummary); alone it needs none (Cart.Summary).
 *
 * @param {{title: string, value: string}} props `value` the formatted amount
 */
const SummaryTotal = ({ title, value }) => (
    <JMSList.Item title={title} titleVariant="titleMedium" metaTitle={value} metaTitleVariant="titleMedium" />
);

export default SummaryTotal;
