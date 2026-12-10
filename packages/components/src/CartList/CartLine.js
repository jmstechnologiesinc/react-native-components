import React, { memo, useCallback, useMemo, useRef } from 'react';

import { View } from 'react-native';

import ProductListItem from '../ProductList/ProductListItem';
import SwipeToDelete from '../SwipeToDelete/SwipeToDelete';
import { useAppTheme } from '../Theme/appTheme';
import { CartLineContext, useCartContext, useCartStore } from './CartContext';
import { lineHasProblem, lineSupportingText } from './cartLineModel';

/**
 * One cart line: the store's product row (ProductListItem; owner, 2026-12-04: «for the list item usa el list item»),
 * what the line costs and its options its supporting text (owner, 2026-12-08: «put the price on the description»), and
 * the host's `trailing` piece in the row's trailing slot (Cart.LineQuantity; owner, 2026-12-08: «put the quantity
 * button on the right side where price are»). It is a plain one- or two-line list item, with MD3's spacing
 * (listItemSize.js). Pressed, it opens (`openLine`); swiped, it leaves the cart (`removeLine`; no remove button, owner,
 * 2026-12-08: «remove the trash button on cart and checkout»). Its supporting text is in the theme's error color while
 * the cart cannot order it as it is, and starts with why (`line.refusedText`).
 *
 * The swipe and the press are one gesture's two ends: while the row is being swiped, the press its release fires is
 * not the line's (each line keeps its own, so one line's swipe never blocks another's press).
 *
 * The trailing piece reads its line from here (CartLineContext), so a host can keep it one constant element and the
 * memoized row is not drawn again for it.
 *
 * @param {{line: object, trailing?: React.ReactElement}} props
 */
const CartLine = ({ line, trailing }) => {
    const { actions, disabled } = useCartContext();
    const store = useCartStore();
    const isPressableRef = useRef(true);

    const press = useCallback(() => {
        if (isPressableRef.current) actions.openLine?.(line, store);
    }, [actions, line, store]);
    const remove = useCallback(() => actions.removeLine?.(line, store), [actions, line, store]);
    const setPressable = useCallback((value) => {
        isPressableRef.current = value;
    }, []);

    // The one problem the row names: why the line is refused, else its quantity's.
    const problem = line.refusedText ?? (line.isValid === false ? line.formattedQuantity : undefined);

    const { colors } = useAppTheme();
    const problemText = useMemo(() => ({ color: colors.error }), [colors.error]);

    // Paper's `right` render prop, drawn in the style Paper hands it (react-native-paper 5.15.5, List/utils.ts
    // getRightStyles: MD3's 16 dp after the content, centred), as Paper's own trailing elements are.
    const renderTrailing = useCallback(({ style }) => <View style={style}>{trailing}</View>, [trailing]);

    return (
        <CartLineContext.Provider value={line}>
            <SwipeToDelete
                enabled={!disabled && Boolean(actions.removeLine)}
                onSwipeableRightOpen={remove}
                handleSwipeChange={setPressable}
            >
                <ProductListItem
                    title={line.title}
                    photo={line.photo}
                    description={lineSupportingText(line)}
                    right={trailing ? renderTrailing : undefined}
                    isOutofStock={line.availability?.isOutofStock && !line.refusedText}
                    formattedQuantity={problem}
                    descriptionStyle={lineHasProblem(line) ? problemText : undefined}
                    disabled={disabled || !actions.openLine}
                    onPress={press}
                />
            </SwipeToDelete>
        </CartLineContext.Provider>
    );
};

export default memo(CartLine);
