import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { LayoutContext, NO_LAYOUT, useAvailableWidth } from '../../Layout/LayoutContext';
import { NO_PANE, PaneContext } from '../../Layout/PaneContext';
import { appTheme } from '../../Theme/appTheme';
import ScreenWrapper from '../ScreenWrapper';

const mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => mockInsets }));

// The colour of a screen's frame (owner, 2026-12-01): inside a pane the container owns it.
const backgroundOf = (pane) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <PaneContext.Provider value={pane}>
                <ScreenWrapper withScrollView={false} />
            </PaneContext.Provider>
        );
    });
    const { backgroundColor } = StyleSheet.flatten(tree.root.findByType('View').props.style);
    act(() => tree.unmount());
    return backgroundColor;
};

describe('ScreenWrapper', () => {
    it('paints the light single column on its own, and none in a pane that is the whole screen', () => {
        // Outside a layout a screen is one column: light (owner, 2026-12-03).
        expect(backgroundOf(NO_PANE)).toBe(appTheme.colors.surfaceContainerLowest);
        // The layout's light window shows under one column (owner, 2026-12-03).
        expect(backgroundOf({ ...NO_PANE, role: 'list', single: true, fullBleed: true })).toBeUndefined();
    });

    it("clears each side's own inset, never the left one on the right", () => {
        Object.assign(mockInsets, { left: 47, right: 21 });
        let tree;
        act(() => {
            tree = renderer.create(<ScreenWrapper withScrollView={false} />);
        });
        const { paddingLeft, paddingRight } = StyleSheet.flatten(tree.root.findByType('View').props.style);
        act(() => tree.unmount());
        Object.assign(mockInsets, { left: 0, right: 0 });
        expect({ paddingLeft, paddingRight }).toEqual({ paddingLeft: 47, paddingRight: 21 });
    });

    it('paints none inside a pane: its surface, or the window under a list beside its detail, shows', () => {
        expect(backgroundOf({ ...NO_PANE, role: 'list' })).toBeUndefined();
        expect(backgroundOf({ ...NO_PANE, role: 'detail' })).toBeUndefined();
    });

    it('gives its content the width it was given less the side insets it clears, before the first frame', () => {
        Object.assign(mockInsets, { left: 47, right: 21 });
        let given;
        const Probe = () => {
            given = useAvailableWidth();
            return null;
        };
        let tree;
        act(() => {
            tree = renderer.create(
                <LayoutContext.Provider value={{ ...NO_LAYOUT, width: 900 }}>
                    <ScreenWrapper withScrollView={false}>
                        <Probe />
                    </ScreenWrapper>
                </LayoutContext.Provider>
            );
        });
        act(() => tree.unmount());
        Object.assign(mockInsets, { left: 0, right: 0 });
        expect(given).toBe(900 - 47 - 21);
    });
});
