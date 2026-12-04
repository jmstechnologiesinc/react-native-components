import React from 'react';
import { View } from 'react-native';

import { FAB } from 'react-native-paper';

import SideNav from './SideNav';

// The rail's FAB sits centred above the destinations, as the console's «Next task» places its own.
const FAB_STYLE = { alignSelf: 'center' };

const menuItems = [
    {
        title: 'Item 1',
        icon: 'car',
    },
    {
        title: 'Deliveries',
        icon: 'bookmark-outline',
    },
    {
        title: 'Settings',
        icon: 'cog-outline',
    },
];

// The navigation stands at the leading edge of a window exactly the frame's height, as a rail does in an app (a row's
// child, stretched to the window's height), not at its content's height (layout audit Rev 6 §0, F-52).
const windowFrame = (Story) => (
    <View style={{ height: '100vh', flexDirection: 'row' }}>
        <Story />
    </View>
);

export default {
    title: 'packages/SideNav',
    parameters: { layout: 'fullscreen' },
    decorators: [windowFrame],
};

export const Collapsed = () => {
    return <SideNav menuItems={menuItems} />;
};

export const CollapsedSelected = () => {
    return <SideNav menuItems={menuItems} selectedIndex={1} />;
};

export const Expanded = () => {
    return <SideNav isExpanded menuItems={menuItems} />;
};

export const ExpandedSelected = () => {
    return <SideNav isExpanded menuItems={menuItems} selectedIndex={1} />;
};

export const CollapsedWithHeader = () => (
    <SideNav
        menuItems={menuItems.map((item, index) => ({ ...item, key: `item-${index}` }))}
        selectedKey="item-1"
        renderHeader={() => <FAB icon="plus" accessibilityLabel="New" onPress={() => {}} style={FAB_STYLE} />}
    />
);

// MD3 navigation rail: destinations evenly spaced under the header group, the container labelled as
// navigation, each destination with its own testID (and `aria-current="page"` on the web).
export const Rail = () => (
    <SideNav
        variant="rail"
        accessibilityRole="navigation"
        accessibilityLabel="Main"
        testID="rail"
        menuItems={menuItems.map((item, index) => ({ ...item, key: `item-${index}`, testID: `rail-item-${index}` }))}
        selectedKey="item-0"
        renderHeader={() => <FAB icon="plus" accessibilityLabel="New" onPress={() => {}} style={FAB_STYLE} />}
        onPress={() => {}}
    />
);
