import React from 'react';

import * as JMSList from '../List/List';

/**
 * One row of a receipt (the review's charges, the cart's count): an MD3 baseline one-line list item, Paper's List.Item
 * with its amount as its trailing supporting text (owner, 2026-12-04).
 *
 * @param {{title: string, description?: string, value?: string}} props `value` the formatted amount
 */
const SummaryRow = ({ title, description, value }) => (
    <JMSList.Item title={title} description={description} metaTitle={value} style={JMSList.receiptRowStyle} />
);

export default SummaryRow;
