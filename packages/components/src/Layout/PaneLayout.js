import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';

import BottomSheet from './BottomSheet';
import { LAYOUT, PANE, SUPPORTING_MODE, paneMetrics } from './metrics';
import { PaneContext } from './PaneContext';
import { fittingArrangement, paneArrangement } from './paneArrangement';
import SideSheet from './SideSheet';
import { useWindowSizeClass } from './useWindowSizeClass';

const FIXED_WIDTH_PANES = new Set([PANE.LIST, PANE.SUPPORTING]);

/**
 * The MD3 pane scaffold a screen declares: `L3` (list · detail · supporting), `L2A` (list · detail) or
 * `L2B` (primary · supporting), collapsing per window size class (`paneArrangement`) and, within it, to what
 * fits its own measured width (`fittingArrangement`: a flexible pane is never narrower than a fixed one, so a
 * host's rail beside the layout and the token scale are accounted for). Until it is measured, the window's class
 * alone decides.
 *
 * - Single-pane windows show `activePane` (list | detail); the detail pane's `PaneHeader` gets a back
 *   arrow that calls `onBack`.
 * - A collapsed supporting pane opens in a `SideSheet` (L3) or a `BottomSheet` (L2B) from a button that
 *   `PaneHeader` adds to the detail/primary pane. `supportingOpen`/`onToggleSupporting` control it;
 *   without `supportingOpen` the layout keeps its own state (and still reports through the callback).
 * - A slot left empty (`undefined`/`null`) takes no room.
 *
 * Slots are usually `<Pane>`s; the layout sizes them (list and supporting 360dp in the theme's tokens,
 * the rest flex), spaces them by 24dp, pads the window by 24dp and tells each its role and whether it is the
 * only pane showing (`usePaneContext`). It paints the window behind the panes MD3's `surfaceContainer` (the theme's
 * surface roles, Theme/surfaceContainers.js).
 * `flush` drops the window padding while one pane shows, for a host whose single pane is then a full-bleed screen (a
 * phone app keeping its edge-to-edge look, a destination beside a collapsed navigation rail); each pane learns it from
 * `usePaneContext().fullBleed` and then draws no surface (`Pane surface={false}`). Without it a single pane keeps the
 * window's margins.
 * `keepMounted` keeps a list or detail pane that one-pane windows hide mounted (not drawn): the list keeps its
 * scroll position, and a detail holding its own navigator keeps its state, as a pushed screen would.
 *
 * @param {{layout: string, list?: React.ReactNode, detail?: React.ReactNode, primary?: React.ReactNode,
 *     supporting?: React.ReactNode, activePane?: string, onBack?: () => void, supportingOpen?: boolean,
 *     onToggleSupporting?: (open: boolean) => void, supportingLabel?: string, flush?: boolean,
 *     keepMounted?: boolean, testID?: string}} props `supportingLabel` names the sheet; testIDs `<testID>`,
 *     `<testID>-<pane>`, `<testID>-supporting-sheet` (default `pane-layout`)
 */
const PaneLayout = ({
    layout,
    list,
    detail,
    primary,
    supporting,
    activePane,
    onBack,
    supportingOpen,
    onToggleSupporting,
    supportingLabel,
    flush = false,
    keepMounted = false,
    testID = 'pane-layout',
}) => {
    const { sizeClass } = useWindowSizeClass();
    const theme = useAppTheme();
    const metrics = paneMetrics(theme, sizeClass);
    const [measuredWidth, setMeasuredWidth] = useState(null);
    const onLayout = useCallback((event) => setMeasuredWidth(event.nativeEvent.layout.width), []);
    const arrangement =
        measuredWidth === null
            ? paneArrangement(layout, sizeClass, activePane)
            : fittingArrangement(layout, sizeClass, activePane, measuredWidth, metrics);
    const [ownOpen, setOwnOpen] = useState(false);
    const open = supportingOpen ?? ownOpen;
    const setOpen = useCallback(
        (next) => {
            if (supportingOpen === undefined) setOwnOpen(next);
            onToggleSupporting?.(next);
        },
        [onToggleSupporting, supportingOpen]
    );
    const showSupporting = useCallback(() => setOpen(true), [setOpen]);
    const closeSupporting = useCallback(() => setOpen(false), [setOpen]);

    const slots = { [PANE.LIST]: list, [PANE.DETAIL]: detail, [PANE.PRIMARY]: primary, [PANE.SUPPORTING]: supporting };
    const filled = (role) => slots[role] !== undefined && slots[role] !== null;
    const panes = arrangement.panes.filter(filled);
    // A flush layout's pane is the whole screen while it is the only one the window draws (a list-detail collapsed to
    // one, or a single-pane layout); the host decides when it is flush (beside what navigation, on what window).
    const fullBleed = flush && panes.length === 1;
    const collapsedSupporting =
        supporting !== undefined &&
        supporting !== null &&
        (arrangement.supporting === SUPPORTING_MODE.SIDE_SHEET ||
            arrangement.supporting === SUPPORTING_MODE.BOTTOM_SHEET);
    // The pane that carries the «show supporting» button: detail in L3, primary in L2B.
    const toggleHost = layout === LAYOUT.L2B ? PANE.PRIMARY : PANE.DETAIL;

    const contextOf = useMemo(
        () =>
            (role, inSheet, visible = true) => ({
                role,
                inSheet,
                single: arrangement.single,
                fullBleed,
                visible,
                onBack: arrangement.single && role === PANE.DETAIL && onBack ? onBack : null,
                onShowSupporting: collapsedSupporting && role === toggleHost ? showSupporting : null,
                onCloseSheet: inSheet ? closeSupporting : null,
                supportingMode: arrangement.supporting,
            }),
        [
            arrangement.single,
            arrangement.supporting,
            closeSupporting,
            collapsedSupporting,
            fullBleed,
            onBack,
            showSupporting,
            toggleHost,
        ]
    );

    const Sheet = arrangement.supporting === SUPPORTING_MODE.BOTTOM_SHEET ? BottomSheet : SideSheet;
    const hidden =
        keepMounted && arrangement.single
            ? [PANE.LIST, PANE.DETAIL].filter((role) => filled(role) && !panes.includes(role))
            : [];

    // A full-bleed single pane is the screen itself; otherwise the panes stand on the window, MD3's surface container.
    return (
        <View
            style={[
                styles.window,
                fullBleed
                    ? styles.fullBleed
                    : { padding: metrics.margin, backgroundColor: theme.colors.surfaceContainer },
            ]}
            onLayout={onLayout}
            testID={testID}
        >
            {panes.map((role, index) => (
                <View
                    key={role}
                    testID={`${testID}-${role}`}
                    style={[
                        FIXED_WIDTH_PANES.has(role) && !arrangement.single
                            ? [styles.fixed, { width: metrics.fixedPane }]
                            : styles.flex,
                        index > 0 && { marginLeft: metrics.spacer },
                    ]}
                >
                    <PaneContext.Provider value={contextOf(role, false)}>{slots[role]}</PaneContext.Provider>
                </View>
            ))}
            {hidden.map((role) => (
                <View key={role} testID={`${testID}-${role}-hidden`} style={styles.hidden}>
                    <PaneContext.Provider value={contextOf(role, false, false)}>{slots[role]}</PaneContext.Provider>
                </View>
            ))}
            {collapsedSupporting ? (
                <Sheet
                    visible={open}
                    onDismiss={closeSupporting}
                    accessibilityLabel={supportingLabel}
                    testID={`${testID}-${PANE.SUPPORTING}-sheet`}
                >
                    <PaneContext.Provider value={contextOf(PANE.SUPPORTING, true)}>{supporting}</PaneContext.Provider>
                </Sheet>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    window: {
        flex: 1,
        flexDirection: 'row',
        minWidth: 0,
    },
    fixed: {
        flexShrink: 0,
    },
    flex: {
        flex: 1,
        minWidth: 0,
    },
    hidden: {
        display: 'none',
    },
    fullBleed: {
        padding: 0,
    },
});

export default PaneLayout;
