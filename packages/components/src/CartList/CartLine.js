import React, { memo, useCallback, useRef } from 'react';

import { MD3Colors } from 'react-native-paper';

import ProductListItem from '../ProductList/ProductListItem';
import SwipeToDelete from '../SwipeToDelete/SwipeToDelete';
import { formatCurrency, lineHasProblem, lineSupportingText, lineTotal } from './cartLineModel';

// A line the cart cannot order as it is: its supporting text in the error color, as the cart had it.
const PROBLEM_TEXT = Object.freeze({ color: MD3Colors.error50 });

/**
 * One cart line: the store's product row (ProductListItem; owner, 2026-12-04: «for the list item usa el list item») as
 * the M3 kit's list item «3 line+, Leading=Image, Trailing=Text» (owner, 2026-12-07): the line's total is its one
 * trailing text, its units at their price and its options its supporting text; no badge, no selector. Its quantity is
 * changed in the product view it opens, and it leaves the cart by its swipe.
 *
 * The swipe and the press are one gesture's two ends: while the row is being swiped, the press its release fires is
 * not the line's (each line keeps its own, so one line's swipe never blocks another's press).
 *
 * @param {{line: object, onPress?: (line: object) => void, onRemove?: (line: object) => void,
 *     showDescription?: boolean, disabled?: boolean}} props `onPress` and `onRemove` get the line, so one handler
 *     serves every line; `disabled` while the order it belongs to is on its way (owner, 2026-12-06)
 */
const CartLine = ({ line, onPress, onRemove, showDescription = false, disabled = false }) => {
    const isPressableRef = useRef(true);

    const press = useCallback(() => {
        if (isPressableRef.current) onPress?.(line);
    }, [line, onPress]);
    const remove = useCallback(() => onRemove?.(line), [line, onRemove]);
    const setPressable = useCallback((value) => {
        isPressableRef.current = value;
    }, []);

    const isOutofStock = line.availability?.isOutofStock;

    return (
        <SwipeToDelete enabled={!disabled} onSwipeableRightOpen={remove} handleSwipeChange={setPressable}>
            <ProductListItem
                title={line.title}
                photo={line.photo}
                description={lineSupportingText(line, { showDescription })}
                formattedPrice={formatCurrency(lineTotal(line))}
                isOutofStock={isOutofStock}
                formattedQuantity={line.isValid === false ? line.formattedQuantity : undefined}
                descriptionStyle={lineHasProblem(line) ? PROBLEM_TEXT : undefined}
                disabled={disabled}
                onPress={press}
            />
        </SwipeToDelete>
    );
};

export default memo(CartLine);
