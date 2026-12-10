import React from 'react';

import { Text } from 'react-native-paper';
import { calculatableAccoutingList } from '@jmstechnologiesinc/cart';

import * as JMSList from '../List/List';
import ListDivider from '../ListRow/ListDivider';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { localizeWithParam } from '../Accounting/Accounting';
import SummaryRow from './SummaryRow';
import SummaryTotal from './SummaryTotal';

const TOTAL = 'total';

/**
 * The order's charges as a receipt (owner, 2026-12-04): each charge a receipt row (SummaryRow), then its total
 * (SummaryTotal), as the cart's summary closes (Cart.Summary). The terms, a long text, follow as plain bodySmall text
 * on the pane's own surface, no card behind them (owner, 2026-12-08: «remove the background color to the notice box»).
 * The order's review and the customer's order draw it (owner, 2026-12-04: the order «reuse the component»); the other
 * charge lists keep Accounting.
 *
 * `totalTitle`: the total's title where it is not the order's final total, as the cart's estimate before its review
 * («Estimated total», plan 2026-12-08, item 34; Baymard 2384); the total's own label otherwise.
 */
const CheckoutSummary = ({ netFeeList = [], termsAndConditions, totalTitle }) => {
    if (!netFeeList.length) return null;

    const rows = calculatableAccoutingList(netFeeList);
    const charges = rows.filter((feeItem) => feeItem.id !== TOTAL);
    const total = rows.find((feeItem) => feeItem.id === TOTAL);

    return (
        <>
            {/* The charges are one list group: the system's section spacing (Paper's List.Section, 8 dp above and
                below) sets the line apart from them, as the total's own list item does under it (owner, 2026-12-04:
                «it should use the spaces of the system»). */}
            <JMSList.Section>
                {charges.map((feeItem) => (
                    <SummaryRow
                        key={feeItem.id}
                        title={localizeWithParam(feeItem.label)}
                        description={feeItem.description}
                        value={feeItem.formattedValue}
                    />
                ))}
            </JMSList.Section>
            {total ? (
                <>
                    {/* The list's own divider, inset as its rows are (MD3 lists: 16 dp leading, 24 trailing), sets
                        the total apart from the charges. */}
                    <ListDivider />
                    <SummaryTotal
                        title={totalTitle ?? localizeWithParam(total.label)}
                        value={total.formattedValue}
                    />
                </>
            ) : null}
            {termsAndConditions ? (
                <ScreenWrapper.Container>
                    <Text variant="bodySmall">{localized(termsAndConditions)}</Text>
                </ScreenWrapper.Container>
            ) : null}
        </>
    );
};

export default CheckoutSummary;
