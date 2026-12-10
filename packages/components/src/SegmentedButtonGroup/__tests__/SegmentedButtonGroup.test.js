import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider, SegmentedButtons } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import SegmentedButtonGroup from '../SegmentedButtonGroup';

// The group's width by window (owner, 2026-12-02): a compact window's group takes the whole width in equal shares;
// wider, MD3's row as wide as its content (Compose SingleChoiceSegmentedButtonRow), each segment its label's width.

const INITIAL_WINDOW = Dimensions.get('window');
const DATA = [
    { value: 'pickup', label: 'Pick up', subLabel: '0.3 mi' },
    { value: 'delivery', label: 'Delivery', subLabel: '0.3 mi · $4.99' },
];

const mounted = [];

const drawnAt = (width) => {
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height: 900 } });
    });
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <SegmentedButtonGroup data={DATA} value="pickup" onPress={() => {}} />
            </Provider>
        );
    });
    mounted.push(tree);
    return tree.root.findByType(SegmentedButtons).props;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
    });
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    });
});

// A way of getting the order the store does not offer stays in the group, disabled (owner, 2026-12-09: both ways
// always show), as MD3's disabled segment (Paper SegmentedButtons `buttons[].disabled`).
describe('SegmentedButtonGroup, a disabled option', () => {
    it('reaches its Paper segment disabled, the other enabled', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <SegmentedButtonGroup
                        data={[DATA[0], { ...DATA[1], disabled: true }]}
                        value="pickup"
                        onPress={() => {}}
                    />
                </Provider>
            );
        });
        mounted.push(tree);
        const { buttons } = tree.root.findByType(SegmentedButtons).props;
        expect(buttons.map((button) => [button.value, Boolean(button.disabled)])).toEqual([
            ['pickup', false],
            ['delivery', true],
        ]);
    });
});

describe('SegmentedButtonGroup', () => {
    it('takes the whole width in equal shares on a compact window', () => {
        const { style, buttons } = drawnAt(412);
        expect(style).toBeNull();
        buttons.forEach((button) => expect(StyleSheet.flatten(button.style)).toMatchObject({ flex: 1 }));
    });

    it('is as wide as its content from the leading edge on a wider window, never wider than its container', () => {
        const { style, buttons } = drawnAt(1440);
        expect(StyleSheet.flatten(style)).toEqual({ alignSelf: 'flex-start', maxWidth: '100%' });
        buttons.forEach((button) =>
            expect(StyleSheet.flatten(button.style)).toMatchObject({ flexShrink: 1, flexBasis: 'auto', minWidth: 0 })
        );
    });

    it("puts each option's terms in its own segment's label", () => {
        const { buttons } = drawnAt(1440);
        expect(buttons.map(({ label }) => label)).toEqual(['Pick up · 0.3 mi', 'Delivery · 0.3 mi · $4.99']);
    });
});
