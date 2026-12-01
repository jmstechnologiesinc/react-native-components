import React, { useEffect, useRef } from 'react';

import { Animated, StyleSheet, View } from 'react-native';

import { Icon, IconButton, List, Text, TouchableRipple } from 'react-native-paper';

import { isWeb } from '../accessibility';
import { paneMetrics } from '../Layout/metrics';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { EXPRESSIVE_SPRINGS, springConfig } from '../Theme/motion';
import { groupsOf } from './groups';

// An item opens a destination unless it is marked an `action` (logging out); the collapsed rail shows the
// destinations only.
const isDestination = (item) => !item.action;

/**
 * One item of the MD3 Expressive navigation rail (Paper has none): collapsed, its icon in the active indicator over
 * its label (NavigationRailVerticalItem); expanded, icon and label in a row inside the indicator
 * (NavigationRailHorizontalItem). Colours are the theme's roles the rail's colour tokens name: the active indicator
 * `secondaryContainer`, the active icon `onSecondaryContainer`, the active label `secondary`, the rest
 * `onSurfaceVariant`.
 */
const RailItem = ({ item, active, expanded, rail, onPress }) => {
    const { colors } = useAppTheme();
    const iconColor = active ? colors.onSecondaryContainer : colors.onSurfaceVariant;
    const labelColor = active ? colors.secondary : colors.onSurfaceVariant;
    const indicatorHeight = expanded ? rail.expandedIndicatorHeight : rail.collapsedIndicatorHeight;
    // The active indicator grows from the item's centre when it is chosen and shrinks back when another is, on the
    // Expressive scheme's default spatial spring (NavigationItem's animateIndicatorProgressAsState).
    const selection = useRef(new Animated.Value(active ? 1 : 0)).current;
    useEffect(() => {
        const animation = Animated.spring(selection, {
            toValue: active ? 1 : 0,
            ...springConfig(EXPRESSIVE_SPRINGS.defaultSpatial),
            useNativeDriver: !isWeb(),
        });
        animation.start();
        return () => animation.stop();
    }, [active, selection]);
    const indicator = (
        <Animated.View
            style={[
                StyleSheet.absoluteFill,
                {
                    borderRadius: indicatorHeight / 2,
                    backgroundColor: colors.secondaryContainer,
                    transform: [{ scaleX: selection }],
                },
            ]}
        />
    );
    return (
        <TouchableRipple
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            aria-current={active ? 'page' : undefined}
            accessibilityLabel={item.accessibilityLabel ?? item.title}
            testID={item.testID}
            style={
                expanded
                    ? { paddingStart: rail.itemHorizontalPadding }
                    : [styles.centered, { minHeight: rail.itemHeight, paddingHorizontal: rail.itemHorizontalPadding }]
            }
        >
            {expanded ? (
                <View
                    style={[styles.row, { height: indicatorHeight, paddingHorizontal: rail.indicatorHorizontalSpace }]}
                >
                    {indicator}
                    <Icon source={item.icon} size={rail.iconSize} color={iconColor} />
                    <Text
                        variant="labelLarge"
                        numberOfLines={1}
                        style={{ marginStart: rail.expandedIconLabelSpace, color: labelColor }}
                    >
                        {item.title}
                    </Text>
                </View>
            ) : (
                <View style={styles.centered}>
                    <View style={[styles.indicator, { width: rail.collapsedIndicatorWidth, height: indicatorHeight }]}>
                        {indicator}
                        <Icon source={item.icon} size={rail.iconSize} color={iconColor} />
                    </View>
                    <Text
                        variant="labelMedium"
                        numberOfLines={1}
                        style={{ marginTop: rail.collapsedIconLabelSpace, color: labelColor }}
                    >
                        {item.title}
                    </Text>
                </View>
            )}
        </TouchableRipple>
    );
};

/**
 * The MD3 Expressive navigation rail (androidx WideNavigationRail, tokens in `paneMetrics().expressiveRail`): its menu
 * button at the top (`onToggle` expands or collapses it), then, collapsed, the destinations, evenly spaced; expanded,
 * every item, each labelled group under its section label (MD3's dividers are optional; the rail draws none). An item
 * `action: true` (logging out) acts instead of opening a destination and shows only when expanded. `isActive(item, index)`
 * marks the active destination; `onPress(item)` reports a press.
 */
const ExpressiveRail = ({ isExpanded, menuItems, isActive, onPress, onToggle, renderHeader, containerProps }) => {
    const theme = useAppTheme();
    const rail = paneMetrics(theme).expressiveRail;
    const renderItem = ({ item: entry, index }) => (
        <RailItem
            key={entry.key ?? index}
            item={entry}
            active={isActive(entry, index)}
            expanded={isExpanded}
            rail={rail}
            onPress={() => onPress(entry)}
        />
    );
    const groups = isExpanded
        ? groupsOf(menuItems)
        : [{ entries: menuItems.map((entry, index) => ({ item: entry, index })).filter((e) => isDestination(e.item)) }];
    return (
        <View style={{ paddingTop: rail.topSpace }} {...containerProps}>
            <View style={[isExpanded ? styles.start : styles.centered, { marginBottom: rail.headerSpace }]}>
                <IconButton
                    icon={isExpanded ? 'menu-open' : 'menu'}
                    onPress={onToggle}
                    accessibilityLabel={localized(isExpanded ? 'collapseMenu' : 'expandMenu')}
                    style={isExpanded ? { marginStart: rail.itemHorizontalPadding } : null}
                    testID="side-nav-rail-toggle"
                />
                {renderHeader ? renderHeader() : null}
            </View>
            {groups.map((group, position) => (
                <View
                    key={`group-${group.section ?? 'none'}-${position}`}
                    style={isExpanded ? null : { gap: rail.itemVerticalSpace }}
                >
                    {group.section !== undefined ? (
                        <List.Subheader
                            style={{ paddingHorizontal: rail.itemHorizontalPadding + rail.indicatorHorizontalSpace }}
                        >
                            {group.section}
                        </List.Subheader>
                    ) : null}
                    {group.entries.map(renderItem)}
                </View>
            ))}
        </View>
    );
};

const styles = {
    centered: {
        alignItems: 'center',
    },
    start: {
        alignItems: 'flex-start',
    },
    // An expanded item's indicator holds its icon and label in a row, as wide as they are.
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
    },
    indicator: {
        alignItems: 'center',
        justifyContent: 'center',
    },
};

export default ExpressiveRail;
