import React from 'react';
import { StyleSheet, View } from 'react-native';

import { List, Text } from 'react-native-paper';

import { useListInsets, withLeadingInset } from '../List/listInsets';
import { listItemSizeStyle } from '../List/listItemSize';
import { useAppTheme } from '../Theme/appTheme';
import { iconSlot, nodeSlot } from './listSlots';
import { selectedRowProps } from './selectedRow';

/**
 * One row of a list: always a Paper `List.Item`, inside a `listitem` (use it inside a `View role="list"`
 * with an accessible name).
 *
 * - `onPress` makes it a `button` named `accessibilityLabel ?? title`. Without it the row is Paper's
 *   non-pressable item (on the web Paper renders its disabled press wrapper `aria-disabled`).
 * - `selected` paints `surfaceContainerHigh` and announces `aria-current` (selectedRowProps); its hover and
 *   selection are rounded only beside the window's margin (listInsets.js).
 * - `details` render under the description, inside the row (chips, say); `children` under the row,
 *   inside the same list item.
 * - `inset` (default true) adds the pane's horizontal padding; false aligns the row with a card's content.
 *   `rounded` draws the MD3 list-destination shape (inset by 12dp, fully rounded).
 *
 * @param {{title: string, description?: string, details?: React.ReactNode, icon?: string, iconColor?: string,
 *     trailing?: React.ReactNode, onPress?: () => void, selected?: boolean, accessibilityLabel?: string,
 *     inset?: boolean, rounded?: boolean, titleNumberOfLines?: number, descriptionNumberOfLines?: number,
 *     testID?: string, children?: React.ReactNode}} props
 */
const ListRow = ({
    title,
    description,
    details,
    icon,
    iconColor,
    trailing,
    onPress,
    selected = false,
    accessibilityLabel,
    inset = true,
    rounded = false,
    titleNumberOfLines,
    descriptionNumberOfLines,
    testID,
    children,
}) => {
    const { colors, roundness, spacing } = useAppTheme();
    const insets = useListInsets();
    const pressable = Boolean(onPress);
    const selectedProps = selectedRowProps(selected, colors);
    const detailed = details ? (
        <View>
            {description ? (
                <Text
                    variant="bodyMedium"
                    numberOfLines={descriptionNumberOfLines}
                    // Its supporting text, as the item's own, selected or not (selectedRow.js).
                    style={{ color: colors.onSurfaceVariant }}
                >
                    {description}
                </Text>
            ) : null}
            {details}
        </View>
    ) : null;

    return (
        <View role="listitem">
            <List.Item
                title={title}
                description={detailed ? nodeSlot(detailed) : description}
                titleNumberOfLines={titleNumberOfLines}
                descriptionNumberOfLines={descriptionNumberOfLines}
                onPress={onPress}
                role={pressable ? 'button' : undefined}
                aria-current={selectedProps['aria-current']}
                aria-label={pressable || accessibilityLabel ? accessibilityLabel ?? title : undefined}
                testID={testID}
                style={[
                    // MD3's container (56 or 72 at least, 8 above and below, listItemSize.js).
                    listItemSizeStyle(Boolean(description || details)),
                    inset ? { paddingLeft: spacing.x2, paddingRight: spacing.x4 } : styles.flush,
                    // Inside a Layout Body the body owns the side insets (listInsets.js).
                    insets.item,
                    selectedProps.style,
                    // The destination shape keeps its corner in every state.
                    rounded && { marginHorizontal: spacing.x3, borderRadius: roundness * 4 },
                ]}
                left={icon ? withLeadingInset(iconSlot(icon, iconColor), insets.leading) : undefined}
                right={trailing ? nodeSlot(<View style={styles.trailing}>{trailing}</View>) : undefined}
            />
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    flush: {
        paddingHorizontal: 0,
    },
    trailing: {
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
    },
});

export default ListRow;
