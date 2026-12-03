import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Text } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';

/**
 * Where the person is (WAI-ARIA breadcrumb): the path from the section to the current page, as a `navigation`
 * landmark named «Breadcrumb» holding an ordered list; every ancestor is a text button (MD3's link affordance,
 * `primary` on the theme's surface) and the last item is the current page — the top app bar's title, `titleLarge`
 * in `onSurface` — announced `aria-current="page"` and not pressable. Separators and plain ancestors sit in
 * `onSurfaceVariant`. Every colour, type role and space is the theme's. Placed before the main content, in the
 * top app bar. `items` are `{label, onPress?}`; an item without `onPress` is plain text.
 *
 * @param {{items: Array<{label: string, onPress?: () => void, testID?: string}>, accessibilityLabel?: string,
 *     style?: any, testID?: string}} props `accessibilityLabel` defaults to `global.breadcrumb`
 */
const Breadcrumbs = ({ items, accessibilityLabel, style, testID = 'breadcrumbs' }) => {
    const { colors, spacing } = useAppTheme();
    const last = items.length - 1;
    return (
        <View role="navigation" aria-label={accessibilityLabel ?? localized('global.breadcrumb')} testID={testID}>
            <View role="list" style={[styles.list, style]}>
                {items.map((item, index) => {
                    const current = index === last;
                    return (
                        <View key={`${index}:${item.label}`} role="listitem" style={styles.item}>
                            {index > 0 ? (
                                <Text
                                    variant="titleMedium"
                                    aria-hidden
                                    style={{ color: colors.onSurfaceVariant, marginHorizontal: spacing.x2 }}
                                >
                                    ›
                                </Text>
                            ) : null}
                            {item.onPress && !current ? (
                                <Button mode="text" compact onPress={item.onPress} testID={item.testID}>
                                    {item.label}
                                </Button>
                            ) : (
                                <Text
                                    variant={current ? 'titleLarge' : 'titleMedium'}
                                    numberOfLines={1}
                                    aria-current={current ? 'page' : undefined}
                                    style={{ color: current ? colors.onSurface : colors.onSurfaceVariant }}
                                    testID={item.testID}
                                >
                                    {item.label}
                                </Text>
                            )}
                        </View>
                    );
                })}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    list: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
    },
});

export default Breadcrumbs;
