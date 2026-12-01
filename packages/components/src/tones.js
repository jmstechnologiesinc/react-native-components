import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

// The five tones a status can take, and the theme roles each one paints with.
//
// MD3 has no success or warning roles, so they borrow the tertiary and
// secondary containers — unless the host's theme declares its own
// (`successContainer`, `warningContainer`, …), which then wins. Because those
// borrowed roles can sit close to each other in a warm palette, every tone also
// carries an ICON: the meaning of a status never rests on colour alone.

export const STATUS_TONES = Object.freeze({
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    neutral: 'neutral',
    info: 'info',
});

export const TONE_ICONS = Object.freeze({
    [STATUS_TONES.success]: 'check-circle-outline',
    [STATUS_TONES.warning]: MATERIAL_ICONS.alert,
    [STATUS_TONES.danger]: 'close-circle-outline',
    [STATUS_TONES.neutral]: 'circle-outline',
    [STATUS_TONES.info]: 'information-outline',
});

/** `{ container, onContainer, accent }` for a tone, read from the theme in use.
 *  An unknown tone is painted as `neutral`. */
export const toneColors = (theme, tone) => {
    const { colors } = theme;

    switch (tone) {
        case STATUS_TONES.success:
            return {
                container: colors.successContainer ?? colors.tertiaryContainer,
                onContainer: colors.onSuccessContainer ?? colors.onTertiaryContainer,
                accent: colors.success ?? colors.tertiary,
            };
        case STATUS_TONES.warning:
            return {
                container: colors.warningContainer ?? colors.secondaryContainer,
                onContainer: colors.onWarningContainer ?? colors.onSecondaryContainer,
                accent: colors.warning ?? colors.secondary,
            };
        case STATUS_TONES.danger:
            return { container: colors.errorContainer, onContainer: colors.onErrorContainer, accent: colors.error };
        case STATUS_TONES.info:
            return {
                container: colors.primaryContainer,
                onContainer: colors.onPrimaryContainer,
                accent: colors.primary,
            };
        // MD3 fills a neutral container with the highest surface container (it replaced `surfaceVariant` as a fill);
        // a theme without the surface container roles keeps `surfaceVariant`.
        default:
            return {
                container: colors.surfaceContainerHighest ?? colors.surfaceVariant,
                onContainer: colors.onSurfaceVariant,
                accent: colors.outline,
            };
    }
};

// The MD3 surface roles a large area of a page (a band, a closing panel) can be set on, for contrast without rules.
// Material (styles/color/roles) keeps backgrounds and large low-emphasis areas on the surface roles and reserves the
// accent containers (primary, secondary, tertiary) for foreground components such as a FAB or a tonal button; text and
// icons on any surface or surface container are `onSurface` / `onSurfaceVariant`, so a part set on one of these keeps
// the theme's own pairs (no «on» color to swap).
//
// Paper's MD3 theme has no surface container roles; it keeps MD3's earlier tinted surfaces as `elevation.level1–5`,
// which Material maps to the container roles (level 1 → container low, level 2 → container, level 3 → container high).
// A host theme that declares the container role wins.
export const SURFACE_TONES = Object.freeze({
    surface: 'surface',
    surfaceContainerLow: 'surfaceContainerLow',
    surfaceContainer: 'surfaceContainer',
    surfaceContainerHigh: 'surfaceContainerHigh',
});

const ELEVATION_OF_CONTAINER = Object.freeze({
    [SURFACE_TONES.surfaceContainerLow]: 'level1',
    [SURFACE_TONES.surfaceContainer]: 'level2',
    [SURFACE_TONES.surfaceContainerHigh]: 'level3',
});

/** A surface tone's color, from the theme in use. An unknown tone is `surface`. */
export const surfaceToneColor = (theme, tone) => {
    const { colors } = theme;
    const level = ELEVATION_OF_CONTAINER[tone];
    return level ? colors[tone] ?? colors.elevation[level] : colors.surface;
};
