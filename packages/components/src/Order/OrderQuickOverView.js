import React from 'react';

import { Card, List } from 'react-native-paper';
import { localized } from '../Localization/Localization';
import { appTheme } from '../Theme/appTheme';

import { interpunct, MATERIAL_ICONS, plurulize } from '@jmstechnologiesinc/commons';
import { formatOrderID } from '@jmstechnologiesinc/order';

export function formatQuickOrderViewDescription(orderId, itemQuantity, amount) {
    return interpunct([
        formatOrderID(orderId),
        `${itemQuantity} ${plurulize(localized('order.item'), itemQuantity)}`,
        amount,
    ]);
}

const OrderQuickOverView = ({
    orderId,
    title,
    itemQuantity,
    amount,
    isRightChevronVisible = true,
    titleVariant = 'headlineSmall',
}) => {
    return (
        <Card.Title
            title={title}
            subtitle={formatQuickOrderViewDescription(orderId, itemQuantity, amount)}
            titleVariant={titleVariant}
            titleNumberOfLines={0}
            subtitleNumberOfLines={0}
            right={
                isRightChevronVisible
                    ? // A card's icon is primary in MD3 (Material Web v0.192 card icon colour; owner, 2026-12-14):
                      // Card.Title hands its `right` no colour.
                      () => (
                          <List.Icon
                              style={{ marginRight: appTheme.spacing.x2 }}
                              icon={MATERIAL_ICONS.chevron}
                              color={appTheme.colors.primary}
                          />
                      )
                    : null
            }
        />
    );
};

export default OrderQuickOverView;
