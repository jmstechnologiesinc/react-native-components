/**
 * The navigation pieces the app's mobile consumers render — CustomerApp's `drawerSideNav` and `InventoryManagerScreen`,
 * and this library's `StickySectionList` and `ChipList` — with the props they pass today.
 *
 * One definition for both sides of the comparison: `legacyTrees.capture.test.js` renders these cases from a source
 * into `legacyTrees.json`, and `legacyRendering.test.js` renders them from the current source and requires the same
 * trees. `load(file)` requires a module of the source being rendered.
 */
import React from 'react';
import { Text } from 'react-native';

const APP_MENU = [
    { title: 'Active', icon: 'receipt', value: 'ActiveOrderRootStack', badge: 3 },
    { title: 'History', icon: 'history', value: 'HistoryOrderRootStack' },
    { title: 'Settings', icon: 'cog-outline', value: 'SettingsRootStack' },
];

const CATALOG = [
    { id: 'a', title: 'Breakfast' },
    { id: 'b', title: 'Lunch' },
    { id: 'c', title: 'Dinner' },
];

const noop = () => {};

/** The cases that render tabs: their trees are compared without the tab semantics (`stripTabSemantics`). */
export const TAB_CASES = Object.freeze([
    'Tabs.Scrollable (InventoryManagerScreen)',
    'Tabs.Scrollable (StickySectionList)',
    'Tabs.Item without onPress',
]);

// What the tab semantics add to a native tree: `accessibilityRole` on the list and on each tab, and `selected` inside
// the tab's `accessibilityState` (which Pressable already filled with `disabled`).
const withoutTabSemantics = (props = {}) => {
    const { accessibilityRole, accessibilityState, ...rest } = props;
    if (!accessibilityState) {
        return rest;
    }
    const { selected, ...state } = accessibilityState;
    return Object.keys(state).length ? { ...rest, accessibilityState: state } : rest;
};

/**
 * A rendered tree (`toJSON()`) without the tab semantics, at every level.
 *
 * @param {object} node
 * @returns {object}
 */
export const stripTabSemantics = (node) => {
    if (!node || typeof node !== 'object') {
        return node;
    }
    return {
        ...node,
        props: withoutTabSemantics(node.props),
        children: node.children ? node.children.map(stripTabSemantics) : node.children,
    };
};

export const navigationCases = (load) => {
    const SideNav = () => load('SideNav/SideNav').default;
    const Tabs = () => load('Tabs/Tabs');
    const ChipList = () => load('ChipList/ChipList').default;
    return {
        'SideNav drawer, expanded (portrait)': () => {
            const Nav = SideNav();
            return <Nav isExpanded selectedIndex={0} menuItems={APP_MENU} onPress={noop} />;
        },
        'SideNav drawer, collapsed (landscape)': () => {
            const Nav = SideNav();
            return <Nav isExpanded={false} selectedIndex={1} menuItems={APP_MENU} onPress={noop} />;
        },
        'SideNav collapsed with a header': () => {
            const Nav = SideNav();
            return (
                <Nav
                    menuItems={APP_MENU.map((item) => ({ ...item, key: item.value }))}
                    selectedKey="HistoryOrderRootStack"
                    renderHeader={() => <Text>header</Text>}
                    onPress={noop}
                />
            );
        },
        'Tabs.Scrollable (InventoryManagerScreen)': () => {
            const { Scrollable, Item } = Tabs();
            return (
                <Scrollable>
                    {CATALOG.map((item, index) => (
                        <Item
                            key={`sticky-section-${item.id}`}
                            title={item.title}
                            isSelected={index === 1}
                            onPress={noop}
                        />
                    ))}
                </Scrollable>
            );
        },
        'Tabs.Scrollable (StickySectionList)': () => {
            const { Scrollable, Item } = Tabs();
            return (
                <Scrollable title="Menu" currentIndex={0}>
                    {CATALOG.map((item, index) => (
                        <Item
                            key={`sticky-section-${item.id}`}
                            title={item.title}
                            isSelected={index === 0}
                            style={{ backgroundColor: null }}
                            onPress={noop}
                        />
                    ))}
                </Scrollable>
            );
        },
        'Tabs.Item without onPress': () => {
            const { Item } = Tabs();
            return <Item title="Selected" isSelected />;
        },
        ChipList: () => {
            const Chips = ChipList();
            return <Chips options={['All', 'Open', 'Closed']} currentIndex={1} onPress={noop} />;
        },
    };
};
