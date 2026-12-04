import { useAppTheme } from '../Theme/appTheme';

import { sizeClassOf, tokenScale } from './metrics';
import { useWindowSize } from './useWindowSize';

/**
 * The MD3 window size class of the current window, live: it follows window resizes and rotations.
 *
 * The window is the layout engine's one source (`useWindowSize`): a change renders before the frame is painted, on
 * the web in the frame the browser lays the new size out, so a resized window never shows the previous size class's
 * navigation and panes at the new width.
 *
 * The class is read from the window's raw width: MD3 breakpoints are dp, and on the web a dp is a CSS
 * pixel. The class never depends on the theme's token scale; `scale` is still returned so a host can
 * size things with it.
 *
 * @returns {{sizeClass: string, width: number, height: number, scale: number}} `width`/`height` are the
 *     window's, unscaled; `scale` is the theme's token scale
 */
export const useWindowSizeClass = () => {
    const { width, height } = useWindowSize();
    const scale = tokenScale(useAppTheme());
    return { sizeClass: sizeClassOf(width), width, height, scale };
};

export default useWindowSizeClass;
