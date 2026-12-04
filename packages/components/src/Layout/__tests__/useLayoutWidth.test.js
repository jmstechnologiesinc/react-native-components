import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { LayoutContext, NO_LAYOUT } from '../LayoutContext';
import { useLayoutWidth } from '../useLayoutWidth';

// A view's width read before the first paint, inside padding its parents do not hand down (a card's own).

const widths = [];
// A host view, so the renderer's node mock stands for the laid-out view (`getBoundingClientRect`, as on the web and on
// React Native's New Architecture).
const Measured = () => {
    const [ref, width] = useLayoutWidth();
    widths.push(width);
    return React.createElement('View', { ref });
};

let laidOut = 0;
const createNodeMock = () => ({ getBoundingClientRect: () => ({ width: laidOut }) });
const given = (width) => (
    <LayoutContext.Provider value={{ ...NO_LAYOUT, width }}>
        <Measured />
    </LayoutContext.Provider>
);

afterEach(() => {
    widths.length = 0;
    laidOut = 0;
});

describe('useLayoutWidth', () => {
    it('reads the laid-out width before the first paint: the render the screen shows is already at it', () => {
        laidOut = 568;
        let tree;
        act(() => {
            tree = renderer.create(given(600), { createNodeMock });
        });
        // The first render guesses the parents' width; the layout effect measures and renders again before paint.
        expect(widths).toEqual([600, 568]);
        act(() => tree.unmount());
    });

    it('measures again when its parents give a new width, never at the same one', () => {
        laidOut = 568;
        let tree;
        act(() => {
            tree = renderer.create(given(600), { createNodeMock });
        });
        // Hidden under another screen (display: none, 0 wide on the web): a render at the same width keeps it.
        laidOut = 0;
        act(() => tree.update(given(600)));
        expect(widths[widths.length - 1]).toBe(568);

        laidOut = 868;
        act(() => tree.update(given(900)));
        expect(widths[widths.length - 1]).toBe(868);
        act(() => tree.unmount());
    });

    it('follows a new width from its parents while hidden, less the padding it measured (F-24)', () => {
        laidOut = 568;
        let tree;
        act(() => {
            tree = renderer.create(given(600), { createNodeMock });
        });
        // Hidden under another screen (0 wide on the web) when the window is resized: nothing to measure.
        laidOut = 0;
        act(() => tree.update(given(900)));
        expect(widths[widths.length - 1]).toBe(900 - 32);
        act(() => tree.unmount());
    });

    it("takes its parents' width where nothing is laid out", () => {
        let tree;
        act(() => {
            tree = renderer.create(given(600));
        });
        expect(widths[widths.length - 1]).toBe(600);
        act(() => tree.unmount());
    });
});
