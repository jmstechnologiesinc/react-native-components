import React, { useEffect, useRef } from 'react';

import { View } from 'react-native';

import { Divider, Drawer } from 'react-native-paper';

import { accessibilityProps, isWeb } from '../accessibility';
import { localized } from '../Localization/Localization';
import { appTheme } from '../Theme/appTheme';
import ExpressiveRail from './ExpressiveRail';
import { groupsOf } from './groups';
import { itemIconOf } from './itemIcon';

export const SIDE_NAV_VARIANTS = Object.freeze({ drawer: 'drawer', rail: 'rail', expressiveRail: 'expressiveRail' });

// The button of each destination lives inside Paper's Drawer item, which accepts no `aria-*` for it, and
// react-native-web drops the `accessibilityState.selected` Paper does set. On the web the selected
// destination's button is marked `aria-current="page"` on the DOM after each render; the items are found
// by the `data-side-nav-item` attribute SideNav puts on their wrappers (web only), so a header's buttons
// are never touched.
const syncAriaCurrent = (root, activeIndex) => {
    if (!root?.querySelectorAll) {
        return;
    }
    root.querySelectorAll('[data-side-nav-item]').forEach((item) => {
        const button = item.querySelector('[role="button"]');
        if (!button) {
            return;
        }
        if (Number(item.getAttribute('data-side-nav-item')) === activeIndex) {
            button.setAttribute('aria-current', 'page');
        } else {
            button.removeAttribute('aria-current');
        }
    });
};

/**
 * `menuItems`: `[{ key?, title, icon, focusedIcon?, badge?, section?, testID?, accessibilityLabel? }]`. An item is
 * active when its `key` equals `selectedKey`, or — without `selectedKey` — when its index equals `selectedIndex`.
 * `focusedIcon` is the filled icon the active item shows, `icon` the outlined one the others show (itemIcon.js).
 * `renderHeader` draws above the items (a FAB, say).
 *
 * `section` groups destinations the MD3 way: consecutive items with the same section label are one group.
 * Expanded, each group with a label is a `Drawer.Section` titled by it; collapsed, a `Divider` separates
 * the groups (the rail shows no titles). Items without a section are drawn as before.
 *
 * `variant`: `'drawer'` (default) keeps the app drawer's layout, where the first destination stands apart
 * from the rest (a 56dp gap under it); `'rail'` is the MD3 navigation rail, every destination evenly
 * spaced (Paper's 12dp) under the header group; `'expressiveRail'` is the MD3 Expressive navigation rail
 * (ExpressiveRail): collapsed with the destinations, expanded with every item (`action` items too), its menu button calling
 * `onToggle`; `isModal` when it is the modal rail, whose menu button closes it.
 *
 * The container is the app's navigation landmark (APG landmarks, ARIA 1.2 `navigation`): by default named «Main»
 * (`global.mainNavigation`); `accessibilityLabel` names it otherwise, as a page with more than one navigation
 * landmark needs. `accessibilityRole` replaces the role, `testID` goes on the container too.
 */
const SideNav = ({
    isExpanded,
    menuItems = [],
    selectedIndex,
    selectedKey,
    onPress,
    onToggle,
    renderHeader,
    variant = SIDE_NAV_VARIANTS.drawer,
    isModal = false,
    accessibilityRole = 'navigation',
    accessibilityLabel = localized('global.mainNavigation'),
    testID,
}) => {
    const rootRef = useRef(null);
    const isActive = (item, index) => (selectedKey !== undefined ? item.key === selectedKey : selectedIndex === index);
    const activeIndex = menuItems.findIndex(isActive);
    const web = isWeb();
    const groups = groupsOf(menuItems);
    const grouped = groups.some((group) => group.section !== undefined);

    useEffect(() => {
        if (web) {
            syncAriaCurrent(rootRef.current, activeIndex);
        }
    });

    const itemProps = (item, index) => ({
        ...(item.testID !== undefined && { testID: item.testID }),
        ...(item.accessibilityLabel !== undefined && { accessibilityLabel: item.accessibilityLabel }),
        ...(web && { dataSet: { sideNavItem: String(index) } }),
    });

    const containerProps = {
        ...accessibilityProps({ role: accessibilityRole, label: accessibilityLabel }),
        ...(testID !== undefined && { testID }),
    };

    if (variant === SIDE_NAV_VARIANTS.expressiveRail) {
        return (
            <ExpressiveRail
                isExpanded={isExpanded}
                isModal={isModal}
                menuItems={menuItems}
                isActive={isActive}
                onPress={onPress}
                onToggle={onToggle}
                renderHeader={renderHeader}
                containerProps={containerProps}
            />
        );
    }

    const expandedItem = (item, index) => (
        <Drawer.Item
            key={item.key ?? index}
            label={item.title}
            icon={itemIconOf(item, isActive(item, index))}
            active={isActive(item, index)}
            onPress={() => onPress(item)}
            {...itemProps(item, index)}
        />
    );

    const collapsedItem = (item, index) => {
        const { dataSet, ...collapsedItemProps } = itemProps(item, index);
        return (
            <View
                key={item.key ?? index}
                style={index === 0 && variant !== SIDE_NAV_VARIANTS.rail ? styles.destinationItemHeight : null}
                {...(dataSet && { dataSet })}
            >
                <Drawer.CollapsedItem
                    label={item.title}
                    focusedIcon={itemIconOf(item, true)}
                    unfocusedIcon={item.icon}
                    badge={item.badge}
                    active={isActive(item, index)}
                    onPress={() => onPress(item)}
                    {...collapsedItemProps}
                />
            </View>
        );
    };

    const expandedGroups = () =>
        groups.map((group, position) =>
            group.section === undefined ? (
                group.entries.map(({ item, index }) => expandedItem(item, index))
            ) : (
                <Drawer.Section
                    key={`section-${group.section}-${position}`}
                    title={group.section}
                    showDivider={position < groups.length - 1}
                >
                    {group.entries.map(({ item, index }) => expandedItem(item, index))}
                </Drawer.Section>
            )
        );

    const collapsedGroups = () =>
        groups.map((group, position) => (
            <React.Fragment key={`group-${group.section ?? 'none'}-${position}`}>
                {position > 0 ? <Divider style={styles.groupDivider} /> : null}
                {group.entries.map(({ item, index }) => collapsedItem(item, index))}
            </React.Fragment>
        ));

    let items;
    if (grouped) {
        items = isExpanded ? expandedGroups() : collapsedGroups();
    } else {
        items = isExpanded
            ? menuItems.map((item, index) => expandedItem(item, index))
            : menuItems.map((item, index) => collapsedItem(item, index));
    }

    return (
        <View ref={rootRef} style={{ paddingTop: appTheme.spacing.x8 }} {...containerProps}>
            {renderHeader ? renderHeader() : null}
            {items}
        </View>
    );
};

const styles = {
    // The app's collapsed drawer sets its first destination apart from the rest; an MD3 rail does not.
    destinationItemHeight: {
        marginBottom: appTheme.spacing.x14,
    },
    // A group divider in the rail is the MD3 full-width one, with the rail's own spacing around it.
    groupDivider: {
        marginVertical: appTheme.spacing.x2,
    },
    centerAligned: {
        paddingTop: appTheme.spacing.x4,
        flex: 1,
        justifyContent: 'center',
    },
};

export default SideNav;
