import React, { useCallback, useEffect, useState } from 'react';

import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { isNumeric } from '@jmstechnologiesinc/commons';

import { localized } from '../Localization/Localization';
import QuantityButton from '../QuantityButton/QuantityButton';
import { useAppTheme } from '../Theme/appTheme';
import { EXPRESSIVE_SPRINGS, springConfig } from '../Theme/motion';

/**
 * A cart line's quantity on the web, collapsed until it is wanted (owner, 2026-12-08: «make the quantity similar to
 * uber, it is just a circle with the number, when hover or pressed it expand»; «just make it for web at this moment»;
 * cart and review lines only, the product view keeps its selector): the count in a circle of the selector's own tonal
 * fill, MD3's 40 dp icon button container within its 48 dp target, that grows into the line's QuantityButton, as it is.
 *
 * It opens while a mouse or pen pointer is on it and folds when that pointer leaves, and opens when pressed (a click,
 * Enter or a touch). The pointer is followed with the DOM's `pointerenter`/`pointerleave` (React Native's
 * `onPointerEnter`/`onPointerLeave`), which a child's own pointer events never end; Pressable's `onHoverIn`/`onHoverOut`
 * would not do: react-native-web ends a Pressable's hover when the pointer enters a Pressable inside it (useHover
 * `contain`), so the selector's − and + would fold it the moment it opened under the pointer. A touch's enter and leave
 * are its press, so only a press opens it under a finger, as react-native-web's hover ignores touch. Nothing folds it on a timer (owner: «without atajos or invento»): no
 * standard defines one, so without a pointer it stays open. It grows toward the line's text, the remove button beside
 * it staying where it is, on MD3 Expressive's fast spatial spring (a small component's; Theme/motion), as the rail's
 * width moves on its spring.
 *
 * A screen reader reads it as one adjustable control (the count, its least and most), changed with its increment and
 * decrement actions, as React Native's accessibility guide has them, without opening it.
 *
 * @param {{value: number, minQuantity?: number, maxQuantity?: number, isDisabled?: boolean,
 *     onPress: (quantity: number) => void}} props QuantityButton's own
 */
const CartLineQuantityControl = ({ value, minQuantity, maxQuantity, isDisabled = false, onPress }) => {
    const { colors, spacing } = useAppTheme();
    const collapsedWidth = spacing.x10;
    const count = isNumeric(value) ? value : 0;
    const canDecrease = !isDisabled && count > 0 && !(isNumeric(minQuantity) && count <= minQuantity);
    const canIncrease = !isDisabled && maxQuantity !== 0 && !(isNumeric(maxQuantity) && count >= maxQuantity);

    const [isExpanded, setIsExpanded] = useState(false);
    // The selector's own width, read once it is laid out, which the circle grows to.
    const [expandedWidth, setExpandedWidth] = useState(null);
    const [width] = useState(() => new Animated.Value(collapsedWidth));

    // A line that cannot change (its order on its way, out of stock) shows its count only.
    useEffect(() => {
        if (isDisabled) setIsExpanded(false);
    }, [isDisabled]);

    useEffect(() => {
        const animation = Animated.spring(width, {
            toValue: isExpanded && expandedWidth ? expandedWidth : collapsedWidth,
            ...springConfig(EXPRESSIVE_SPRINGS.fastSpatial),
            useNativeDriver: false,
        });
        animation.start();
        return () => animation.stop();
    }, [isExpanded, expandedWidth, collapsedWidth, width]);

    const expand = useCallback(() => {
        if (!isDisabled) setIsExpanded(true);
    }, [isDisabled]);
    const onPointerEnter = useCallback(
        ({ nativeEvent }) => {
            if (nativeEvent.pointerType !== 'touch') expand();
        },
        [expand]
    );
    const onPointerLeave = useCallback(({ nativeEvent }) => {
        if (nativeEvent.pointerType !== 'touch') setIsExpanded(false);
    }, []);

    const onAccessibilityAction = useCallback(
        ({ nativeEvent }) => {
            if (nativeEvent.actionName === 'increment' && canIncrease) onPress(count + 1);
            if (nativeEvent.actionName === 'decrement' && canDecrease) onPress(count - 1);
        },
        [canDecrease, canIncrease, count, onPress]
    );

    const fill = isDisabled ? colors.surfaceDisabled : colors.secondaryContainer;
    const content = isDisabled ? colors.onSurfaceDisabled : colors.onSecondaryContainer;

    return (
        <Pressable
            onPointerEnter={onPointerEnter}
            onPointerLeave={onPointerLeave}
            onPress={isExpanded ? undefined : expand}
            disabled={isDisabled}
            accessibilityRole="adjustable"
            accessibilityLabel={localized('quantity')}
            accessibilityValue={{ now: count, min: minQuantity, max: maxQuantity }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={onAccessibilityAction}
            style={[styles.target, { height: spacing.x12 }]}
            testID="cart-line-quantity"
        >
            <Animated.View
                style={[
                    styles.container,
                    { width, height: collapsedWidth, borderRadius: collapsedWidth / 2, backgroundColor: fill },
                ]}
            >
                {isExpanded ? (
                    // The selector at its own width, its end at the circle's, its 40 dp box on the circle's.
                    <View
                        style={[styles.selector, { top: (collapsedWidth - spacing.x12) / 2 }]}
                        onLayout={({ nativeEvent }) => setExpandedWidth(nativeEvent.layout.width)}
                    >
                        <QuantityButton
                            value={value}
                            minQuantity={minQuantity}
                            maxQuantity={maxQuantity}
                            isDisabled={isDisabled}
                            onPress={onPress}
                        />
                    </View>
                ) : (
                    // The count reads as the selector's (MD3 labelLarge, onSecondaryContainer).
                    <Text variant="labelLarge" style={{ color: content }}>
                        {count}
                    </Text>
                )}
            </Animated.View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    target: {
        justifyContent: 'center',
        alignItems: 'flex-end',
    },
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    selector: {
        position: 'absolute',
        right: 0,
    },
});

export default CartLineQuantityControl;
