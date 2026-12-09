import React, { memo, useCallback, useMemo } from 'react';

import CartLineOptions from '../CartList/CartLineOptions';
import { formatCurrency, linePrice } from '../CartList/cartLineModel';
import * as JMSList from '../List/List';
import { useAppTheme } from '../Theme/appTheme';

/**
 * One line of a placed order: its units as its leading badge, its unit price trailing, why the server refused its
 * quantity and its description as its supporting text, and its chosen options one row each under it
 * (Cart.LineOptions). It reads its money and options as the cart's line does (cartLineModel).
 *
 * @param {{line: object}} props
 */
const OrderProductLine = ({ line }) => {
    const { colors } = useAppTheme();
    const isRefused = line.isValid === false;
    const problemText = useMemo(() => ({ color: colors.error }), [colors.error]);

    // Paper's `left` and `right` render props: its units and its unit price.
    const renderUnits = useCallback(() => <JMSList.MetaBadged quantity={line.cartQuantity} />, [line.cartQuantity]);
    const renderUnitPrice = useCallback(() => <JMSList.MetaBadged title={formatCurrency(linePrice(line))} />, [line]);

    return (
        <>
            <JMSList.Item
                title={line.title}
                description={[isRefused ? line.formattedQuantity : null, line.description].filter(Boolean)}
                titleNumberOfLines={0}
                descriptionNumberOfLines={0}
                descriptionStyle={isRefused ? problemText : null}
                left={renderUnits}
                right={renderUnitPrice}
            />
            <CartLineOptions line={line} />
        </>
    );
};

export default memo(OrderProductLine);
