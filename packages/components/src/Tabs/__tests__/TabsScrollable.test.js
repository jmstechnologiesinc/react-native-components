import React from 'react';
import { ScrollView, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { PaneSurfaceContext } from '../../Layout/Pane';
import { appTheme } from '../../Theme/appTheme';
import TabsScrollable from '../TabsScrollable';

const widthOf = (tree) => {
    const style = tree.root.findByType(ScrollView).props.style;
    return Object.assign({}, ...style.filter(Boolean)).width;
};

const render = () => {
    let tree;
    act(() => {
        tree = renderer.create(
            <TabsScrollable currentIndex={0}>
                <Text key="a">A</Text>
                <Text key="b">B</Text>
            </TabsScrollable>
        );
    });
    return tree;
};

describe('Tabs.Scrollable', () => {
    it('spans its container (a pane), never the window', () => {
        const tree = render();
        expect(widthOf(tree)).toBeUndefined();
        act(() => tree.unmount());
    });

    it('lets a host size the bar to its container', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <TabsScrollable style={{ width: '100%' }}>
                    <Text key="a">A</Text>
                </TabsScrollable>
            );
        });
        expect(widthOf(tree)).toBe('100%');
        act(() => tree.unmount());
    });

    it("takes its pane's color, and the theme's surface outside a pane", () => {
        const backgroundOf = (tree) =>
            Object.assign({}, ...tree.root.findByType(ScrollView).props.style.filter(Boolean)).backgroundColor;
        const outside = render();
        expect(backgroundOf(outside)).toBe(appTheme.colors.surface);
        act(() => outside.unmount());

        let inPane;
        act(() => {
            inPane = renderer.create(
                <PaneSurfaceContext.Provider value={appTheme.colors.surfaceContainerLowest}>
                    <TabsScrollable currentIndex={0}>
                        <Text key="a">A</Text>
                    </TabsScrollable>
                </PaneSurfaceContext.Provider>
            );
        });
        expect(backgroundOf(inPane)).toBe(appTheme.colors.surfaceContainerLowest);
        act(() => inPane.unmount());
    });

    it('centres the current tab against the width the bar was laid out at', () => {
        const tree = render();
        const instance = tree.root.findByType(TabsScrollable).instance;
        const layout = (width, x = 0) => ({ nativeEvent: { layout: { x, y: 0, width, height: 48 } } });

        instance.onScrollViewLayout(layout(300));
        instance.onTabsContainerLayout(layout(1000));
        instance.onTabsItemLayout(0)(layout(100, 0));
        instance.onTabsItemLayout(1)(layout(100, 500));
        act(() => {
            tree.update(
                <TabsScrollable currentIndex={1}>
                    <Text key="a">A</Text>
                    <Text key="b">B</Text>
                </TabsScrollable>
            );
        });

        // 500 - (300 - 100) / 2: the tab centred in a 300-wide bar, not a window-wide one.
        expect(instance.getScrollAmount()).toBe(400);
        act(() => tree.unmount());
    });
});
