jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import color from 'color';
import { Animated, I18nManager, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Badge, Divider, Drawer, Icon, List, Provider, TouchableRipple } from 'react-native-paper';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import SideNav from '../SideNav';

jest.useFakeTimers();

beforeAll(() => setI18nConfig());

const MENU = [
    { key: 'queue', title: 'Queue', icon: 'inbox-outline' },
    { key: 'rules', title: 'Rules', icon: 'scale-balance' },
];

const mounted = [];

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
    jest.restoreAllMocks();
});

const containerOf = (tree, testID) => tree.root.find((node) => node.type === View && node.props.testID === testID);

const activeOf = (tree, Component) =>
    tree.root.findAll((node) => node.type === Component).map((node) => node.props.active);

describe('SideNav', () => {
    it.each([false, true])('gives every item a key (expanded: %s)', (isExpanded) => {
        const error = jest.spyOn(console, 'error').mockImplementation(() => {});
        render(<SideNav isExpanded={isExpanded} menuItems={MENU} onPress={() => {}} />);
        expect(error.mock.calls.filter(([message]) => String(message).includes('unique "key"'))).toEqual([]);
    });

    it('still selects by index, as before', () => {
        const tree = render(<SideNav menuItems={MENU} selectedIndex={1} onPress={() => {}} />);
        expect(activeOf(tree, Drawer.CollapsedItem)).toEqual([false, true]);
    });

    it('selects by key when given one', () => {
        const tree = render(
            <SideNav isExpanded menuItems={MENU} selectedIndex={1} selectedKey="queue" onPress={() => {}} />
        );
        expect(activeOf(tree, Drawer.Item)).toEqual([true, false]);
    });

    it('draws the header slot above the items', () => {
        const tree = render(<SideNav menuItems={MENU} renderHeader={() => <Text>fab</Text>} onPress={() => {}} />);
        expect(JSON.stringify(tree.toJSON())).toContain('fab');
    });

    it('reports the pressed item', () => {
        const onPress = jest.fn();
        const tree = render(<SideNav menuItems={MENU} onPress={onPress} />);
        act(() => tree.root.findAll((node) => node.type === Drawer.CollapsedItem)[1].props.onPress());
        expect(onPress).toHaveBeenCalledWith(MENU[1]);
    });

    it('keeps the drawer gap under the first collapsed item by default', () => {
        const tree = render(<SideNav menuItems={MENU} onPress={() => {}} />);
        const wrappers = tree.root.findAll((node) => node.type === Drawer.CollapsedItem).map((node) => node.parent);
        expect(wrappers[0].props.style).toEqual({ marginBottom: appTheme.spacing.x14 });
        expect(wrappers[1].props.style).toBeNull();
    });

    it('spaces every destination evenly as an MD3 rail', () => {
        const tree = render(<SideNav variant="rail" menuItems={MENU} onPress={() => {}} />);
        const wrappers = tree.root.findAll((node) => node.type === Drawer.CollapsedItem).map((node) => node.parent);
        expect(wrappers.map((wrapper) => wrapper.props.style)).toEqual([null, null]);
    });

    it('forwards testID and accessibilityLabel to each destination button', () => {
        const items = MENU.map((item) => ({
            ...item,
            testID: `rail-${item.key}`,
            accessibilityLabel: `${item.title}, 3 new`,
        }));
        const tree = render(<SideNav variant="rail" menuItems={items} selectedKey="rules" onPress={() => {}} />);
        const button = tree.root.findByProps({ testID: 'rail-rules', accessible: true });
        expect(button.props.accessibilityLabel).toBe('Rules, 3 new');
        expect(button.props.accessibilityRole).toBe('button');
        expect(button.props.accessibilityState).toMatchObject({ selected: true });
        expect(
            tree.root.findByProps({ testID: 'rail-queue', accessible: true }).props.accessibilityState
        ).toMatchObject({
            selected: false,
        });
    });

    describe('sections (MD3 groups)', () => {
        const GROUPED = [
            { key: 'queue', title: 'Queue', icon: 'inbox-outline', section: 'Work' },
            { key: 'partners', title: 'Partners', icon: 'account-box-outline', section: 'Partners' },
            { key: 'drivers', title: 'Drivers', icon: 'steering', section: 'Accounts' },
            { key: 'vendors', title: 'Vendors', icon: 'storefront-outline', section: 'Accounts' },
            { key: 'settings', title: 'Settings', icon: 'cog-outline' },
        ];

        it('titles each labelled group as a Drawer.Section when expanded, in order, without dividing the last', () => {
            const tree = render(<SideNav isExpanded menuItems={GROUPED} selectedKey="vendors" onPress={() => {}} />);
            const sections = tree.root.findAll((node) => node.type === Drawer.Section);
            expect(sections.map((node) => node.props.title)).toEqual(['Work', 'Partners', 'Accounts']);
            expect(sections.map((node) => node.props.showDivider)).toEqual([true, true, true]);
            // Every destination is still one Drawer.Item, in the given order, selected by key.
            expect(activeOf(tree, Drawer.Item)).toEqual([false, false, false, true, false]);
        });

        it('separates the groups with a divider when collapsed, keeping every index', () => {
            const tree = render(<SideNav variant="rail" menuItems={GROUPED} selectedIndex={2} onPress={() => {}} />);
            const dividers = tree.root.findAll((node) => node.type === Divider);
            // Work | Partners | Accounts | (no section): three dividers between four groups.
            expect(dividers).toHaveLength(3);
            expect(activeOf(tree, Drawer.CollapsedItem)).toEqual([false, false, true, false, false]);
        });

        it('draws no section and no divider when no item names one', () => {
            const tree = render(<SideNav isExpanded menuItems={MENU} onPress={() => {}} />);
            expect(tree.root.findAll((node) => node.type === Drawer.Section)).toHaveLength(0);
            expect(tree.root.findAll((node) => node.type === Divider)).toHaveLength(0);
        });
    });

    // CH-35 (N-8): native gets the landmark as RN's `role`; `accessibilityRole="navigation"` throws on Android.
    it('labels the container as navigation', () => {
        const tree = render(
            <SideNav
                accessibilityRole="navigation"
                accessibilityLabel="Console sections"
                testID="rail"
                menuItems={MENU}
                onPress={() => {}}
            />
        );
        const { props } = containerOf(tree, 'rail');
        expect(props).toMatchObject({ role: 'navigation', accessibilityLabel: 'Console sections' });
        expect(props.accessibilityRole).toBeUndefined();
    });

    // CH-35 (F-33): every variant is a named navigation landmark without the host asking.
    it.each(['drawer', 'rail', 'expressiveRail'])('is the main navigation landmark by default (%s)', (variant) => {
        const tree = render(
            <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <SideNav variant={variant} testID="nav" menuItems={MENU} onPress={() => {}} onToggle={() => {}} />
            </SafeAreaInsetsContext.Provider>
        );
        expect(containerOf(tree, 'nav').props).toMatchObject({ role: 'navigation', accessibilityLabel: 'Main' });
    });

    describe('on the web', () => {
        beforeEach(() => jest.replaceProperty(Platform, 'OS', 'web'));

        it('puts ARIA, not the deprecated props, on the container', () => {
            const tree = render(
                <SideNav
                    accessibilityRole="navigation"
                    accessibilityLabel="Main"
                    testID="rail"
                    menuItems={MENU}
                    onPress={() => {}}
                />
            );
            const { props } = containerOf(tree, 'rail');
            expect(props).toMatchObject({ role: 'navigation', 'aria-label': 'Main' });
            expect(props.accessibilityRole).toBeUndefined();
            expect(props.accessibilityLabel).toBeUndefined();
        });

        it('names the default landmark with ARIA', () => {
            const tree = render(<SideNav testID="rail" menuItems={MENU} onPress={() => {}} />);
            expect(containerOf(tree, 'rail').props).toMatchObject({ role: 'navigation', 'aria-label': 'Main' });
        });

        it.each([false, true])('marks the item wrappers for the aria-current sync (expanded: %s)', (isExpanded) => {
            const tree = render(<SideNav isExpanded={isExpanded} menuItems={MENU} onPress={() => {}} />);
            const marked = tree.root.findAll((node) => typeof node.type === 'string' && node.props.dataSet);
            expect(marked.map((node) => node.props.dataSet)).toEqual([{ sideNavItem: '0' }, { sideNavItem: '1' }]);
        });

        it('sets aria-current="page" on the selected destination button only, and moves it', () => {
            // react-native-web hands the ref the DOM node; this is the shape SideNav reads from it.
            const buttons = MENU.map(() => {
                const attributes = {};
                return {
                    attributes,
                    setAttribute: (name, value) => {
                        attributes[name] = value;
                    },
                    removeAttribute: (name) => {
                        delete attributes[name];
                    },
                };
            });
            const items = buttons.map((button, index) => ({
                getAttribute: (name) => (name === 'data-side-nav-item' ? String(index) : null),
                querySelector: (selector) => (selector === '[role="button"]' ? button : null),
            }));
            const sideNav = (selectedKey) => (
                <SideNav variant="rail" testID="rail" menuItems={MENU} selectedKey={selectedKey} onPress={() => {}} />
            );
            const rerender = (tree, selectedKey) =>
                act(() => tree.update(<Provider theme={appTheme}>{sideNav(selectedKey)}</Provider>));
            const current = () => buttons.map((button) => button.attributes['aria-current']);

            const tree = render(sideNav('rules'));
            // Under Jest the ref is RN's mocked View, not a DOM node: give it the DOM's query method.
            containerOf(tree, 'rail').instance.querySelectorAll = (selector) =>
                selector === '[data-side-nav-item]' ? items : [];

            rerender(tree, 'rules');
            expect(current()).toEqual([undefined, 'page']);

            rerender(tree, 'queue');
            expect(current()).toEqual(['page', undefined]);

            rerender(tree, null);
            expect(current()).toEqual([undefined, undefined]);
        });
    });

    // The MD3 Expressive navigation rail (androidx WideNavigationRail): its menu button expands and collapses it;
    // collapsed it shows the destinations, expanded every item, labelled groups under their section label.
    describe('the Expressive rail', () => {
        const ITEMS = [
            { key: 'home', title: 'Home', icon: 'home', testID: 'item-home' },
            { key: 'settings', title: 'Settings', icon: 'cog', testID: 'item-settings' },
            { key: 'role', title: 'Delivery', icon: 'food', section: 'Explore', testID: 'item-role' },
            { key: 'logOut', title: 'Log out', icon: 'power', action: true, testID: 'item-log-out' },
        ];
        const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };
        const rail = ({ insets = NO_INSETS, ...props }) => (
            <SafeAreaInsetsContext.Provider value={insets}>
                <SideNav
                    variant="expressiveRail"
                    menuItems={ITEMS}
                    selectedKey="settings"
                    onPress={() => {}}
                    onToggle={() => {}}
                    {...props}
                />
            </SafeAreaInsetsContext.Provider>
        );
        // An item is the outermost element its testID names that takes a press and a hover (React Native's Pressable).
        const isItem = (node) =>
            String(node.props.testID).startsWith('item-') &&
            typeof node.props.onPress === 'function' &&
            typeof node.props.onHoverIn === 'function';
        const items = (tree) => tree.root.findAll(isItem, { deep: false });
        const itemIdsOf = (tree) => items(tree).map((node) => node.props.testID);
        const toggleOf = (tree) => tree.root.find((node) => node.props.testID === 'side-nav-rail-toggle');
        const itemOf = (tree, testID) => items(tree).find((node) => node.props.testID === testID);
        const stateLayerOf = (tree, testID) => {
            const layers = tree.root.findAll(
                (node) => typeof node.type !== 'string' && node.props.testID === `${testID}-state-layer`
            );
            return layers.length ? StyleSheet.flatten(layers[0].props.style) : null;
        };

        it('shows every destination when collapsed, no action, and its menu button expands it', () => {
            const onToggle = jest.fn();
            const tree = render(rail({ isExpanded: false, onToggle }));
            expect(itemIdsOf(tree)).toEqual(['item-home', 'item-settings', 'item-role']);
            expect(toggleOf(tree).props.icon).toBe('menu');
            act(() => toggleOf(tree).props.onPress());
            expect(onToggle).toHaveBeenCalledTimes(1);
        });

        it('shows every item when expanded, a labelled group under its section label, and no divider', () => {
            const tree = render(rail({ isExpanded: true }));
            expect(itemIdsOf(tree)).toEqual(['item-home', 'item-settings', 'item-role', 'item-log-out']);
            expect(toggleOf(tree).props.icon).toBe('menu-open');
            expect(tree.root.findAllByType(List.Subheader).map((node) => node.props.children)).toEqual(['Explore']);
            expect(tree.root.findAllByType(Divider)).toHaveLength(0);
        });

        it('marks the active destination, and reports a press', () => {
            const onPress = jest.fn();
            const tree = render(rail({ isExpanded: true, onPress }));
            const item = (testID) => itemOf(tree, testID);
            expect(item('item-settings').props.accessibilityState).toEqual({ selected: true });
            expect(item('item-home').props.accessibilityState).toEqual({ selected: false });
            act(() => item('item-role').props.onPress());
            expect(onPress).toHaveBeenCalledWith(ITEMS[2]);
        });

        // R-1 (owner, 2026-12-01): onSecondaryContainer at 0.08 hovered, 0.10 focused and pressed, on the indicator.
        it('draws the hover, focus and pressed state layers on the indicator shape when collapsed', () => {
            const tree = render(rail({ isExpanded: false }));
            const item = () => itemOf(tree, 'item-home');
            const layer = () => stateLayerOf(tree, 'item-home');
            expect(layer()).toBeNull();

            act(() => item().props.onHoverIn());
            expect(layer()).toMatchObject({
                backgroundColor: appTheme.colors.onSecondaryContainer,
                opacity: 0.08,
                borderRadius: 16,
                position: 'absolute',
            });
            act(() => item().props.onPressIn());
            expect(layer().opacity).toBe(0.1);
            act(() => item().props.onPressOut());
            act(() => item().props.onHoverOut());
            expect(layer()).toBeNull();

            // On native a focus is the keyboard's.
            act(() => item().props.onFocus({ nativeEvent: {} }));
            expect(layer().opacity).toBe(0.1);
            act(() => item().props.onBlur());
            expect(layer()).toBeNull();
        });

        // Owner B, 2026-12-12: expanded, the pill is Paper's Drawer.Item effect, its TouchableRipple clipped to the
        // pill in the content colour at 12 %, which draws the hover and the press; the item's own layer shows the
        // keyboard's focus only.
        it("presses an expanded item with Paper's Drawer.Item ripple, its own layer for the focus only", () => {
            const tree = render(rail({ isExpanded: true }));
            const item = () => itemOf(tree, 'item-home');
            const layer = () => stateLayerOf(tree, 'item-home');
            expect(item().type).toBe(TouchableRipple);
            expect(item().props).toMatchObject({
                borderless: true,
                rippleColor: color(appTheme.colors.onSurfaceVariant).alpha(0.12).rgb().string(),
            });
            expect(StyleSheet.flatten(item().props.style)).toMatchObject({ borderRadius: 28, maxWidth: '100%' });
            expect(itemOf(tree, 'item-settings').props.rippleColor).toBe(
                color(appTheme.colors.onSecondaryContainer).alpha(0.12).rgb().string()
            );

            act(() => item().props.onHoverIn());
            act(() => item().props.onPressIn());
            expect(layer()).toBeNull();
            act(() => item().props.onPressOut());
            act(() => item().props.onHoverOut());

            act(() => item().props.onFocus({ nativeEvent: {} }));
            expect(layer()).toMatchObject({ opacity: 0.1, borderRadius: 28 });
            act(() => item().props.onBlur());
            expect(layer()).toBeNull();
        });

        // Owner B, 2026-12-12: the indicator moves as Paper's navigation bar moves its pill (BottomNavigationBar.tsx):
        // 150 ms, scaled across from 40 %, faded in over the first fifth of showing it, out over the first fifth of
        // hiding it.
        it.each([false, true])("moves the indicator as Paper's navigation bar does (expanded: %s)", (isExpanded) => {
            // The web's JS driver, whose values the test can read as they move (the native driver's move off the JS
            // thread).
            jest.replaceProperty(Platform, 'OS', 'web');
            const timing = jest.spyOn(Animated, 'timing');
            const tree = render(rail({ isExpanded }));
            const indicatorOf = (testID) =>
                StyleSheet.flatten(
                    tree.root.find(
                        (node) => typeof node.type !== 'string' && node.props.testID === `${testID}-indicator`
                    ).props.style
                );
            const motion = (testID) => {
                const { opacity, transform } = indicatorOf(testID);
                const scale = transform[0].scaleX;
                return { opacity: opacity.__getValue(), scaleX: scale.__getValue() };
            };
            expect(motion('item-settings')).toEqual({ opacity: 1, scaleX: 1 });
            expect(motion('item-home')).toEqual({ opacity: 0, scaleX: 0.4 });

            act(() => {
                tree.update(<Provider theme={appTheme}>{rail({ isExpanded, selectedKey: 'home' })}</Provider>);
            });
            expect(timing).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({ toValue: 1, duration: 150 })
            );
            expect(timing).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({ toValue: 0, duration: 150 })
            );
            act(() => jest.advanceTimersByTime(30));
            // On the way: the chosen pill fading in, the other fading out.
            expect(motion('item-home').opacity).toBeGreaterThan(0);
            expect(motion('item-settings').opacity).toBeLessThan(1);
            act(() => jest.advanceTimersByTime(500));
            expect(motion('item-home')).toEqual({ opacity: 1, scaleX: 1 });
            expect(motion('item-settings')).toEqual({ opacity: 0, scaleX: 0.4 });
        });

        // Owner, 2026-12-12 (MD3 over Paper's drawer items): a label is never cut nor ended in an ellipsis; it breaks
        // between words where it does not fit, centred when collapsed, inside the pill when expanded.
        it.each([
            [false, { textAlign: 'center' }],
            [true, { flexShrink: 1 }],
        ])('never cuts a label (expanded: %s)', (isExpanded, style) => {
            const tree = render(rail({ isExpanded }));
            const label = itemOf(tree, 'item-home').findAll(
                (node) => node.type === Text && node.props.children === 'Home'
            )[0];
            expect(label.props.numberOfLines).toBeUndefined();
            expect(StyleSheet.flatten(label.props.style)).toMatchObject(style);
        });

        // On the web a click focuses the button before its press starts (mousedown focuses; react-native-web starts
        // the press 50 ms later or on release): only a focus the browser marks :focus-visible (the keyboard's) shows.
        it("shows the web's keyboard focus, not the focus a click brings", () => {
            jest.replaceProperty(Platform, 'OS', 'web');
            const focusEvent = (focusVisible) => ({
                nativeEvent: { target: { matches: (selector) => selector === ':focus-visible' && focusVisible } },
            });
            const tree = render(rail({ isExpanded: false }));
            const item = () => itemOf(tree, 'item-home');
            const layer = () => stateLayerOf(tree, 'item-home');

            act(() => item().props.onFocus(focusEvent(false)));
            act(() => item().props.onPressIn());
            act(() => item().props.onPressOut());
            expect(layer()).toBeNull();
            act(() => item().props.onBlur());

            act(() => item().props.onFocus(focusEvent(true)));
            expect(layer().opacity).toBe(0.1);
            act(() => item().props.onBlur());
            expect(layer()).toBeNull();
        });

        // R-3 (owner, 2026-12-01): 6 above and below a collapsed item's content in its 64; a section header 12 / 8.
        it('spaces a collapsed item and a section header as the rail measurements', () => {
            const collapsed = render(rail({ isExpanded: false }));
            expect(StyleSheet.flatten(itemOf(collapsed, 'item-home').props.style)).toMatchObject({
                minHeight: 64,
                paddingVertical: 6,
            });
            // The item's 20 is around its indicator alone; its label takes the item's width (owner, 2026-12-12).
            const indicatorBox = itemOf(collapsed, 'item-home').findAll(
                (node) => node.type === View && StyleSheet.flatten(node.props.style)?.width === 56
            )[0];
            expect(StyleSheet.flatten(indicatorBox.props.style)).toMatchObject({ height: 32, marginHorizontal: 20 });
            const expanded = render(rail({ isExpanded: true }));
            expect(StyleSheet.flatten(expanded.root.findByType(List.Subheader).props.style)).toMatchObject({
                paddingHorizontal: 36,
                paddingTop: 12,
                paddingBottom: 8,
            });
            // The pill is its content plus 16 around it, 56 for one line and taller for two (WideNavigationRail
            // ItemStartIconIndicatorVerticalPadding; owner, 2026-12-12).
            const pillContent = itemOf(expanded, 'item-home').props.children;
            expect(StyleSheet.flatten(pillContent.props.style)).toMatchObject({
                paddingVertical: 16,
                paddingHorizontal: 16,
            });
            expect(StyleSheet.flatten(pillContent.props.style).height).toBeUndefined();
        });

        // CH-46 (F-35): the leading edge's inset has one owner, the container (useAdaptiveNavigation().railStyle).
        it('pads itself clear of the system bars at the top and the bottom only', () => {
            const insets = { top: 24, right: 21, bottom: 34, left: 47 };
            const paddingOf = (tree) => tree.root.findByType(ScrollView).props.contentContainerStyle;
            expect(paddingOf(render(rail({ insets })))).toEqual({ paddingTop: 68, paddingBottom: 34 });
            jest.spyOn(I18nManager, 'getConstants').mockReturnValue({ isRTL: true });
            expect(paddingOf(render(rail({ insets })))).toEqual({ paddingTop: 68, paddingBottom: 34 });
        });

        // CH-36 (F-34): the rail on screen's menu button exposes its state; the modal rail's closes it, and says so.
        it('exposes the menu button state on screen, and names the modal one for closing', () => {
            const collapsed = toggleOf(render(rail({ isExpanded: false }))).props;
            expect(collapsed).toMatchObject({ accessibilityLabel: 'Expand menu', 'aria-expanded': false });
            const expanded = toggleOf(render(rail({ isExpanded: true }))).props;
            expect(expanded).toMatchObject({ accessibilityLabel: 'Collapse menu', 'aria-expanded': true });
            const modal = toggleOf(render(rail({ isExpanded: true, isModal: true }))).props;
            expect(modal.accessibilityLabel).toBe('Close menu');
            expect(modal['aria-expanded']).toBeUndefined();
        });

        // Owner, 2026-12-06: the menu button's 48 touch target at the rail's top space, its icon lined up with the
        // items' icons at 36 (androidx WideNavigationRail samples), instead of Paper's 6 dp margin.
        it("lines the menu button's icon up with the items' icons, in both forms", () => {
            const styleOf = (isExpanded) => StyleSheet.flatten(toggleOf(render(rail({ isExpanded }))).props.style);
            expect(styleOf(true)).toEqual({ margin: 4, marginStart: 28 });
            expect(styleOf(false)).toEqual({ margin: 4 });
        });

        // Owner, 2026-12-06: the rail moves between its widths on the Expressive default spatial spring
        // (WideNavigationRail), instead of jumping.
        it('moves between its widths on a spring, and appears at its width', () => {
            const widthOf = (tree) =>
                StyleSheet.flatten(
                    tree.root.find((node) => typeof node.type === 'string' && node.props.testID === 'side-nav-rail')
                        .props.style
                ).width;
            const tree = render(rail({ isExpanded: true }));
            expect(widthOf(tree)).toBe(220);
            act(() => {
                tree.update(<Provider theme={appTheme}>{rail({ isExpanded: false })}</Provider>);
            });
            act(() => jest.advanceTimersByTime(48));
            expect(widthOf(tree)).toBeLessThan(220);
            expect(widthOf(tree)).toBeGreaterThan(96);
            act(() => jest.advanceTimersByTime(2000));
            expect(widthOf(tree)).toBe(96);
        });

        // MD3 navigation rail › Icons: the active destination's icon is filled, the others outlined (owner, 2026-12-12).
        it.each([false, true])('fills the active destination icon only (expanded: %s)', (isExpanded) => {
            const paired = [
                { key: 'orders', title: 'Orders', icon: 'clipboard-text-outline', focusedIcon: 'clipboard-text' },
                { key: 'settings', title: 'Settings', icon: 'cog-outline', focusedIcon: 'cog' },
                { key: 'rules', title: 'Rules', icon: 'scale-balance' },
            ];
            const sources = (selectedKey) =>
                render(rail({ isExpanded, menuItems: paired, selectedKey }))
                    .root.findAll((node) => node.type === Icon)
                    .map((node) => node.props.source)
                    .filter((source) => !['menu', 'menu-open'].includes(source));
            expect(sources('settings')).toEqual(['clipboard-text-outline', 'cog', 'scale-balance']);
            expect(sources('rules')).toEqual(['clipboard-text-outline', 'cog-outline', 'scale-balance']);
        });

        it("badges an item's icon as Paper's collapsed drawer item does: a dot, or a count", () => {
            const badged = [
                { key: 'orders', title: 'Orders', icon: 'receipt', badge: 3 },
                { key: 'inbox', title: 'Inbox', icon: 'inbox', badge: true },
                { key: 'home', title: 'Home', icon: 'home', badge: null },
            ];
            const tree = render(rail({ isExpanded: false, menuItems: badged }));
            const badges = tree.root.findAllByType(Badge);
            expect(badges.map((node) => [node.props.size, node.props.children])).toEqual([
                [16, 3],
                [8, undefined],
            ]);
            expect(StyleSheet.flatten(badges[0].parent.props.style)).toMatchObject({
                position: 'absolute',
                left: 20,
                bottom: 20,
            });
        });
    });
});
