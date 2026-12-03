import React from 'react';
import { Dimensions } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import { useLandingLayout } from '../landingLayout';

// Characterization (C3): the page geometry useLandingLayout gives on each side of every MD3 breakpoint. The theme's
// tokens are scaled under jest, so every size is read from the theme.

const INITIAL_WINDOW = Dimensions.get('window');
const { spacing } = appTheme;

const setWindow = (width) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height: 1000 } });
    });

const mounted = [];

const probe = () => {
    const seen = {};
    const Probe = () => {
        Object.assign(seen, useLandingLayout());
        return null;
    };
    act(() => {
        mounted.push(
            renderer.create(
                <Provider theme={appTheme}>
                    <Probe />
                </Provider>
            )
        );
    });
    return seen;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
    });
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    });
});

// [width, gutter, sectionGap, heroTop]; heroTop is the window's MD3 margin, exact dp (owner, 2026-11-30).
const CASES = [
    [599, spacing.x4, spacing.x12, 16],
    [600, spacing.x4, spacing.x12, 24],
    [839, spacing.x4, spacing.x12, 24],
    [840, spacing.x6, spacing.x16, 24],
    [1199, spacing.x6, spacing.x16, 24],
    [1200, spacing.x6, spacing.x16, 24],
    [1599, spacing.x6, spacing.x16, 24],
    [1600, spacing.x6, spacing.x16, 24],
];

describe('useLandingLayout', () => {
    it.each(CASES)(
        'at %i: gutter %d, sectionGap %d, heroTop %d (the frame and the panes are Layout’s)',
        (width, gutter, sectionGap, heroTop) => {
            setWindow(width);
            const layout = probe();

            // The margins, the side-by-side decision and the form's width are Layout's (Body, Panes), not the page's.
            ['sideBySide', 'margin', 'inset', 'heroFormMaxWidth'].forEach((name) =>
                expect(layout).not.toHaveProperty(name)
            );
            expect(layout.gutter).toBe(gutter);
            expect(layout.sectionGap).toBe(sectionGap);
            expect(layout.heroTop).toBe(heroTop);
            // Layout's spacer: MD3's exact 24 dp, never scaled (audit 2026-11-29).
            expect(layout.columnGap).toBe(24);
            expect(layout.textWidth).toBe(spacing.x20 * 8);
        }
    );
});
