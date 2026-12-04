import { useSyncExternalStore } from 'react';

import { getWindow, subscribe } from './windowStore';

/**
 * The window's size in dp, live, the one source of every size the layout engine decides from (size class, panes,
 * sheets). Read as React reads an external store (react.dev «Subscribing to a browser API»): a change renders before
 * the frame is painted. On the web the size comes in the frame the browser lays it out (windowStore.web.js).
 *
 * It renders on every change of either side: a reader that needs only the width, or only a class, reads it through
 * `useWindowSnapshot` (`useWindowWidth`, `useSizeClass`, `useHeightClass`) instead.
 *
 * @returns {{width: number, height: number}}
 */
export const useWindowSize = () => useSyncExternalStore(subscribe, getWindow, getWindow);

/**
 * One value derived from the window, live, rendering only when that value changes: React compares a snapshot by
 * `Object.is` and skips the render when it is the same (react.dev `useSyncExternalStore`), so a primitive derived from
 * the window (a width, a size class) leaves its reader alone on a change of the other side, a height-only change
 * included (a phone's keyboard, a browser's URL bar).
 *
 * @template T
 * @param {(window: {width: number, height: number}) => T} select returns a primitive; pure and cheap, it runs on every
 *     window event
 * @returns {T}
 */
export const useWindowSnapshot = (select) => {
    const getSnapshot = () => select(getWindow());
    return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};

const widthOf = (window) => window.width;

/**
 * The window's width in dp, live; a height-only change renders nothing (`useWindowSnapshot`).
 *
 * @returns {number}
 */
export const useWindowWidth = () => useWindowSnapshot(widthOf);

export default useWindowSize;
