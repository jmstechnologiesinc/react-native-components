import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * The width a subtree may lay itself out in, as the nearest `Body` or pane gives it (dp):
 * - `width`: the room inside the nearest `Body`'s margins, or the pane's own width under `Panes`; `null` outside any
 *   (then the window's width stands in);
 * - `inBody`: a `Body` holds this subtree, so a nested `Body` adds no margins and takes this width;
 * - `paneSlot`: the subtree is one of `Panes`' children (a `Pane` there grows into its slot, never `flex: 1`).
 *
 * Internal until the console round (not exported from `Layout/index.js`).
 */
export const NO_LAYOUT = Object.freeze({ width: null, inBody: false, paneSlot: false });

export const LayoutContext = createContext(NO_LAYOUT);

export const useLayoutContext = () => useContext(LayoutContext);

/**
 * The width this subtree may use: its `Body`'s or its pane's, else the window's.
 *
 * @returns {number}
 */
export const useAvailableWidth = () => {
    const { width } = useLayoutContext();
    const window = useWindowDimensions();
    return width ?? window.width;
};
