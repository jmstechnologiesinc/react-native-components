import React, { memo, useMemo } from 'react';

import * as JMSList from '../List/List';
import { useAppTheme } from '../Theme/appTheme';
import { chosenOptions, formatCurrency, optionPrice } from './cartLineModel';

/**
 * A line's chosen options, one row each with its own price, under the line (the order's view; the cart's line names
 * them in its supporting text, Cart.Line). The rows start under the line's content, in the line's secondary text color.
 *
 * @param {{line: object}} props `line` its options in `attributeGroup`
 */
const CartLineOptions = ({ line }) => {
    const { colors, spacing } = useAppTheme();
    const styles = useMemo(
        () => ({
            row: { paddingLeft: spacing.x9 },
            title: { color: colors.onSurfaceVariant },
            price: { color: colors.secondary },
        }),
        [colors, spacing]
    );

    return chosenOptions(line.attributeGroup).map((option, index) => (
        <JMSList.Item
            key={`attribute-group-${option.id}-${index}`}
            title={option.title}
            titleNumberOfLines={0}
            descriptionNumberOfLines={0}
            right={() => <JMSList.MetaBadged title={formatCurrency(optionPrice(option))} titleStyle={styles.price} />}
            titleVariant="bodyMedium"
            titleStyle={styles.title}
            style={styles.row}
        />
    ));
};

export default memo(CartLineOptions);
