import React, { createContext, useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';
import { LayoutContext, useLayoutContext } from './LayoutContext';
import { paneMetrics } from './metrics';
import { usePaneContext } from './PaneContext';
import { surfaceColor as surfaceOf, useSurfaceConfig } from './surfaces';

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
 * Under `Panes` it grows into its slot (`flexGrow`, so a stretched row makes it as tall as its neighbour); `flex: 1`
 * there would collapse it in a stack whose height is its content's. Elsewhere it is `flex: 1`, as always.
 *
 * @param {{children?: React.ReactNode, accessibilityLabel?: string, style?: any, testID?: string, fixed?: boolean,
 *     weight?: number, surface?: boolean}} props `fixed` and `weight` are read by `Panes`
 */
// The color a pane's content stands on, for what must paint it again over scrolling content (a sticky tab bar: MD3
// tabs are flat, Level0, one surface with their pane) or stand on it flat (a top app bar: MD3 «initially the same color
// as the background»). Panes and the layout's sheets provide it (the sheets their container's color, §2.3 rule 5). Null
// outside them: outside a layout the screen's window (one column, the SurfaceConfig's `oneColumnWindow`), in a sheet
// that provides none the theme's `surface`.
export const PaneSurfaceContext = createContext(null);
export const usePaneSurfaceColor = () => {
    const theme = useAppTheme();
    const { role, inSheet, windowSurface } = usePaneContext();
    const config = useSurfaceConfig();
    // ColorRefs resolve through `surfaceColor` (`elevation.level2` is a path); outside a layout a screen is one column,
    // on the config's `oneColumnWindow` (§2.6, CH-62), not NO_PANE's constant.
    let ref = windowSurface;
    if (inSheet) ref = 'surface';
    else if (role === null) ref = config.oneColumnWindow;
    return useContext(PaneSurfaceContext) ?? surfaceOf(theme, ref);
};

const Pane = ({ children, accessibilityLabel, style, testID, surface = true }) => {
    const theme = useAppTheme();
    const { inSheet, paneSurface, windowSurface } = usePaneContext();
    const layout = useLayoutContext();
    // What an unpainted pane stands on is the window's color, or, in a sheet or in a nested layout, which paints no
    // window (`windowSurface` null), the surface around it (the sheet's or the outer pane's PaneSurfaceContext),
    // inherited (§2.3 rules 3 and 5).
    const inherited = useContext(PaneSurfaceContext);
    // Only a pane the layout gives a color paints one; the others show the window, the screen's where it is the screen.
    const painted = surface && !inSheet && paneSurface !== null;
    let surfaceColor = inherited;
    if (painted) {
        surfaceColor = surfaceOf(theme, paneSurface);
    } else if (!inSheet && windowSurface !== null) {
        surfaceColor = surfaceOf(theme, windowSurface);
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
            <PaneSurfaceContext.Provider value={surfaceColor}>
                {layout.paneSlot ? (
                    <LayoutContext.Provider value={{ ...layout, paneSlot: false }}>{children}</LayoutContext.Provider>
                ) : (
                    children
                )}
            </PaneSurfaceContext.Provider>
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
