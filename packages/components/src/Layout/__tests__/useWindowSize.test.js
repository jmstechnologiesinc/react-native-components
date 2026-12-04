import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import { HEIGHT_CLASS, SIZE_CLASS, usePaneMetrics } from '../metrics';
import { useWindowSize, useWindowWidth } from '../useWindowSize';
import { useHeightClass, useSizeClass, useWindowSizeClass } from '../useWindowSizeClass';
import { restoreWindow, setWindow } from './__fixtures__/window';

// The window's readers render only when what they read changes (F-02): a reader of the width, of a class or of the
// pane metrics is left alone by a height-only change and by a resize within its class.

const READERS = {
    size: useWindowSize,
    width: useWindowWidth,
    sizeClass: useSizeClass,
    heightClass: useHeightClass,
    paneMetrics: usePaneMetrics,
    windowSizeClass: useWindowSizeClass,
};

const renders = {};
const latest = {};
const Reader = ({ name }) => {
    renders[name] = (renders[name] ?? 0) + 1;
    latest[name] = READERS[name]();
    return null;
};

let tree = null;

/** Mounts every reader in a window `width` × `height`, then counts only the renders that follow. */
const mountAt = (width, height) => {
    setWindow(width, height);
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                {Object.keys(READERS).map((name) => (
                    <Reader key={name} name={name} />
                ))}
            </Provider>
        );
    });
    Object.keys(renders).forEach((name) => (renders[name] = 0));
};

afterEach(() => {
    act(() => tree?.unmount());
    tree = null;
    restoreWindow();
});

describe('the window readers', () => {
    it('a height-only change renders the readers of the size alone', () => {
        mountAt(700, 1000);
        setWindow(700, 950);
        expect(renders).toEqual({
            size: 1,
            width: 0,
            sizeClass: 0,
            heightClass: 0,
            paneMetrics: 0,
            windowSizeClass: 1,
        });
        expect(latest.size).toEqual({ width: 700, height: 950 });
    });

    it('a resize within the size class (700 → 800) renders no class reader', () => {
        mountAt(700, 1000);
        setWindow(800, 1000);
        expect(renders).toMatchObject({ width: 1, sizeClass: 0, heightClass: 0, paneMetrics: 0 });
        expect(latest.width).toBe(800);
    });

    it('crossing a size class (599 → 600) renders its readers once, with the new class', () => {
        mountAt(599, 1000);
        expect(latest.sizeClass).toBe(SIZE_CLASS.COMPACT);
        setWindow(600, 1000);
        expect(renders).toMatchObject({ sizeClass: 1, paneMetrics: 1, heightClass: 0 });
        expect(latest.sizeClass).toBe(SIZE_CLASS.MEDIUM);
        expect(latest.paneMetrics.margin).toBe(24);
    });

    it('the height class renders only when it changes, never on every pixel of height', () => {
        mountAt(700, 500);
        expect(latest.heightClass).toBe(HEIGHT_CLASS.MEDIUM);
        setWindow(700, 481);
        expect(renders.heightClass).toBe(0);
        setWindow(700, 479);
        expect(renders.heightClass).toBe(1);
        expect(latest.heightClass).toBe(HEIGHT_CLASS.COMPACT);
        expect(renders).toMatchObject({ width: 0, sizeClass: 0 });
    });

    it('an event with the size unchanged renders nothing', () => {
        mountAt(700, 1000);
        setWindow(700, 1000);
        expect(Object.values(renders).every((count) => count === 0)).toBe(true);
    });

    it("useWindowSizeClass keeps its shape: the class and the window's raw size", () => {
        mountAt(1300, 800);
        expect(latest.windowSizeClass).toEqual({ sizeClass: SIZE_CLASS.LARGE, width: 1300, height: 800 });
    });
});
