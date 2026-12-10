import { MD3DarkTheme, MD3LightTheme, configureFonts, useTheme } from 'react-native-paper';

import { SURFACES } from '../Layout/surfaces';
import { surfaceContainersOf } from './surfaceContainers';

/**
 * The product's Material 3 theme on the official React Native Paper: Paper's MD3 light theme (its Baseline type scale
 * through `configureFonts`, its shapes and motion), the brand palette, the custom roles `success` and `warning`, and the
 * 4 dp spacing scale. Every size is plain dp: React Native already renders dp density-independently, so nothing here
 * is scaled by the screen (the user's text-size setting still applies to text).
 *
 * Hosts pass it to `PaperProvider`, so Paper's own components draw the brand; library and host code reads it with
 * `useAppTheme()` (or `appTheme` where a static style needs it).
 */

/** The 4 dp spacing scale: `xN` = N × 4 dp (`base` is the unit). */
const spacing = Object.freeze({
    base: 4,
    x1: 4,
    x2: 8,
    x3: 12,
    x4: 16,
    x5: 20,
    x6: 24,
    x7: 28,
    x8: 32,
    x9: 36,
    x10: 40,
    x11: 44,
    x12: 48,
    x13: 52,
    x14: 56,
    x15: 60,
    x16: 64,
    x17: 68,
    x18: 72,
    x19: 76,
    x20: 80,
});

/**
 * The brand palette (a Material 3 scheme generated from the brand's warm source colour), plus two Material 3 custom
 * colours (tones 40/100/90/10 of green and orange) so a status's success and warning never read alike.
 */
const scheme = Object.freeze({
    ...MD3LightTheme.colors,
    primary: 'rgb(133, 84, 0)',
    onPrimary: 'rgb(255, 255, 255)',
    primaryContainer: 'rgb(255, 221, 183)',
    onPrimaryContainer: 'rgb(42, 23, 0)',
    secondary: 'rgb(112, 91, 65)',
    onSecondary: 'rgb(255, 255, 255)',
    secondaryContainer: 'rgb(252, 222, 188)',
    onSecondaryContainer: 'rgb(40, 24, 5)',
    tertiary: 'rgb(112, 93, 0)',
    onTertiary: 'rgb(255, 255, 255)',
    tertiaryContainer: 'rgb(255, 225, 109)',
    onTertiaryContainer: 'rgb(34, 27, 0)',
    error: 'rgb(186, 26, 26)',
    onError: 'rgb(255, 255, 255)',
    errorContainer: 'rgb(255, 218, 214)',
    onErrorContainer: 'rgb(65, 0, 2)',
    success: 'rgb(56, 106, 32)',
    onSuccess: 'rgb(255, 255, 255)',
    successContainer: 'rgb(183, 243, 151)',
    onSuccessContainer: 'rgb(4, 33, 0)',
    warning: 'rgb(150, 73, 0)',
    onWarning: 'rgb(255, 255, 255)',
    warningContainer: 'rgb(255, 220, 198)',
    onWarningContainer: 'rgb(49, 19, 0)',
    background: 'rgb(255, 251, 255)',
    onBackground: 'rgb(31, 27, 22)',
    surface: 'rgb(255, 251, 255)',
    onSurface: 'rgb(31, 27, 22)',
    surfaceVariant: 'rgb(240, 224, 208)',
    onSurfaceVariant: 'rgb(80, 69, 57)',
    outline: 'rgb(130, 117, 104)',
    outlineVariant: 'rgb(212, 196, 181)',
    shadow: 'rgb(0, 0, 0)',
    scrim: 'rgb(0, 0, 0)',
    inverseSurface: 'rgb(53, 47, 42)',
    inverseOnSurface: 'rgb(249, 239, 231)',
    inversePrimary: 'rgb(255, 185, 92)',
    elevation: Object.freeze({
        level0: 'transparent',
        level1: 'rgb(249, 243, 242)',
        level2: 'rgb(245, 238, 235)',
        level3: 'rgb(242, 233, 227)',
        level4: 'rgb(240, 231, 224)',
        level5: 'rgb(238, 228, 219)',
    }),
    surfaceDisabled: 'rgba(31, 27, 22, 0.12)',
    onSurfaceDisabled: 'rgba(31, 27, 22, 0.38)',
    backdrop: 'rgba(56, 47, 36, 0.4)',
});

/**
 * The scheme with the MD3 surface roles Paper's theme lacks (surface containers, dim and bright; owner, 2026-12-01),
 * drawn from the scheme's own neutral palette, rebuilt from its primary (surfaceContainers.js): an MD3 Expressive
 * surface (the modal navigation rail, the window behind panes) takes its exact role instead of an elevation tint.
 */
const colors = Object.freeze({ ...scheme, ...surfaceContainersOf(scheme.primary) });

/**
 * The theme every host passes to `PaperProvider`. `surfaces` is the product's SurfaceConfig (Layout/surfaces.js): V2,
 * Daxir's window, pane and navigation roles (owner, 2026-12-03), which the layout reads from the theme (mandate §11),
 * so the library's own fallback stays generic. Paper's provider keeps the key (it spreads the theme it is given).
 */
export const appTheme = Object.freeze({
    ...MD3LightTheme,
    colors,
    fonts: configureFonts({ isV3: true }),
    spacing,
    surfaces: SURFACES.V2,
});

/**
 * The dark counterpart: Paper's MD3 dark theme with the dark tones (80/20/30/90) of the custom roles, the surface
 * roles Paper lacks at their dark tones (surfaceContainers.js: a selected card's surfaceContainerHigh), and the same
 * spacing. No host uses it yet; it keeps the custom roles defined wherever a dark provider is used. Its `surfaces` stay
 * V2's roles, as the layout painted them under any theme before (the dark mapping is the dark program's, D-S7).
 */
export const appDarkTheme = Object.freeze({
    ...MD3DarkTheme,
    colors: Object.freeze({
        ...MD3DarkTheme.colors,
        // Paper's dark scheme comes from the palette its light one does; the key is that palette's tone 40 (the light
        // primary), whose chroma carries the hue exactly, as surfaceContainersOf needs.
        ...surfaceContainersOf(MD3LightTheme.colors.primary, { dark: true }),
        success: 'rgb(156, 214, 125)',
        onSuccess: 'rgb(12, 57, 0)',
        successContainer: 'rgb(32, 81, 7)',
        onSuccessContainer: 'rgb(183, 243, 151)',
        warning: 'rgb(255, 183, 134)',
        onWarning: 'rgb(80, 36, 0)',
        warningContainer: 'rgb(114, 54, 0)',
        onWarningContainer: 'rgb(255, 220, 198)',
    }),
    fonts: configureFonts({ isV3: true }),
    spacing,
    surfaces: SURFACES.V2,
});

/**
 * The theme in use (Paper's `useTheme`): the provider's when it is a product theme (it carries `spacing`), else
 * `appTheme` — under no provider or a plain Paper theme (a test, a story) the code still reads the product's tokens,
 * its `surfaces` included. One Paper `useTheme` read per call: a reader that needs the theme twice keeps the value.
 *
 * @returns {typeof appTheme}
 */
export const useAppTheme = () => {
    const theme = useTheme();
    return theme.spacing ? theme : appTheme;
};
