import { useWindowDimensions } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';

import { sizeClassOf, tokenScale } from './metrics';

/**
 * The MD3 window size class of the current window, live: it follows window resizes and rotations
 * (`useWindowDimensions`).
 *
 * The class is read from the window's raw width: MD3 breakpoints are dp, and on the web a dp is a CSS
 * pixel. The class never depends on the theme's token scale; `scale` is still returned so a host can
 * size things with it.
 *
 * @returns {{sizeClass: string, width: number, height: number, scale: number}} `width`/`height` are the
 *     window's, unscaled; `scale` is the theme's token scale
 */
export const useWindowSizeClass = () => {
    const { width, height } = useWindowDimensions();
    const scale = tokenScale(useAppTheme());
    return { sizeClass: sizeClassOf(width), width, height, scale };
};

export default useWindowSizeClass;
