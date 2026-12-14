/**
 * The theme a disabled Paper `List.Item` is drawn with: its headline, supporting text and the colour it hands its
 * slots (icons, a meta title) in MD3's disabled content colour, on-surface at 38 % (`onSurfaceDisabled`; Material Web
 * v0.192 list-item disabled label and icon colours on-surface; owner, 2026-12-14: a disabled row reads disabled).
 * Paper's List.Item disables the press only and keeps every colour, so the row says it by Paper's own theme override
 * of the item: the two roles the item reads are given the disabled one.
 *
 * @param {boolean} disabled
 * @param {{onSurfaceDisabled: string}} colors the theme's colours
 * @returns {{colors: {onSurface: string, onSurfaceVariant: string}} | undefined}
 */
export const disabledItemTheme = (disabled, colors) =>
    disabled
        ? { colors: { onSurface: colors.onSurfaceDisabled, onSurfaceVariant: colors.onSurfaceDisabled } }
        : undefined;
