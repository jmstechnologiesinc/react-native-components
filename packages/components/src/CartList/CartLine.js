import React, { memo, useCallback, useMemo, useRef } from 'react';

import { View } from 'react-native';

import ProductListItem from '../ProductList/ProductListItem';
import SwipeToDelete from '../SwipeToDelete/SwipeToDelete';
import { useAppTheme } from '../Theme/appTheme';
import CartLineQuantity from './CartLineQuantity';
import { formatCurrency, lineHasProblem, lineSupportingText, lineTotal } from './cartLineModel';

/**
 * One cart line: the store's product row (ProductListItem; owner, 2026-12-04: «for the list item usa el list item») as
 * the M3 kit's list item «3 line+, Leading=Image, Trailing=Text» (owner, 2026-12-07): the line's total is its one
 * trailing text, its units at their price and its options its supporting text; no badge. Without a selector its
 * quantity is changed in the product view it opens; it leaves the cart by its swipe.
 *
 * With `onQuantityChange` (the cart and the review; owner, 2026-12-08: «put the quantity button on the right side
 * where price are, remove the delete buttons, put the price on the description»), the row's trailing element is its
 * quantity selector alone (the kit's trailing slot; CartLineQuantity: the product view's QuantityButton, on the web
 * folded into its count until pointed at or pressed; owner, 2026-12-08: «remove the trash button on cart and
 * checkout»), and its supporting text starts with what the line costs. It is then a plain one- or two-line list item,
 * with MD3's spacing (listItemSize.js). Its least is one: a line leaves the cart by its swipe, never by − (owner,
 * 2026-12-07). `quantityDisabled` shows the selector disabled, the line still pressable (the review; owner,
 * 2026-12-08: «on the checkout page make the quantity button disable»).
 *
 * The swipe and the press are one gesture's two ends: while the row is being swiped, the press its release fires is
 * not the line's (each line keeps its own, so one line's swipe never blocks another's press).
 *
 * @param {{line: object, onPress?: (line: object) => void, onRemove?: (line: object) => void,
 *     onQuantityChange?: (line: object, quantity: number) => void, showDescription?: boolean, disabled?: boolean,
 *     quantityDisabled?: boolean}} props `onPress`, `onRemove` and `onQuantityChange` get the line, so one handler
 *     serves every line; `disabled` while the order it belongs to is on its way (owner, 2026-12-06)
 */
const CartLine = ({
    line,
    onPress,
    onRemove,
    onQuantityChange,
    showDescription = false,
    disabled = false,
    quantityDisabled = false,
}) => {
    const isPressableRef = useRef(true);

    const press = useCallback(() => {
        if (isPressableRef.current) onPress?.(line);
    }, [line, onPress]);
    const remove = useCallback(() => onRemove?.(line), [line, onRemove]);
    const setPressable = useCallback((value) => {
        isPressableRef.current = value;
    }, []);

    const { colors } = useAppTheme();
    const isOutofStock = line.availability?.isOutofStock;
    const withSelector = Boolean(onQuantityChange);

    // A line the cart cannot order as it is: its supporting text in the theme's error color.
    const problemText = useMemo(() => ({ color: colors.error }), [colors.error]);

    // Paper's `right` render prop, drawn in the style Paper hands it (react-native-paper 5.15.5, List/utils.ts
    // getRightStyles: MD3's 16 dp after the content, centred), as Paper's own trailing elements are. Its identity
    // follows the line, so the memoized row is drawn again only for it.
    const renderSelector = useCallback(
        ({ style }) => (
            <View style={style}>
                <CartLineQuantity
                    value={line.cartQuantity}
                    minQuantity={Math.max(line.availability?.minQuantity ?? 1, 1)}
                    maxQuantity={line.availability?.maxQuantity}
                    isDisabled={disabled || quantityDisabled || isOutofStock}
                    onPress={(quantity) => onQuantityChange(line, quantity)}
                />
            </View>
        ),
        [line, disabled, quantityDisabled, isOutofStock, onQuantityChange]
    );

    return (
        <SwipeToDelete enabled={!disabled} onSwipeableRightOpen={remove} handleSwipeChange={setPressable}>
            <ProductListItem
                title={line.title}
                photo={line.photo}
                description={lineSupportingText(line, { showDescription, withSelector })}
                formattedPrice={withSelector ? undefined : formatCurrency(lineTotal(line))}
                right={withSelector ? renderSelector : undefined}
                isOutofStock={isOutofStock}
                formattedQuantity={line.isValid === false ? line.formattedQuantity : undefined}
                descriptionStyle={lineHasProblem(line) ? problemText : undefined}
                disabled={disabled}
                onPress={press}
            />
        </SwipeToDelete>
    );
};

export default memo(CartLine);
