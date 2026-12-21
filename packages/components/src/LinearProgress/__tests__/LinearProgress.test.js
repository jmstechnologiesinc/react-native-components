// LinearProgress: Paper's ProgressBar in a box of the MD3 indicator's height, so on the web (where the bar fills its
// parent) it never takes the height of the container it stands in.
import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { ProgressBar, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import LinearProgress from '../LinearProgress';

jest.useFakeTimers();

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    return tree;
};

// The view that holds the bar itself.
const boxOf = (tree) => tree.root.findByType(ProgressBar).parent;

describe('LinearProgress', () => {
    it("holds Paper's ProgressBar in a box of the indicator's height, with the bar's props", () => {
        const tree = render(<LinearProgress progress={0.25} accessibilityLabel="1 of 4" testID="progress" />);
        expect(boxOf(tree).props.style).toEqual([{ height: appTheme.spacing.x1 }, undefined]);
        const bar = tree.root.findByType(ProgressBar);
        expect(bar.props).toMatchObject({ progress: 0.25, accessibilityLabel: '1 of 4', testID: 'progress' });
        act(() => tree.unmount());
    });

    it('lays out the box, not the bar, with its style', () => {
        const margin = { marginTop: appTheme.spacing.x6 };
        const tree = render(<LinearProgress indeterminate style={margin} />);
        expect(boxOf(tree).props.style).toEqual([{ height: appTheme.spacing.x1 }, margin]);
        expect(tree.root.findByType(ProgressBar).props.style).toBeUndefined();
        act(() => tree.unmount());
    });

    // Owner, 2026-12-09: a hidden bar is no progress bar to a screen reader; shown, it is one.
    it('hides itself from assistive technology while it is not shown', () => {
        const hidden = render(<LinearProgress indeterminate visible={false} accessibilityLabel="Loading charges" />);
        expect(boxOf(hidden).props).toMatchObject({
            'aria-hidden': true,
            accessibilityElementsHidden: true,
            importantForAccessibility: 'no-hide-descendants',
        });
        act(() => hidden.unmount());

        const waiting = render(<LinearProgress indeterminate accessibilityLabel="Loading charges" />);
        // Within MD3's instant wait it is not drawn yet, and not announced.
        expect(boxOf(waiting).props['aria-hidden']).toBe(true);
        act(() => jest.runAllTimers());
        expect(boxOf(waiting).props).toMatchObject({ 'aria-hidden': false, importantForAccessibility: 'auto' });
        expect(waiting.root.findByType(ProgressBar).props.visible).toBe(true);
        act(() => waiting.unmount());
    });

    // daxir-qa #119: react-native-web 0.21 does not translate Paper's `accessibilityValue`; the ARIA props reach the
    // DOM, through the view Paper spreads its other props on.
    it('#119: a determinate bar carries its value (aria-valuemin 0, aria-valuemax 100, aria-valuenow its percent)', () => {
        const tree = render(<LinearProgress progress={0.114} accessibilityLabel="1 of 9" />);
        const view = tree.root.findByProps({ accessibilityRole: 'progressbar' });
        expect(view.props).toMatchObject({ 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 11 });
        // The same values Paper states for native.
        expect(view.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 11 });
        act(() => tree.unmount());

        const empty = render(<LinearProgress />);
        expect(empty.root.findByProps({ accessibilityRole: 'progressbar' }).props['aria-valuenow']).toBe(0);
        act(() => empty.unmount());
    });

    it('#119: an indeterminate one carries none', () => {
        const tree = render(<LinearProgress indeterminate />);
        act(() => jest.runAllTimers());
        const { props } = tree.root.findByProps({ accessibilityRole: 'progressbar' });
        expect(props).not.toHaveProperty('aria-valuenow');
        expect(props).not.toHaveProperty('aria-valuemin');
        expect(props).not.toHaveProperty('aria-valuemax');
        act(() => tree.unmount());
    });
});
