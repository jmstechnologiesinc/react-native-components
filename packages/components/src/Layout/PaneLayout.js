import React, { useCallback, useContext, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useAppTheme } from '../Theme/appTheme';

import { LayoutContext, useAvailableWidth, useLayoutContext } from './LayoutContext';
import { PANE, SUPPORTING_MODE, SUPPORTING_PLACEMENT, paneMetrics } from './metrics';
import { PaneSurfaceContext } from './Pane';
import { PaneContext } from './PaneContext';
import { fittingArrangement, fixedPanesOf } from './paneArrangement';
import SideSheet from './SideSheet';
import StandardBottomSheet from './StandardBottomSheet';
import { useWindowSizeClass } from './useWindowSizeClass';

const NO_INSETS = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

// A `LayoutContext` value for a slot `width` wide, the same object while the width stays the same. `inPane`: the slot
// is a pane within the window's margins, which the layout has (`useSideInset`).
const useLayoutValue = (width, inBody, inPane = false) =>
    useMemo(() => Object.freeze({ width, inBody, inPane, paneSlot: false }), [width, inBody, inPane]);

/**
 * The MD3 pane scaffold a screen declares: `L3` (list · detail · supporting), `L2A` (list · detail) or
 * `L2B` (primary · supporting), collapsing per window size class (`paneArrangement`) and, within it, to what
 * fits its own width (`fittingArrangement`: a flexible pane is never narrower than a fixed one, so a host's rail
 * beside the layout and the token scale are accounted for). Its width is the one its parents give it
 * (`useAvailableWidth`: the room beside the host's rail, `AdaptiveNavigationContent`), never a measurement, so the
 * panes are right from the first frame (Compose's adaptive scaffolds decide their panes from the window's adaptive
 * info the same way); each pane is given its own width in turn (`LayoutContext`), for what lays out inside it.
 *
 * - Single-pane windows show `activePane` (list | detail); the detail pane's `PaneHeader` gets a back
 *   arrow that calls `onBack`.
 * - L3's collapsed supporting pane opens in a modal `SideSheet` from a button that `PaneHeader` adds to the detail
 *   pane. L2B's supporting pane (MD3's canonical supporting pane) stands beside the primary one from expanded windows,
 *   on `supportingPlacement`'s side (a SUPPORTING_PLACEMENT, trailing by default); below it on medium windows, the two
 *   stacked; and on compact windows in a standard bottom sheet over it (`StandardBottomSheet`), collapsed to MD3's peek
 *   or expanded to its content, the primary pane clearing the peek at its bottom. `supportingOpen`/`onToggleSupporting`
 *   control the side sheet's open state and the bottom sheet's expanded one; without `supportingOpen` the layout keeps
 *   its own state (and still reports through the callback).
 * - A slot left empty (`undefined`/`null`) takes no room.
 *
 * Slots are usually `<Pane>`s; the layout sizes them (list and supporting 360dp in the theme's tokens,
 * the rest flex; an L2A with `fixedPane` PANE.DETAIL fixes the detail and lets the list flex, `fixedPanesOf`),
 * spaces them by 24dp, pads the window by 24dp and tells each its role and whether it is the
 * only pane showing (`usePaneContext`). It paints the window behind the panes the theme's `background`, one color with
 * the navigation rail, the panes their roles' surface containers on it (`Pane`; m3 parts of layout, containment:
 * explicit grouping by «distinct colors», as m3's list-detail example; the window as in staging, owner 2026-12-02). The window's sides clear their own safe-area insets before the margin (a
 * phone on its side), and the panes, inside them, get no side inset of their own; a full-bleed pane keeps the screen's.
 * `flush` drops the window padding while one pane shows, for a host whose single pane is then a full-bleed screen (a
 * phone app keeping its edge-to-edge look, a destination beside a collapsed navigation rail); each pane learns it from
 * `usePaneContext().fullBleed` and then draws no surface (`Pane surface={false}`). Without it a single pane keeps the
 * window's margins.
 * The layout owns the window's margin: a pane within it tells its content so (`LayoutContext.inPane`), and a `Body` or
 * `ScreenWrapper.Container` there adds the pane's own inset, 16, not the margin again (`useSideInset`, owner
 * 2026-12-02); a list item there keeps its own MD3 insets.
 * `keepMounted` keeps a list or detail pane that one-pane windows hide mounted (not drawn) once it has been drawn: the
 * list keeps its scroll position, and a detail holding its own navigator keeps its state, as a pushed screen would; a
 * pane never drawn yet mounts only when it shows.
 * The primary pane is one keyed element through every window size, so what it holds (a map, a form) keeps its instance
 * and state; the supporting pane keeps its own while it stays a pane (beside or below), and mounts again inside the
 * compact bottom sheet, so a host keeps the state it must not lose above it.
 * `header` is the screen's top app bar, at the top of the screen above the panes, the window's width (m3 bars «frame
 * the main content»; owner 2026-12-02: the top app bar on every page, at the top as a single-pane feed's). It shows
 * while the list or primary pane does; a detail shown alone has its own bar, with its way back to the list. While it
 * shows it clears the top inset, so the panes get none. It stands on the window's color where the panes keep the
 * window's margins, the screen's where the pane is full-bleed (`usePaneSurfaceColor`). With a `header` the layout keeps
 * one tree whether it shows or not, so hiding it never remounts a pane.
 *
 * @param {{layout: string, list?: React.ReactNode, detail?: React.ReactNode, primary?: React.ReactNode,
 *     supporting?: React.ReactNode, header?: React.ReactNode, activePane?: string, onBack?: () => void,
 *     supportingOpen?: boolean, onToggleSupporting?: (open: boolean) => void, supportingLabel?: string,
 *     supportingPlacement?: string, fixedPane?: string, flush?: boolean, keepMounted?: boolean, testID?: string}}
 *     props `supportingLabel` names the sheet; testIDs `<testID>`, `<testID>-<pane>`, `<testID>-supporting-sheet`,
 *     `<testID>-header` (default `pane-layout`)
 */
const PaneLayout = ({
    layout,
    list,
    detail,
    primary,
    supporting,
    header,
    activePane,
    onBack,
    supportingOpen,
    onToggleSupporting,
    supportingLabel,
    supportingPlacement = SUPPORTING_PLACEMENT.TRAILING,
    fixedPane = PANE.LIST,
    flush = false,
    keepMounted = false,
    testID = 'pane-layout',
}) => {
    const { sizeClass, width: windowWidth } = useWindowSizeClass();
    const theme = useAppTheme();
    // Read as the context, not `useSafeAreaInsets`: a layout drawn without a provider has no insets to clear.
    const insets = useContext(SafeAreaInsetsContext) ?? NO_INSETS;
    const metrics = paneMetrics(theme, sizeClass);
    const parentLayout = useLayoutContext();
    const width = useAvailableWidth();
    const options = useMemo(() => ({ supportingPlacement, fixedPane }), [supportingPlacement, fixedPane]);
    const fixedPanes = fixedPanesOf(layout, options);
    const arrangement = fittingArrangement(layout, sizeClass, activePane, width, metrics, options);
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
    // The panes the window has drawn so far (React's state from previous renders, set while rendering): only those
    // stay mounted once hidden (`keepMounted`), so a pane never shown (a link opening a detail on a phone) mounts
    // nothing — no reads, no subscriptions — until it shows.
    const [drawn, setDrawn] = useState(() => new Set(panes));
    if (panes.some((role) => !drawn.has(role))) setDrawn(new Set([...drawn, ...panes]));
    // A flush layout's pane is the whole screen while it is the only one the window draws (a list-detail collapsed to
    // one, or a single-pane layout); the host decides when it is flush (beside what navigation, on what window).
    const fullBleed = flush && panes.length === 1;
    const hasSupporting = supporting !== undefined && supporting !== null;
    // L3's supporting pane collapses into a modal side sheet, opened from the detail pane's header; L2B's into a
    // standard bottom sheet, always on screen, which its own handle drags and expands.
    const sideSheet = hasSupporting && arrangement.supporting === SUPPORTING_MODE.SIDE_SHEET;
    const bottomSheet = hasSupporting && arrangement.supporting === SUPPORTING_MODE.BOTTOM_SHEET;
    const hasHeader = header !== undefined && header !== null;
    const headerShown = hasHeader && panes.some((role) => role !== PANE.DETAIL);

    const contextOf = useMemo(
        () =>
            (role, inSheet, visible = true) => ({
                role,
                inSheet,
                single: arrangement.single,
                fullBleed,
                visible,
                onBack: arrangement.single && role === PANE.DETAIL && onBack ? onBack : null,
                onShowSupporting: sideSheet && role === PANE.DETAIL ? showSupporting : null,
                onCloseSheet: inSheet && sideSheet ? closeSupporting : null,
                supportingMode: arrangement.supporting,
            }),
        [arrangement.single, arrangement.supporting, closeSupporting, fullBleed, onBack, showSupporting, sideSheet]
    );

    const { bottom, left, right } = insets;
    // The header, while it shows, is the one that clears the top inset.
    const top = headerShown ? 0 : insets.top;
    // The peek a compact bottom sheet keeps on screen: MD3's, above the bottom inset the sheet clears itself.
    const peekHeight = metrics.bottomSheetPeekHeight + bottom;
    // A pane inside the window's margins has its sides clear already; a full-bleed one is the screen and keeps them.
    // Under a compact bottom sheet the primary pane's bottom edge is the peek's top (Compose's BottomSheetScaffold gives
    // its content the peek as bottom padding). The providers stay in the tree either way, so a resize across these
    // never remounts a pane.
    const paneInsets = useMemo(
        () => Object.freeze(fullBleed ? { top, bottom, left, right } : { top, bottom, left: 0, right: 0 }),
        [fullBleed, top, bottom, left, right]
    );
    const primaryInsets = useMemo(
        () => (bottomSheet ? Object.freeze({ ...paneInsets, bottom: peekHeight }) : paneInsets),
        [bottomSheet, paneInsets, peekHeight]
    );
    // In the bottom sheet the sheet clears the bottom inset, and its top is nowhere near the window's.
    const sheetInsets = useMemo(() => Object.freeze({ top: 0, bottom: 0, left, right }), [left, right]);

    // Each pane's width, as the styles below lay it out (paneArrangement's rule, `paneSplit`'s arithmetic): inside the
    // window's padding, a fixed pane beside others at `fixedPane`, the flexible ones sharing the rest after the spacers
    // equally; a single or stacked pane, and a hidden one, the whole room.
    const inner = Math.max(0, fullBleed ? width : width - 2 * metrics.margin - left - right);
    // The same rule the slots' styles below follow: in a row, a fixed pane is `fixedPane` wide whatever stands beside
    // it, and the flexible ones share what is left after the spacers.
    const inRow = !arrangement.single && !arrangement.stacked;
    const isFixed = (role) => inRow && fixedPanes.has(role);
    const fixedShown = panes.filter(isFixed).length;
    const flexibleShown = panes.length - fixedShown;
    const flexibleWidth = Math.max(
        0,
        flexibleShown > 0
            ? (inner - (panes.length - 1) * metrics.spacer - fixedShown * metrics.fixedPane) / flexibleShown
            : inner
    );
    // One context value per kind of slot, kept across renders, so a pane's subtree re-renders only when its width
    // changes. A pane within the window's margins tells its content the margin is taken (its own inset instead); a
    // full-bleed pane is the screen, whose content keeps the window's margin.
    const fixedLayout = useLayoutValue(metrics.fixedPane, parentLayout.inBody, !fullBleed);
    const flexibleLayout = useLayoutValue(flexibleWidth, parentLayout.inBody, !fullBleed);
    const innerLayout = useLayoutValue(inner, parentLayout.inBody, !fullBleed);
    const sideSheetLayout = useLayoutValue(Math.min(metrics.sideSheetWidth, windowWidth), parentLayout.inBody);
    // What spans the layout: the compact bottom sheet, the header.
    const spanningLayout = useLayoutValue(width, parentLayout.inBody);
    const layoutOf = (role, visible) => {
        if (!visible) return innerLayout;
        return isFixed(role) ? fixedLayout : flexibleLayout;
    };

    const inPane = (role, visible, content) => (
        <PaneContext.Provider value={contextOf(role, false, visible)}>
            <LayoutContext.Provider value={layoutOf(role, visible)}>
                <SafeAreaInsetsContext.Provider value={role === PANE.PRIMARY ? primaryInsets : paneInsets}>
                    {content}
                </SafeAreaInsetsContext.Provider>
            </LayoutContext.Provider>
        </PaneContext.Provider>
    );

    const hidden =
        keepMounted && arrangement.single
            ? [PANE.LIST, PANE.DETAIL].filter((role) => filled(role) && !panes.includes(role) && drawn.has(role))
            : [];

    // A full-bleed single pane is the screen itself; otherwise the panes stand on the window, the theme's background.
    const windowView = (
        <View
            style={[
                styles.window,
                arrangement.stacked && styles.stacked,
                fullBleed
                    ? styles.fullBleed
                    : {
                          padding: metrics.margin,
                          paddingLeft: left + metrics.margin,
                          paddingRight: right + metrics.margin,
                          backgroundColor: theme.colors.background,
                      },
            ]}
            testID={testID}
        >
            {/* Shown and hidden panes are one keyed list: React matches keys only among siblings of one array, so a
                pane moving between drawn and hidden (a phone opening a row, then going back) keeps its instance. */}
            {[...panes, ...hidden].map((role, index) =>
                index < panes.length ? (
                    <View
                        key={role}
                        testID={`${testID}-${role}`}
                        style={[
                            // Stacked panes are flexible (MD3: the supporting pane below is «flexible»), sharing the
                            // height equally, RNC's rule for flexible panes (`paneSplit`'s weight 1).
                            isFixed(role) ? [styles.fixed, { width: metrics.fixedPane }] : styles.flex,
                            index > 0 &&
                                (arrangement.stacked ? { marginTop: metrics.spacer } : { marginLeft: metrics.spacer }),
                        ]}
                    >
                        {inPane(role, true, slots[role])}
                    </View>
                ) : (
                    <View key={role} testID={`${testID}-${role}-hidden`} style={styles.hidden}>
                        {inPane(role, false, slots[role])}
                    </View>
                )
            )}
            {sideSheet ? (
                <SideSheet
                    visible={open}
                    onDismiss={closeSupporting}
                    accessibilityLabel={supportingLabel}
                    testID={`${testID}-${PANE.SUPPORTING}-sheet`}
                >
                    <PaneContext.Provider value={contextOf(PANE.SUPPORTING, true)}>
                        {/* The side sheet's own width, as SideSheet sizes it. */}
                        <LayoutContext.Provider value={sideSheetLayout}>{supporting}</LayoutContext.Provider>
                    </PaneContext.Provider>
                </SideSheet>
            ) : null}
            {bottomSheet ? (
                <StandardBottomSheet
                    expanded={open}
                    onExpandedChange={setOpen}
                    peekHeight={peekHeight}
                    bottomInset={bottom}
                    accessibilityLabel={supportingLabel}
                    testID={`${testID}-${PANE.SUPPORTING}-sheet`}
                >
                    <PaneContext.Provider value={contextOf(PANE.SUPPORTING, true)}>
                        {/* The bottom sheet spans the layout. */}
                        <LayoutContext.Provider value={spanningLayout}>
                            <SafeAreaInsetsContext.Provider value={sheetInsets}>
                                {supporting}
                            </SafeAreaInsetsContext.Provider>
                        </LayoutContext.Provider>
                    </PaneContext.Provider>
                </StandardBottomSheet>
            ) : null}
        </View>
    );
    if (!hasHeader) return windowView;
    // The header's slot keeps its place when it hides, so the window after it stays the same element.
    return (
        <View style={styles.screen}>
            {headerShown ? (
                <View testID={`${testID}-header`}>
                    <PaneSurfaceContext.Provider value={fullBleed ? null : theme.colors.background}>
                        {/* The header spans the layout. */}
                        <LayoutContext.Provider value={spanningLayout}>{header}</LayoutContext.Provider>
                    </PaneSurfaceContext.Provider>
                </View>
            ) : null}
            {windowView}
        </View>
    );
};

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        minWidth: 0,
    },
    window: {
        flex: 1,
        flexDirection: 'row',
        minWidth: 0,
    },
    stacked: {
        flexDirection: 'column',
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
