import React, { useEffect, useMemo, useState } from 'react';

import color from 'color';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Badge, Icon, IconButton, List, Text, TouchableRipple } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isWeb } from '../accessibility';
import { paneMetrics } from '../Layout/metrics';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { EXPRESSIVE_SPRINGS, springConfig } from '../Theme/motion';
import { groupsOf } from './groups';
import { itemIconOf } from './itemIcon';

// An item opens a destination unless it is marked an `action` (logging out); the collapsed rail shows the
// destinations only.
const isDestination = (item) => !item.action;

/**
 * The opacity of an item's state layer, `onSecondaryContainer` drawn on the active indicator's shape, active or not
 * (m3.material.io navigation rail, md.comp.nav-rail.item.active.{hovered,focused,pressed}.state-layer.opacity; owner
 * R-1, 2026-12-01). One state shows at a time, pressed over focused over hovered.
 */
const STATE_LAYER_OPACITY = Object.freeze({ hovered: 0.08, focused: 0.1, pressed: 0.1 });

/**
 * The states an item's own layer shows, pressed over focused over hovered. Expanded, the item is Paper's Drawer.Item
 * effect (owner B, 2026-12-12): its TouchableRipple draws the hover and the press, and no focus (TouchableRipple.tsx:
 * its focused state «is not ready yet»), so the item's own layer shows the keyboard's focus alone.
 */
const SHOWN_STATES = Object.freeze({
    collapsed: Object.freeze(['pressed', 'focused', 'hovered']),
    expanded: Object.freeze(['focused']),
});

/**
 * The ripple of Paper's Drawer.Item, its content colour at 12 % (DrawerItem.tsx, react-native-paper 5.15.5), the
 * expanded item's press effect (owner B, 2026-12-12).
 */
const PAPER_DRAWER_ITEM_RIPPLE_ALPHA = 0.12;

/**
 * The active indicator's motion, Paper's MD3 BottomNavigation.Bar's, the app's navigation bar on a compact window
 * (owner B, 2026-12-12: no motion of the rail's own): a 150 ms timing (× the theme's animation scale) on React Native's
 * default easing, the pill scaled across from 40 % of its width, faded in over the first fifth of showing it and out
 * over the first fifth of hiding it, as Material Components for Android does (BottomNavigationBar.tsx,
 * react-native-paper 5.15.5: `animateToIndex`, `outlineScale`, `outlineOpacity`).
 */
const PAPER_BAR_INDICATOR = Object.freeze({ duration: 150, fromScale: 0.4, fadeShare: 0.2 });

// A label is never cut and never ends in an ellipsis: it stays on one line where it fits and breaks between words
// where it does not (m3.material.io navigation rail › Label text, owner 2026-12-12: MD3 over Paper's drawer items,
// which cut a collapsed label at two lines and an expanded one at one). No `numberOfLines`, then.

/**
 * Whether a focus is the keyboard's, the only one MD3's focus state shows. On the web a click focuses the button too,
 * before any press starts (the browser focuses on mousedown; react-native-web starts the press 50 ms later or on
 * release), so the focus event itself must tell: the browser marks a keyboard's focus `:focus-visible`, and
 * react-native-web's Pressable hands on the DOM focus event, its target the button. On native a touch does not move
 * focus, so every focus is the keyboard's.
 */
const isKeyboardFocus = (event) => !isWeb() || event.nativeEvent.target.matches(':focus-visible');

/** The state an item's own layer shows (one of SHOWN_STATES), from the pointer and the keyboard. */
const useInteractionState = (shownStates) => {
    const [state, setState] = useState({ hovered: false, focused: false, pressed: false });
    const set = (change) => setState((current) => ({ ...current, ...change }));
    const handlers = {
        onHoverIn: () => set({ hovered: true }),
        onHoverOut: () => set({ hovered: false }),
        onPressIn: () => set({ pressed: true }),
        onPressOut: () => set({ pressed: false }),
        onFocus: (event) => {
            if (isKeyboardFocus(event)) set({ focused: true });
        },
        onBlur: () => set({ focused: false }),
    };
    const shown = shownStates.find((name) => state[name]);
    return { handlers, opacity: shown ? STATE_LAYER_OPACITY[shown] : 0 };
};

/**
 * The badge of Paper's Drawer.CollapsedItem, in its fixed dp (DrawerCollapsedItem.tsx: badgeSize 8 for a dot, twice
 * that with a count, its container 20 from the icon's start and bottom), the badge SideNav's collapsed items show. The
 * rail has no badge token; MD3's own small badge is 6 (md.comp.badge.size), left to the owner.
 */
const PAPER_COLLAPSED_ITEM_BADGE = Object.freeze({ dotSize: 8, countSize: 16, offset: 20 });

/**
 * The menu button's box, Paper's IconButton at its default size (IconButton.tsx: a 24 icon in a container padded 8 on
 * every side, 40 across), which MD3's 48 dp touch target surrounds (m3 accessibility › touch targets; Compose's
 * IconButton: a 40 container in a 48 minimum interactive size). Paper's own 6 dp margin is replaced by the 4 that makes
 * the 48.
 */
const MENU_BUTTON = Object.freeze({ iconPadding: 8, container: 40, touchTarget: 48 });

/**
 * An item's badge, on its icon as Paper's Drawer.CollapsedItem places it: `true` a dot, a count or text the large
 * badge. Paper's Badge paints MD3's `error` with `onError` text (the rail's badge colours).
 */
const RailBadge = ({ badge }) => {
    if (badge === undefined || badge === null || badge === false) return null;
    const { dotSize, countSize, offset } = PAPER_COLLAPSED_ITEM_BADGE;
    return (
        <View style={[styles.badge, { left: offset, bottom: offset }]}>
            {badge === true ? <Badge size={dotSize} /> : <Badge size={countSize}>{badge}</Badge>}
        </View>
    );
};

/**
 * One item of the MD3 Expressive navigation rail (Paper has none): collapsed, its icon in the active indicator over
 * its label (NavigationRailVerticalItem); expanded, icon and label in a row inside the indicator
 * (NavigationRailHorizontalItem). Colours are the theme's roles the rail's colour tokens name: the active indicator
 * `secondaryContainer`, the active icon `onSecondaryContainer`, the active label `secondary` (owner R-2: the token's
 * value in both forms), the rest `onSurfaceVariant`. Collapsed, the whole item is pressable and its hover, focus and
 * pressed state layer is drawn on the indicator's shape; expanded, the indicator is the pressable, with Paper's
 * Drawer.Item effect (its TouchableRipple, clipped to the pill) and the item's own layer for the keyboard's focus.
 */
const RailItem = ({ item, active, expanded, rail, onPress }) => {
    const { colors, animation: themeAnimation } = useAppTheme();
    const { handlers, opacity } = useInteractionState(expanded ? SHOWN_STATES.expanded : SHOWN_STATES.collapsed);
    const iconColor = active ? colors.onSecondaryContainer : colors.onSurfaceVariant;
    const labelColor = active ? colors.secondary : colors.onSurfaceVariant;
    const indicatorHeight = expanded ? rail.expandedIndicatorHeight : rail.collapsedIndicatorHeight;
    const shape = { borderRadius: indicatorHeight / 2 };
    // The active indicator shows when the item is chosen and hides when another is, as Paper's navigation bar moves
    // its pill (PAPER_BAR_INDICATOR). Created once, on the first render (react.dev useState: avoiding recreating the
    // initial state).
    const [selection] = useState(() => new Animated.Value(active ? 1 : 0));
    useEffect(() => {
        const timing = Animated.timing(selection, {
            toValue: active ? 1 : 0,
            duration: PAPER_BAR_INDICATOR.duration * themeAnimation.scale,
            useNativeDriver: !isWeb(),
        });
        timing.start();
        return () => timing.stop();
    }, [active, selection, themeAnimation.scale]);
    const indicatorMotion = useMemo(() => {
        const { fromScale, fadeShare } = PAPER_BAR_INDICATOR;
        const fade = active
            ? { inputRange: [0, fadeShare, 1], outputRange: [0, 1, 1] }
            : { inputRange: [0, 1 - fadeShare, 1], outputRange: [0, 0, 1] };
        return {
            opacity: selection.interpolate({ ...fade, extrapolate: 'clamp' }),
            transform: [{ scaleX: selection.interpolate({ inputRange: [0, 1], outputRange: [fromScale, 1] }) }],
        };
    }, [active, selection]);
    const indicator = (
        <>
            <Animated.View
                testID={item.testID ? `${item.testID}-indicator` : undefined}
                style={[
                    StyleSheet.absoluteFill,
                    shape,
                    { backgroundColor: colors.secondaryContainer },
                    indicatorMotion,
                ]}
            />
            {opacity > 0 ? (
                <View
                    pointerEvents="none"
                    testID={item.testID ? `${item.testID}-state-layer` : undefined}
                    style={[StyleSheet.absoluteFill, shape, { backgroundColor: colors.onSecondaryContainer, opacity }]}
                />
            ) : null}
        </>
    );
    const icon = (
        <View>
            <Icon source={itemIconOf(item, active)} size={rail.iconSize} color={iconColor} />
            <RailBadge badge={item.badge} />
        </View>
    );
    const semantics = {
        accessibilityRole: 'button',
        accessibilityState: { selected: active },
        'aria-current': active ? 'page' : undefined,
        accessibilityLabel: item.accessibilityLabel ?? item.title,
        testID: item.testID,
    };
    if (expanded) {
        // The pill is the pressable, as Paper's Drawer.Item is its own pill (`borderless` clips the ripple to it), and
        // it stops at the rail's edge: a label longer than the room left breaks between words inside it.
        return (
            <View style={{ paddingStart: rail.itemHorizontalPadding }}>
                <TouchableRipple
                    borderless
                    onPress={onPress}
                    rippleColor={color(iconColor).alpha(PAPER_DRAWER_ITEM_RIPPLE_ALPHA).rgb().string()}
                    {...handlers}
                    {...semantics}
                    style={[styles.pill, shape]}
                >
                    {/* The pill is its content plus the indicator's space around it, 56 for one line, taller for a
                        label on two (WideNavigationRail ItemStartIconIndicatorVerticalPadding: (56 − 24) / 2). */}
                    <View
                        style={[
                            styles.row,
                            {
                                paddingVertical: (indicatorHeight - rail.iconSize) / 2,
                                paddingHorizontal: rail.indicatorHorizontalSpace,
                            },
                        ]}
                    >
                        {indicator}
                        {icon}
                        <Text
                            variant="labelLarge"
                            style={[styles.rowLabel, { marginStart: rail.expandedIconLabelSpace, color: labelColor }]}
                        >
                            {item.title}
                        </Text>
                    </View>
                </TouchableRipple>
            </View>
        );
    }
    return (
        <Pressable
            onPress={onPress}
            {...handlers}
            {...semantics}
            style={[styles.centered, { minHeight: rail.itemHeight, paddingVertical: rail.itemContainerVerticalSpace }]}
        >
            {/* The item's horizontal padding is around its indicator only: the label takes the item's whole width
                (Compose AnimatedMeasurePolicy measures it with the item's constraints, contentPadding placing the
                icon alone), so a label as wide as «Configuración» stays on one line. */}
            <View style={styles.centered}>
                <View
                    style={[
                        styles.indicator,
                        {
                            width: rail.collapsedIndicatorWidth,
                            height: indicatorHeight,
                            marginHorizontal: rail.itemHorizontalPadding,
                        },
                    ]}
                >
                    {indicator}
                    {icon}
                </View>
                <Text
                    variant="labelMedium"
                    style={[styles.columnLabel, { marginTop: rail.collapsedIconLabelSpace, color: labelColor }]}
                >
                    {item.title}
                </Text>
            </View>
        </Pressable>
    );
};

/**
 * The MD3 Expressive navigation rail (androidx WideNavigationRail, tokens in `paneMetrics().expressiveRail`): its menu
 * button at the top (`onToggle` expands or collapses it), then, collapsed, the destinations, evenly spaced; expanded,
 * every item, each labelled group under its section label (MD3's dividers are optional; the rail draws none). An item
 * `action: true` (logging out) acts instead of opening a destination and shows only when expanded. `isActive(item, index)`
 * marks the active destination; `onPress(item)` reports a press.
 *
 * The menu button of the rail on screen is a disclosure: its state is exposed (`aria-expanded`) beside the action its
 * label names. The modal rail's (`isModal`) closes the rail, and says so.
 *
 * The rail stands at the window's leading edge and clears the system bars there (WideNavigationRailDefaults
 * .windowInsets): it pads its top and bottom; its container (`useAdaptiveNavigation().railStyle`) pads the leading
 * edge, the one owner of that inset. It scrolls when it lists more than a short window holds (a phone on its side).
 */
const ExpressiveRail = ({
    isExpanded,
    isModal,
    menuItems,
    isActive,
    onPress,
    onToggle,
    renderHeader,
    containerProps,
}) => {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();
    const rail = paneMetrics(theme).expressiveRail;
    let toggleLabel = localized(isExpanded ? 'collapseMenu' : 'expandMenu');
    if (isModal) toggleLabel = localized('closeMenu');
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
    // The rail's own width, collapsed or expanded, moving between them on the Expressive scheme's default spatial
    // spring (WideNavigationRail: its width animated by `motionScheme.defaultSpatialSpec`), so its container, which
    // takes the rail's width (`useAdaptiveNavigation().railStyle`), and the content beside it follow. Created once, at
    // the first render's width, so a rail appears at its width without moving.
    const width = isExpanded ? rail.expandedWidth : rail.collapsedWidth;
    const [animatedWidth] = useState(() => new Animated.Value(width));
    useEffect(() => {
        // A layout property: React Native's native driver animates transforms and opacity only.
        const animation = Animated.spring(animatedWidth, {
            toValue: width,
            ...springConfig(EXPRESSIVE_SPRINGS.defaultSpatial),
            useNativeDriver: false,
        });
        animation.start();
        return () => animation.stop();
    }, [width, animatedWidth]);
    // The collapsed content keeps the collapsed rail's width while the rail moves, so its icons stay where they stand
    // in both forms (the expanded item's icon starts at the item's padding plus the indicator's, as the collapsed
    // indicator centres it) and only the labels move.
    const collapsedColumn = { width: rail.collapsedWidth };
    // The menu button lines up with the items' icons (androidx WideNavigationRail samples: the header's IconButton
    // padded 24 from the rail's start, its 40 container at 28, its icon at 36), its 48 touch target at the rail's top
    // space.
    const menuButtonMargin = (MENU_BUTTON.touchTarget - MENU_BUTTON.container) / 2;
    const menuButtonStyle = isExpanded
        ? {
              margin: menuButtonMargin,
              marginStart: rail.itemHorizontalPadding + rail.indicatorHorizontalSpace - MENU_BUTTON.iconPadding,
          }
        : { margin: menuButtonMargin };
    return (
        <Animated.View style={[styles.clip, { width: animatedWidth }]} testID="side-nav-rail">
            <ScrollView
                contentContainerStyle={{
                    paddingTop: insets.top + rail.topSpace,
                    paddingBottom: insets.bottom,
                }}
                showsVerticalScrollIndicator={false}
            >
                <View {...containerProps}>
                    <View
                        style={[
                            isExpanded ? styles.start : [styles.centered, collapsedColumn],
                            { marginBottom: rail.headerSpace },
                        ]}
                    >
                        <IconButton
                            icon={isExpanded ? 'menu-open' : 'menu'}
                            onPress={onToggle}
                            accessibilityLabel={toggleLabel}
                            aria-expanded={isModal ? undefined : isExpanded}
                            style={menuButtonStyle}
                            testID="side-nav-rail-toggle"
                        />
                        {renderHeader ? renderHeader() : null}
                    </View>
                    {groups.map((group, position) => (
                        <View
                            key={`group-${group.section ?? 'none'}-${position}`}
                            style={isExpanded ? null : [collapsedColumn, { gap: rail.itemVerticalSpace }]}
                        >
                            {group.section !== undefined ? (
                                <List.Subheader
                                    style={{
                                        paddingHorizontal: rail.itemHorizontalPadding + rail.indicatorHorizontalSpace,
                                        paddingTop: rail.sectionHeaderTopSpace,
                                        paddingBottom: rail.sectionHeaderBottomSpace,
                                    }}
                                >
                                    {group.section}
                                </List.Subheader>
                            ) : null}
                            {group.entries.map(renderItem)}
                        </View>
                    ))}
                </View>
            </ScrollView>
        </Animated.View>
    );
};

const styles = {
    // The rail's full height, what does not fit its moving width hidden (an expanded row's label as it opens).
    clip: {
        flex: 1,
        overflow: 'hidden',
    },
    centered: {
        alignItems: 'center',
    },
    start: {
        alignItems: 'flex-start',
    },
    // An expanded item's pill, as wide as its icon and label, never wider than the rail leaves it.
    pill: {
        alignSelf: 'flex-start',
        maxWidth: '100%',
    },
    // The pill's content: its icon and label in a row.
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    // The row's label gives way to the icon, so a long one breaks between words inside the pill.
    rowLabel: {
        flexShrink: 1,
    },
    // A collapsed item's label, centred under its icon, its lines too (Drawer.CollapsedItem).
    columnLabel: {
        textAlign: 'center',
    },
    indicator: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    badge: {
        position: 'absolute',
        zIndex: 2,
    },
};

export default ExpressiveRail;
