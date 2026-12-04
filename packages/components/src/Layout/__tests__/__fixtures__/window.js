/**
 * The window and the safe area a layout suite renders in, through the real pieces an app has: the window store
 * (windowStore.js follows React Native's Dimensions, as on a rotated or resized device) and
 * react-native-safe-area-context's own context Provider (what an app's SafeAreaProvider gives). The hooks under test
 * read them as in an app, never a double of their answer, so a test cannot pass on a shape the hooks no longer return.
 */
import React from 'react';
import { Dimensions } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { act } from 'react-test-renderer';

const INITIAL_WINDOW = Dimensions.get('window');

export const NO_INSETS = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

/**
 * Resizes the window to `width` × `height` dp and renders what follows it in the same act.
 *
 * @param {number} width
 * @param {number} [height]
 */
export const setWindow = (width, height = 1000) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height } });
    });

/** Puts the window back as the suite found it; in `afterEach`, after the trees are unmounted. */
export const restoreWindow = () =>
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    });

/** The safe area its children are laid out in (`insets`, none by default). */
export const SafeArea = ({ insets = NO_INSETS, children }) => (
    <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>
);
