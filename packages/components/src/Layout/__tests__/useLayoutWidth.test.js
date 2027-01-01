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

    describe('born on a hidden screen (daxir-qa #502)', () => {
        // The browser's ResizeObserver, told by hand when the view's size changes.
        let observers;
        beforeEach(() => {
            observers = [];
            global.ResizeObserver = class {
                constructor(onResize) {
                    this.onResize = onResize;
                    this.isWatching = false;
                    observers.push(this);
                }

                observe() {
                    this.isWatching = true;
                }

                disconnect() {
                    this.isWatching = false;
                }
            };
        });
        afterEach(() => {
            delete global.ResizeObserver;
        });
        const resize = (width) => {
            laidOut = width;
            act(() => observers.filter(({ isWatching }) => isWatching).forEach(({ onResize }) => onResize()));
        };

        it('takes its own width when its screen is shown, and is not watched after that', () => {
            let tree;
            act(() => {
                tree = renderer.create(given(600), { createNodeMock });
            });
            expect(widths[widths.length - 1]).toBe(600);

            resize(0);
            expect(observers.some(({ isWatching }) => isWatching)).toBe(true);
            resize(160);
            expect(widths[widths.length - 1]).toBe(160);
            expect(observers.some(({ isWatching }) => isWatching)).toBe(false);
            act(() => tree.unmount());
        });

        it('a view measured at once is never watched; one that leaves while hidden is let go', () => {
            laidOut = 568;
            let tree;
            act(() => {
                tree = renderer.create(given(600), { createNodeMock });
            });
            expect(observers).toHaveLength(0);
            act(() => tree.unmount());

            laidOut = 0;
            act(() => {
                tree = renderer.create(given(600), { createNodeMock });
            });
            expect(observers).toHaveLength(1);
            act(() => tree.unmount());
            expect(observers[0].isWatching).toBe(false);
        });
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
