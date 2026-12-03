import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';

import { sizeClassOf, tokenScale } from './metrics';

const subscribe = (onChange) => {
    const subscription = Dimensions.addEventListener('change', onChange);
    return () => subscription.remove();
};
const getWindow = () => Dimensions.get('window');

/**
 * The MD3 window size class of the current window, live: it follows window resizes and rotations.
 *
 * The window is read as React reads an external store (`useSyncExternalStore` over `Dimensions`, react.dev
 * «Subscribing to a browser API»): a change renders before the browser paints. `useWindowDimensions` sets state, which
 * React Native Web's resize listener schedules after the paint, so a resized window showed one frame of the previous
 * size class's navigation and panes at the new width.
 *
 * The class is read from the window's raw width: MD3 breakpoints are dp, and on the web a dp is a CSS
 * pixel. The class never depends on the theme's token scale; `scale` is still returned so a host can
 * size things with it.
 *
 * @returns {{sizeClass: string, width: number, height: number, scale: number}} `width`/`height` are the
 *     window's, unscaled; `scale` is the theme's token scale
 */
export const useWindowSizeClass = () => {
    const { width, height } = useSyncExternalStore(subscribe, getWindow, getWindow);
    const scale = tokenScale(useAppTheme());
    return { sizeClass: sizeClassOf(width), width, height, scale };
};

export default useWindowSizeClass;
