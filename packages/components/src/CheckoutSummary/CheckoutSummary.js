import React from 'react';

import { Card, Text } from 'react-native-paper';
import { calculatableAccoutingList } from '@jmstechnologiesinc/cart';

import * as JMSList from '../List/List';
import ListDivider from '../ListRow/ListDivider';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { localizeWithParam } from '../Accounting/Accounting';
const TOTAL = 'total';

/**
 * The order's charges as a receipt (owner, 2026-12-04): each charge as an MD3 list item (Paper's List.Item, its
 * trailing supporting text), then the list's inset divider and the total last, next to the action that places the order (m3 layout,
 * spacing: «buttons should be close to the content they're affecting»), in titleMedium. The terms, a long text, follow
 * in a Paper contained card, MD3's filled card (codelab «Adaptive Material guidance», step 7: a long text in a surface
 * container). The order's review and the customer's order draw it (owner, 2026-12-04: the order «reuse the
 * component»); the other charge lists keep Accounting.
 */
const CheckoutSummary = ({ netFeeList = [], termsAndConditions }) => {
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
                    <JMSList.Item
                        key={feeItem.id}
                        title={localizeWithParam(feeItem.label)}
                        description={feeItem.description}
                        metaTitle={feeItem.formattedValue}
                        style={JMSList.receiptRowStyle}
                    />
                ))}
            </JMSList.Section>
            {total ? (
                <>
                    {/* The list's own divider, inset as its rows are (MD3 lists: 16 dp leading, 24 trailing). */}
                    <ListDivider />
                    <JMSList.Item
                        title={localizeWithParam(total.label)}
                        titleVariant="titleMedium"
                        metaTitle={total.formattedValue}
                        metaTitleVariant="titleMedium"
                    />
                </>
            ) : null}
            {termsAndConditions ? (
                <ScreenWrapper.Container>
                    <Card mode="contained">
                        <Card.Content>
                            <Text variant="bodySmall">{localized(termsAndConditions)}</Text>
                        </Card.Content>
                    </Card>
                </ScreenWrapper.Container>
            ) : null}
        </>
    );
};

export default CheckoutSummary;
