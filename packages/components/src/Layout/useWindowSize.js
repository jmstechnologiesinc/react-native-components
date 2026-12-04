import { useSyncExternalStore } from 'react';

import { getWindow, subscribe } from './windowStore';

/**
 * The window's size in dp, live, the one source of every size the layout engine decides from (size class, panes,
 * sheets). Read as React reads an external store (react.dev «Subscribing to a browser API»): a change renders before
 * the frame is painted. On the web the size comes in the frame the browser lays it out (windowStore.web.js).
 *
 * @returns {{width: number, height: number}}
 */
export const useWindowSize = () => useSyncExternalStore(subscribe, getWindow, getWindow);

export default useWindowSize;
