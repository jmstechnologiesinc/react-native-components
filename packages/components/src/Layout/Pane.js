import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemeProvider, useTheme } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';
import { LayoutContext, useLayoutContext, useLayoutValue } from './LayoutContext';
import { paneMetrics } from './metrics';
import { PaneContext, usePaneContext } from './PaneContext';
import { surfaceConfigOf, surfaceColor as surfaceOf } from './surfaces';

/**
 * One MD3 pane: a region with 16dp corners (`paneMetrics.paneRadius`) on its PaneLayout's window. Its color is the one
 * the layout gives its slot's role (PaneContext `paneSurface`, the SurfaceConfig's ColorRef, `surfaces.js`; final
 * review revision §2.3), never its position; a role without one, and every pane under one column or in a nested layout,
 * has none and shows what it stands on; outside a layout it is `surface`.
 * Inside a sheet it is flat (the sheet is the surface). Its size
 * comes from the PaneLayout slot, or under `Panes` from its own `fixed` (MD3's fixed pane) or `weight` (its share of
 * the flexible room, 1 by default). A `region` landmark named by `accessibilityLabel`.
 *
 * `surface={false}` draws no surface (transparent, no corners, nothing clipped): a page's part laid out as a pane.
 *
 * The layout's `supportingFooter` (PaneContext `footer`), when it gives one, is drawn at the pane's bottom, after its
 * content (PaneFooter: «the action bar at the bottom of a pane»); the panes inside it never draw it again.
 *
 * Under `Panes` it grows into its slot (`flexGrow`, so a stretched row makes it as tall as its neighbour); `flex: 1`
 * there would collapse it in a stack whose height is its content's. Elsewhere it is `flex: 1`, as always.
 *
 * @param {{children?: React.ReactNode, accessibilityLabel?: string, style?: any, testID?: string, fixed?: boolean,
 *     weight?: number, surface?: boolean}} props `fixed` and `weight` are read by `Panes`
 */
// The color a pane's content stands on, for what must paint it again over scrolling content (a sticky tab bar: MD3
// tabs are flat, Level0, one surface with their pane) or stand on it flat (a top app bar: MD3 «initially the same color
// as the background»). Panes and the layout's sheets provide it (the sheets their container's color, §2.3 rule 5;
// CH-63). Null outside them: then the window's (outside a layout the screen's, one column, the SurfaceConfig's
// `oneColumnWindow`).
export const PaneSurfaceContext = createContext(null);

// The ColorRef of the window a pane's context stands on: outside a layout a screen is one column, on the theme's
// `oneColumnWindow` (supplement final revision §2.6, CH-62); in a layout the window it gives (null in a nested one).
const windowRefOf = (theme, { role, windowSurface }) =>
    role === null ? surfaceConfigOf(theme).oneColumnWindow : windowSurface;

export const usePaneSurfaceColor = () => {
    const theme = useAppTheme();
    const pane = usePaneContext();
    // ColorRefs resolve through `surfaceColor` (`elevation.level2` is a path). A sheet always provides its color.
    return useContext(PaneSurfaceContext) ?? surfaceOf(theme, windowRefOf(theme, pane));
};

/**
 * Declares the surface its content stands on, to the layout's readers (PaneSurfaceContext) and to Paper's components.
 * Paper paints what stands on a surface with the theme's `background`: an outlined TextInput's container and the gap
 * behind its label («In `outlined` mode, the background color of the label is derived from `colors?.background` in
 * theme», Paper's TextInput), List.Accordion's header. Left alone, they show the window's color on a pane, sheet,
 * dialog or card of another one. Paper's ThemeProvider gives the content the theme in use with that one color set to
 * the surface; every other value, the provider's own, stays. `color` null (no surface of its own) changes nothing.
 *
 * @param {{color: ?string, children?: React.ReactNode}} props `color` a resolved color, as PaneSurfaceContext holds
 */
export const PaneSurfaceProvider = ({ color, children }) => {
    const theme = useTheme();
    const surfaceTheme = useMemo(
        () =>
            color == null || color === theme.colors.background
                ? theme
                : { ...theme, colors: { ...theme.colors, background: color } },
        [color, theme]
    );
    return (
        <PaneSurfaceContext.Provider value={color}>
            <ThemeProvider theme={surfaceTheme}>{children}</ThemeProvider>
        </PaneSurfaceContext.Provider>
    );
};

const Pane = ({ children, accessibilityLabel, style, testID, surface = true }) => {
    const theme = useAppTheme();
    const pane = usePaneContext();
    const { inSheet, paneSurface, footer } = pane;
    const layout = useLayoutContext();
    // What the content reads: this pane's context, its footer taken (drawn here once).
    const contentPane = useMemo(() => (footer ? Object.freeze({ ...pane, footer: null }) : pane), [footer, pane]);
    // What an unpainted pane stands on is the window's color, or, in a sheet or in a nested layout, which paints no
    // window (`windowSurface` null), the surface around it (the sheet's or the outer pane's PaneSurfaceContext),
    // inherited (§2.3 rules 3 and 5).
    const inherited = useContext(PaneSurfaceContext);
    // Only a pane the layout gives a color paints one; the others show the window, the screen's where it is the screen.
    const painted = surface && !inSheet && paneSurface !== null;
    // Its children are not `Panes`' slots, whatever it is (`paneSlot` stays its own). A pane with no surface of its own
    // (none painted, no sheet's behind it) shows no edge: its content takes no inset of its own (`sideInsetOf`).
    const childLayout = useLayoutValue(layout, { unpaintedPane: layout.inPane && !painted && !inSheet });
    const windowRef = inSheet ? null : windowRefOf(theme, pane);
    let surfaceColor = inherited;
    if (painted) {
        surfaceColor = surfaceOf(theme, paneSurface);
    } else if (windowRef !== null) {
        surfaceColor = surfaceOf(theme, windowRef);
    }
    return (
        <View
            role="region"
            aria-label={accessibilityLabel}
            testID={testID}
            style={[
                layout.paneSlot ? styles.slotted : styles.pane,
                surface ? styles.clipped : null,
                painted && { backgroundColor: surfaceColor, borderRadius: paneMetrics(theme).paneRadius },
                style,
            ]}
        >
            <PaneSurfaceProvider color={surfaceColor}>
                <LayoutContext.Provider value={childLayout}>
                    <PaneContext.Provider value={contentPane}>
                        {children}
                        {footer}
                    </PaneContext.Provider>
                </LayoutContext.Provider>
            </PaneSurfaceProvider>
        </View>
    );
};

const styles = StyleSheet.create({
    pane: {
        flex: 1,
    },
    slotted: {
        flexGrow: 1,
    },
    clipped: {
        overflow: 'hidden',
    },
});

export default Pane;
