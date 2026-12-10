import { heightClassOf, sizeClassOf } from './metrics';
import { useWindowSize, useWindowSnapshot } from './useWindowSize';

/**
 * The MD3 window size class of the current window, live: it follows window resizes and rotations.
 *
 * The window is the layout engine's one source (`useWindowSize`): a change renders before the frame is painted, on
 * the web in the frame the browser lays the new size out, so a resized window never shows the previous size class's
 * navigation and panes at the new width.
 *
 * The class is read from the window's raw width: MD3 breakpoints are dp, and on the web a dp is a CSS pixel. The class
 * never depends on the theme's token scale.
 *
 * It returns the window's size too, so it renders on every change of either side: a reader of the class alone reads
 * `useSizeClass`, which renders only when the class changes.
 *
 * @returns {{sizeClass: string, width: number, height: number}} `width`/`height` are the window's, unscaled
 */
export const useWindowSizeClass = () => {
    const { width, height } = useWindowSize();
    return { sizeClass: sizeClassOf(width), width, height };
};

/**
 * The window's MD3 width size class (a SIZE_CLASS), live; it renders only when the class changes, never on a resize
 * within it or on a height-only change.
 *
 * @returns {string}
 */
export const useSizeClass = () => useWindowSnapshot((window) => sizeClassOf(window.width));

/**
 * The window's height class (a HEIGHT_CLASS), live; it renders only when the class changes, never on every pixel of
 * height. For the decisions the height takes part in (a navigation on a short window, a phone on its side).
 *
 * @returns {string}
 */
export const useHeightClass = () => useWindowSnapshot((window) => heightClassOf(window.height));

export default useWindowSizeClass;
