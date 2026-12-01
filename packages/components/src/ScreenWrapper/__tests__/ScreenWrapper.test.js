import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { NO_PANE, PaneContext } from '../../Layout/PaneContext';
import { appTheme } from '../../Theme/appTheme';
import ScreenWrapper from '../ScreenWrapper';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0 }) }));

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
    it("paints the screen's background on its own, and in a pane that is the whole screen", () => {
        expect(backgroundOf(NO_PANE)).toBe(appTheme.colors.background);
        expect(backgroundOf({ ...NO_PANE, role: 'list', single: true, fullBleed: true })).toBe(
            appTheme.colors.background
        );
    });

    it('paints none inside a pane: its surface, or the window under a list beside its detail, shows', () => {
        expect(backgroundOf({ ...NO_PANE, role: 'list' })).toBeUndefined();
        expect(backgroundOf({ ...NO_PANE, role: 'detail' })).toBeUndefined();
    });
});
