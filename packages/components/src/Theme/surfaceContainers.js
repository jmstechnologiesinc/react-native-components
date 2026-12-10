import { argbFromRgb, blueFromArgb, CorePalette, greenFromArgb, redFromArgb } from '@material/material-color-utilities';

/**
 * The MD3 surface roles Paper's theme lacks (surface containers, dim and bright) and the tone of the neutral palette
 * each takes in a light scheme at standard contrast (Material Color Utilities 0.4.0, color_spec_2021).
 */
export const SURFACE_CONTAINER_TONES = Object.freeze({
    surfaceContainerLowest: 100,
    surfaceBright: 98,
    surfaceContainerLow: 96,
    surfaceContainer: 94,
    surfaceContainerHigh: 92,
    surfaceContainerHighest: 90,
    surfaceDim: 87,
});

/** The same roles' tones in a dark scheme at standard contrast (color_spec_2021, `isDark`). */
export const DARK_SURFACE_CONTAINER_TONES = Object.freeze({
    surfaceContainerLowest: 4,
    surfaceBright: 24,
    surfaceContainerLow: 10,
    surfaceContainer: 12,
    surfaceContainerHigh: 17,
    surfaceContainerHighest: 22,
    surfaceDim: 6,
});

const argbOf = (rgb) => argbFromRgb(...rgb.match(/\d+/g).map(Number));
const rgbOf = (argb) => `rgb(${redFromArgb(argb)}, ${greenFromArgb(argb)}, ${blueFromArgb(argb)})`;

/**
 * The scheme's neutral palette, as Material Color Utilities builds it from the scheme's key colour (CorePalette `n1`:
 * the key's hue at the palette's neutral chroma), the key read from the scheme's primary (an `rgb(r, g, b)` colour), whose
 * high chroma carries the hue exactly; a neutral tone, rounded to sRGB, would not.
 *
 * @param {string} primary the scheme's primary colour
 * @returns {import('@material/material-color-utilities').TonalPalette}
 */
export const neutralPaletteOf = (primary) => CorePalette.of(argbOf(primary)).n1;

/**
 * The surface roles Paper's theme lacks, drawn from the scheme's own neutral palette (MD3: every surface role is a
 * tone of it), as `rgb(r, g, b)` colours like the rest of the theme.
 *
 * @param {string} primary the scheme's primary colour
 * @param {{dark?: boolean}} [options] a dark scheme's tones
 * @returns {Record<keyof typeof SURFACE_CONTAINER_TONES, string>}
 */
export const surfaceContainersOf = (primary, { dark = false } = {}) => {
    const palette = neutralPaletteOf(primary);
    const tones = dark ? DARK_SURFACE_CONTAINER_TONES : SURFACE_CONTAINER_TONES;
    return Object.freeze(
        Object.fromEntries(Object.entries(tones).map(([role, tone]) => [role, rgbOf(palette.tone(tone))]))
    );
};
