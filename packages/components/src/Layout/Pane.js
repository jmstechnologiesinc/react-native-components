import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@jmstechnologiesinc/react-native-paper';

import { LayoutContext, useLayoutContext } from './LayoutContext';
import { paneMetrics } from './metrics';
import { usePaneContext } from './PaneContext';

/**
 * One MD3 pane: a `surface` region with 16dp corners (`paneMetrics.paneRadius`), meant for a window
 * painted `elevation.level3` (the host's). Inside a sheet it is flat (the sheet is the surface). Its size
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
const Pane = ({ children, accessibilityLabel, style, testID, surface = true }) => {
    const theme = useTheme();
    const { inSheet } = usePaneContext();
    const layout = useLayoutContext();
    const painted = surface && !inSheet;
    return (
        <View
            role="region"
            aria-label={accessibilityLabel}
            testID={testID}
            style={[
                layout.paneSlot ? styles.slotted : styles.pane,
                surface ? styles.clipped : null,
                painted && { backgroundColor: theme.colors.surface, borderRadius: paneMetrics(theme).paneRadius },
                style,
            ]}
        >
            {layout.paneSlot ? (
                <LayoutContext.Provider value={{ ...layout, paneSlot: false }}>{children}</LayoutContext.Provider>
            ) : (
                children
            )}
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
