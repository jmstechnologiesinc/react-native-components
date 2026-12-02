import React, { createContext, useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';
import { LayoutContext, useLayoutContext } from './LayoutContext';
import { PANE, paneMetrics } from './metrics';
import { usePaneContext } from './PaneContext';

/**
 * One MD3 pane: a region with 16dp corners (`paneMetrics.paneRadius`) on a window painted `background` (PaneLayout's).
 * Its color is its role's, as m3's list-detail example paints them (`PANE_SURFACE`); outside a layout it is `surface`.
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
// tabs are flat, Level0, one surface with their pane). Null outside a pane or in a sheet: the theme's `surface`.
export const PaneSurfaceContext = createContext(null);
export const usePaneSurfaceColor = () => {
    const theme = useAppTheme();
    return useContext(PaneSurfaceContext) ?? theme.colors.surface;
};

// Each pane role's surface on the `background` window (owner, 2026-12-02: the window as in staging): the list pane
// has no container colour of its own, it stands on the window's `background` (owner, 2026-12-02: «remove the
// background color from the list item first column»); the supporting pane is `surfaceContainerLow`, the main content
// (detail, primary) `surfaceContainerLowest`.
const PANE_SURFACE = Object.freeze({
    [PANE.LIST]: 'background',
    [PANE.SUPPORTING]: 'surfaceContainerLow',
    [PANE.DETAIL]: 'surfaceContainerLowest',
    [PANE.PRIMARY]: 'surfaceContainerLowest',
});

const Pane = ({ children, accessibilityLabel, style, testID, surface = true }) => {
    const theme = useAppTheme();
    const { inSheet, role } = usePaneContext();
    const layout = useLayoutContext();
    const painted = surface && !inSheet;
    // Its role's surface; unpainted, the window's or the screen's background.
    let surfaceColor = null;
    if (painted) {
        surfaceColor = theme.colors[PANE_SURFACE[role]] ?? theme.colors.surface;
    } else if (!inSheet) {
        surfaceColor = theme.colors.background;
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
