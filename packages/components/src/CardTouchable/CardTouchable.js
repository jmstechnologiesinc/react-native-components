import React from 'react';
import { StyleSheet, View } from 'react-native';

import { TouchableRipple } from 'react-native-paper';

import { accessibilityProps } from '../accessibility';

/**
 * A card's content as one touch target with MD3's card states (material-web tokens v0_192, md.comp.filled-card):
 * - hover, focus and pressed: an `onSurface` state layer, which Paper's `Card` (a bare Pressable) does not draw. Paper's
 *   `TouchableRipple` is that layer as Paper builds it (the hover tint on the web, the ripple on Android, the highlight
 *   on iOS), the one its List.Item rows use and DocumentCovers presses its covers with;
 * - disabled: the content at 0.38 (`disabled-container-opacity`), so a card that cannot be opened reads as such.
 *
 * The card keeps its own shape and fill (Paper's `Card`, no `onPress`); `radius` clips the layer to its corners.
 *
 * @param {{onPress?: () => void, disabled?: boolean, selected?: boolean, label: string, radius: number,
 *     fill?: boolean, contentStyle?: any, testID?: string, children: React.ReactNode}} props `label` the card's
 *     accessible name; `selected` its selection, announced only when it can be pressed; `fill` for a card of a fixed
 *     shape (an aspect ratio) taller than its content: the target fills it (the card's `contentStyle` `flex: 1` too)
 */
const CardTouchable = ({
    onPress,
    disabled = false,
    selected,
    label,
    radius,
    fill,
    contentStyle,
    testID,
    children,
}) => (
    <TouchableRipple
        onPress={onPress}
        disabled={disabled}
        borderless
        style={[{ borderRadius: radius }, fill ? styles.fill : null]}
        testID={testID}
        {...accessibilityProps({
            role: onPress ? 'button' : undefined,
            label,
            selected: onPress ? selected : undefined,
            disabled,
        })}
    >
        <View style={[fill ? styles.fill : null, contentStyle, disabled ? styles.disabled : null]}>{children}</View>
    </TouchableRipple>
);

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
    disabled: {
        opacity: 0.38,
    },
});

export default CardTouchable;
