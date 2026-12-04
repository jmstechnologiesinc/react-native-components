// The MD3 surface roles Paper's theme lacks, drawn from the Daxir scheme's own neutral palette (owner, 2026-12-01).
import { argbFromRgb, Hct } from '@material/material-color-utilities';
import { MD3LightTheme } from 'react-native-paper';

import { appDarkTheme, appTheme } from '../appTheme';
import {
    DARK_SURFACE_CONTAINER_TONES,
    neutralPaletteOf,
    SURFACE_CONTAINER_TONES,
    surfaceContainersOf,
} from '../surfaceContainers';

const argbOf = (rgb) => argbFromRgb(...rgb.match(/\d+/g).map(Number));

describe('the surface containers of the Daxir scheme', () => {
    const { colors } = appTheme;

    it("rebuild the scheme's neutral palette: its tones 99, 95, 20 and 10 are the theme's neutral roles", () => {
        const palette = neutralPaletteOf(colors.primary);
        expect(palette.tone(99)).toBe(argbOf(colors.background));
        expect(palette.tone(95)).toBe(argbOf(colors.inverseOnSurface));
        expect(palette.tone(20)).toBe(argbOf(colors.inverseSurface));
        expect(palette.tone(10)).toBe(argbOf(colors.onSurface));
    });

    it('are the tones of that palette MD3 gives each role, and the theme carries them', () => {
        const palette = neutralPaletteOf(colors.primary);
        Object.entries(SURFACE_CONTAINER_TONES).forEach(([role, tone]) => {
            expect(argbOf(colors[role])).toBe(palette.tone(tone));
        });
        expect(surfaceContainersOf(colors.primary)).toEqual(
            Object.fromEntries(Object.keys(SURFACE_CONTAINER_TONES).map((role) => [role, colors[role]]))
        );
    });

    it('step from the lowest container to the dim surface, each darker than the one before', () => {
        const order = [
            'surfaceContainerLowest',
            'surfaceBright',
            'surfaceContainerLow',
            'surfaceContainer',
            'surfaceContainerHigh',
            'surfaceContainerHighest',
            'surfaceDim',
        ];
        // HCT tone is the perceived lightness MD3 orders its surfaces by.
        const tones = order.map((role) => Hct.fromInt(argbOf(colors[role])).tone);
        expect([...tones].sort((a, b) => b - a)).toEqual(tones);
    });
});

describe('the surface containers of the dark scheme', () => {
    const { colors } = appDarkTheme;

    // Paper's palette has no container tones, and its tables round a unit off Material Color Utilities' (its neutral10
    // is 28, 27, 31; MCU 0.4.0 gives 28, 27, 30), so the roles are MCU's tones of the baseline's neutral palette.
    it("are the dark tones of the baseline's neutral palette, from the darkest container to the bright surface", () => {
        const palette = neutralPaletteOf(MD3LightTheme.colors.primary);
        Object.entries(DARK_SURFACE_CONTAINER_TONES).forEach(([role, tone]) => {
            expect(argbOf(colors[role])).toBe(palette.tone(tone));
        });
        const order = [
            'surfaceContainerLowest',
            'surfaceDim',
            'surfaceContainerLow',
            'surfaceContainer',
            'surfaceContainerHigh',
            'surfaceContainerHighest',
            'surfaceBright',
        ];
        const tones = order.map((role) => Hct.fromInt(argbOf(colors[role])).tone);
        expect([...tones].sort((a, b) => a - b)).toEqual(tones);
    });
});
