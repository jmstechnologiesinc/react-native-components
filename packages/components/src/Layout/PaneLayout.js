import React, {
    Activity,
    createRef,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { isWeb } from '../accessibility';
import { useAppTheme } from '../Theme/appTheme';

import { LayoutContext, sideInsetOf, useAvailableWidth, useLayoutContext, useLayoutValue } from './LayoutContext';
import { LAYOUT, PANE, SUPPORTING_MODE, SUPPORTING_PLACEMENT, paneMetrics, sizeClassOf } from './metrics';
import { PaneSurfaceContext, PaneSurfaceProvider } from './Pane';
import { PaneContext } from './PaneContext';
import { surfaceColor, surfaceConfigOf } from './surfaces';
import { fittingArrangement, fixedPanesOf, rowWidths } from './paneArrangement';
import SideSheet, { sideSheetWidthOf } from './SideSheet';
import StandardBottomSheet from './StandardBottomSheet';
import { useWindowSnapshot } from './useWindowSize';
import { useSizeClass } from './useWindowSizeClass';

const NO_INSETS = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

// The panes each layout draws (`paneArrangement`), for the notice about a slot it never draws.
const LAYOUT_PANES = Object.freeze({
    [LAYOUT.L1]: [PANE.PRIMARY],
    [LAYOUT.L2A]: [PANE.LIST, PANE.DETAIL],
    [LAYOUT.L2B]: [PANE.PRIMARY, PANE.SUPPORTING],
    [LAYOUT.L3]: [PANE.LIST, PANE.DETAIL, PANE.SUPPORTING],
});

const SINGLE_PANES = [PANE.LIST, PANE.DETAIL];

/**
 * What in a layout's input it would otherwise ignore or fall back from without a word (an unknown `layout` throws in
 * `paneArrangement`): read in development only (CH-44, F-31), nothing changes in production.
 *
 * @returns {string[]} one notice per problem
 */
const invalidInputOf = ({ layout, filledRoles, activePane, supportingPlacement, fixedPane }) => {
    const notices = [];
    const roles = LAYOUT_PANES[layout] ?? [];
    filledRoles
        .filter((role) => !roles.includes(role))
        .forEach((role) => notices.push(`the ${role} slot is not a pane of ${layout}: it is never drawn`));
    if (activePane !== undefined && !SINGLE_PANES.includes(activePane)) {
        notices.push(`activePane ${activePane} is neither PANE.LIST nor PANE.DETAIL: the list shows`);
    }
    if (!Object.values(SUPPORTING_PLACEMENT).includes(supportingPlacement)) {
        notices.push(`supportingPlacement ${supportingPlacement} is not a SUPPORTING_PLACEMENT: it trails`);
    }
    if (!SINGLE_PANES.includes(fixedPane)) {
        notices.push(`fixedPane ${fixedPane} is neither PANE.LIST nor PANE.DETAIL: the list is fixed`);
    }
    return notices;
};

// The first heading shown in a pane's view on the web (react-native-web draws a heading, Paper's app bar title
// included, as `role="heading"`). A native stack in the pane keeps its other screens in the DOM with `display: none`
// (@react-navigation/native-stack NativeStackView), whose headings have no box (`getClientRects`) and take no focus.
const headingIn = (node) =>
    Array.from(node?.querySelectorAll?.('[role="heading"]') ?? []).find(
        (element) => element.getClientRects().length > 0
    ) ?? null;

// Focus moved by the layout, never a new tab stop: an element that is not focusable gets `tabindex="-1"` (focusable
// from script only), as `useModalFocus` does for a sheet without a focusable child.
const focusElement = (element) => {
    if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1');
    element.focus();
};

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
 *   arrow that calls `onBack`. When one pane takes the other's place there, focus follows (owner D4, WCAG 2.4.3;
 *   CH-34, F-10), never on the first render nor on a window change: going to the detail, to the first heading shown
 *   in it (a native stack's hidden screens skipped); back to the list, to the item that had focus when it was left if
 *   it is still there (a kept-mounted list), else the list's first heading shown or the layout header's; with no
 *   heading shown, to the pane itself. On the web through the elements themselves (a heading or the pane gets
 *   `tabindex="-1"`, no tab stop); on native the shown pane's view gets the screen reader's focus
 *   (`AccessibilityInfo.sendAccessibilityEvent`), unverified on a device (Rev 6 §14), and native has no way to read
 *   what had focus, so there is no return to the item.
 * - L3's collapsed supporting pane opens in a modal `SideSheet` from a button that `PaneHeader` adds to the detail
 *   pane. L2B's supporting pane (MD3's canonical supporting pane) stands beside the primary one from expanded windows,
 *   on `supportingPlacement`'s side (a SUPPORTING_PLACEMENT, trailing by default); below it on medium windows, the two
 *   stacked; and on compact windows in a standard bottom sheet over it (`StandardBottomSheet`), collapsed to MD3's peek
 *   or expanded to its content, the primary pane clearing the peek at its bottom. `supportingOpen`/`onToggleSupporting`
 *   control the side sheet's open state and the bottom sheet's expanded one; without `supportingOpen` the layout keeps
 *   its own state (and still reports through the callback). When the window moves the supporting pane to another
 *   presentation (a sheet to beside, below to a sheet), the sheet is closed (`onToggleSupporting(false)`; owner D5,
 *   CH-51, F-20): back in sheet mode it does not reappear over the screen. What the panes hold stays theirs.
 * - A slot left empty (`undefined`/`null`) takes no room.
 *
 * Slots are usually `<Pane>`s; the layout sizes them (list and supporting 360dp in the theme's tokens,
 * the rest flex; an L2A with `fixedPane` PANE.DETAIL fixes the detail and lets the list flex, `fixedPanesOf`),
 * spaces them by 24dp, pads the window by its margin (MD3's 16 on a compact window, 24 from medium up; in a nested
 * layout the outer pane's inset, below; none on top under a shown `header`) and tells each its width (`rowWidths`),
 * its role and whether it is the only pane showing (`usePaneContext`). Its colors are a SurfaceConfig (`surfaces.js`: its `surfaces` prop, a
 * module-level constant, else `theme.surfaces`, the product theme's, else the generic V1; final review revision §2.2,
 * mandate §11), painted by role, never by
 * position (§2.3): under one column (one pane, or panes stacked) the window is `oneColumnWindow` and the panes have no
 * color of their own; beside two or more the window is `window` and each pane its slot's role (`list`, `detail`,
 * `primary`, `supporting`; null: none, it shows the window), so `supportingPlacement` changes the order only (m3 parts
 * of layout, containment: explicit grouping by «distinct colors»). A layout inside another's pane
 * (`LayoutContext.inPane`) paints no window and leaves its panes unpainted: they, and its `header`, stand on the outer
 * pane's color (`Pane`'s PaneSurfaceContext), unless it is given its own `surfaces` prop (§2.3 rule 3). The config's `navigation` is not the layout's: only the navigation host reads it
 * (`useAdaptiveNavigation`, through `theme.surfaces`), as a screen's layout cannot reach the host above it (§2.2). The window's sides clear their own safe-area insets before the margin (a
 * phone on its side), and the panes, inside them, get no side inset of their own; a full-bleed pane keeps the screen's.
 * `flush` drops the window padding while one pane shows (or `supportingBelow`'s one scroll), for a host whose single
 * pane is then a full-bleed screen (a
 * phone app keeping its edge-to-edge look, a destination beside a collapsed navigation rail); each pane learns it from
 * `usePaneContext().fullBleed` and then draws no surface (`Pane surface={false}`). Without it a single pane keeps the
 * window's margins.
 * The layout owns the window's margin: a pane within it tells its content so (`LayoutContext.inPane`), and a `Body` or
 * `ScreenWrapper.Container` there adds the pane's own inset, 16, not the margin again (`useSideInset`, owner
 * 2026-12-02), as does a list item (`useListInsets`). The supporting pane's sheets hold their content the same way (16,
 * owner D3). A layout inside another's pane (`inPane`) is nested: it pads its window by that pane's inset, 16, not the
 * window's margin again (`sideInsetOf`), and arranges its panes by its own width's class, not the window's (CN-25).
 * `keepMounted` keeps a list or detail pane that one-pane windows hide mounted (not drawn) once it has been drawn: the
 * list keeps its scroll position, and a detail holding its own navigator keeps its state, as a pushed screen would; a
 * pane never drawn yet mounts only when it shows. A hidden pane is React's hidden `<Activity>` (react.dev/reference/
 * react/Activity): its state stays, its effects are cleaned up until it shows again (no subscriptions, no reads while
 * hidden), and it renders after what shows. `preMount` (with `keepMounted`) mounts the list and the detail from the
 * first frame, the hidden one pre-rendered (react.dev, Activity › Pre-rendering content that's likely to become
 * visible): a detail that must be ready before its first row is chosen (the store's product, owner 2026-12-03).
 * The primary pane is one keyed element through every window size, so what it holds (a map, a form) keeps its instance
 * and state; the supporting pane keeps its own while it stays a pane (beside or below), and mounts again inside the
 * compact bottom sheet, so a host keeps the state it must not lose above it.
 * `header` is the screen's top app bar, at the top of the screen above the panes, the window's width (m3 bars «frame
 * the main content»; owner 2026-12-02: the top app bar on every page, at the top as a single-pane feed's). It shows
 * while the list or primary pane does; a detail shown alone has its own bar, with its way back to the list. While it
 * shows it clears the top inset, so the panes get none. It stands on the window's color (`usePaneSurfaceColor`), the
 * config's `oneColumnWindow` under one column, its `window` beside two or more, the outer pane's in a nested layout
 * (§2.3 rules 3 and 7). The layout keeps one tree whether it shows or not: a hidden header stays mounted (a hidden
 * `<Activity>`, as a hidden pane), so hiding it never remounts it or a pane, and the window stands in the same wrapper
 * with or without a `header`, so giving or taking the prop never remounts a pane either.
 *
 * Providers it needs (CH-43, F-30): react-native-paper's `Provider` (the theme; the Portal host the side sheet opens
 * in, without which Paper's `Portal` throws; and a safe-area context, Paper's own when the app has none); the compact
 * bottom sheet is @gorhom/bottom-sheet's, which needs react-native-gesture-handler's `GestureHandlerRootView` and
 * Reanimated. Without any safe-area context the layout clears no insets and says so in development. In development
 * it also says what in its input it would otherwise ignore (CH-44, F-31: a slot its `layout` never draws, an unknown
 * `activePane`, `supportingPlacement` or `fixedPane`).
 *
 * `supportingBelow` (L2B) puts the supporting pane below the primary one on compact windows as on medium ones, in
 * place of the bottom sheet (m3 supporting pane: «The supporting pane should appear below the focus pane» on both; a
 * bottom sheet «can be useful», an option, kept as the default for a primary pane that fills the window, a map). Below
 * it, the two panes keep their content's height in one scroll, the supporting pane's content after the primary one's,
 * as one column reads (the panes learn it from `usePaneContext().inLayoutScroll`: their content does not scroll on its
 * own). `supportingFooter` is the supporting pane's action bar (a `PaneFooter`): beside the primary pane, or in a
 * sheet, the supporting slot's `Pane` draws it at its bottom (PaneContext `footer`); below the primary pane the layout
 * pins it at the bottom of the window, under the scroll, so the action stays on screen («buttons should be close to the
 * content they're affecting», m3 spacing). Pinned, it spans the window between the side safe-area insets and clears
 * the bottom one.
 *
 * @param {{layout: string, list?: React.ReactNode, detail?: React.ReactNode, primary?: React.ReactNode,
 *     supporting?: React.ReactNode, header?: React.ReactNode, headerOverContent?: boolean, activePane?: string,
 *     onBack?: () => void,
 *     supportingOpen?: boolean, onToggleSupporting?: (open: boolean) => void, supportingLabel?: string,
 *     supportingPlacement?: string, supportingBelow?: boolean, supportingFooter?: React.ReactNode,
 *     fixedPane?: string, flush?: boolean, keepMounted?: boolean, preMount?: boolean,
 *     testID?: string, surfaces?: object}}
 *     props `headerOverContent` lays the shown `header` over the top of the panes instead of above them, so media
 *     at the top of a full-bleed pane reaches the screen's top edge under a bar that has no container until its
 *     content scrolls under it (PaneHeader `transparent`; m3 top app bar «On scroll, apply a fill color»; the
 *     store's photo, owner 2026-12-04); `supportingLabel` names the sheet; `surfaces` a SurfaceConfig (`SURFACES`, `surfaces.js`); testIDs `<testID>`, `<testID>-<pane>`, `<testID>-supporting-sheet`,
 *     `<testID>-header` (default `pane-layout`)
 */
const PaneLayout = ({
    layout,
    list,
    detail,
    primary,
    supporting,
    header,
    headerOverContent = false,
    activePane,
    onBack,
    supportingOpen,
    onToggleSupporting,
    supportingLabel,
    supportingPlacement = SUPPORTING_PLACEMENT.TRAILING,
    supportingBelow = false,
    supportingFooter,
    fixedPane = PANE.LIST,
    flush = false,
    keepMounted = false,
    preMount = false,
    testID = 'pane-layout',
    // A SurfaceConfig (module constant), over the theme's (`theme.surfaces`) and the generic V1 (§2.2 level 1).
    surfaces,
}) => {
    // The class decides the arrangement; the width is the one given (`useAvailableWidth`): neither renders on a height
    // change.
    const windowClass = useSizeClass();
    const parentLayout = useLayoutContext();
    const width = useAvailableWidth();
    // A layout inside another's pane (`inPane`) arranges its panes in the room it is given, its own width's class:
    // that is local, not the window's (CN-25, owner D14); the window's class decides the window's own layout.
    const sizeClass = parentLayout.inPane ? sizeClassOf(width) : windowClass;
    const theme = useAppTheme();
    // Read as the context, not `useSafeAreaInsets` (which throws): a layout drawn without a provider has no insets to
    // clear, and says so in development (CH-43).
    const safeArea = useContext(SafeAreaInsetsContext);
    const hasSafeArea = safeArea !== null;
    const insets = safeArea ?? NO_INSETS;
    useEffect(() => {
        if (__DEV__ && !hasSafeArea) {
            console.warn(
                'PaneLayout: no safe-area context above it (react-native-paper’s Provider or ' +
                    'react-native-safe-area-context’s SafeAreaProvider): its window clears no safe-area insets.'
            );
        }
    }, [hasSafeArea]);
    const metrics = paneMetrics(theme, sizeClass);
    // The window's margin, or inside another's pane that pane's own inset (16), as a `Body` there has it: the one side
    // inset rule (`sideInsetOf`; CH-07, F-67).
    const margin = sideInsetOf(parentLayout, metrics);
    const { bottom, left, right } = insets;
    // The room the panes share inside the margins and the sides' safe-area insets: the width the fit checks and the
    // panes are told (F-18, N-15; a full-bleed pane, below, is the whole width instead). A full-bleed layout shows one
    // pane, which always fits, so the fit reads the room within the margins.
    const room = Math.max(0, width - 2 * margin - left - right);
    // The side sheet is never wider than the window (`sideSheetWidthOf`, as SideSheet sizes itself).
    const sideSheetWidth = useWindowSnapshot((window) => sideSheetWidthOf(metrics, window.width));
    // Read by pure functions only: no identity to keep (CH-15, F-55).
    const options = { supportingPlacement, supportingBelow, fixedPane };
    const fixedPanes = fixedPanesOf(layout, options);
    const arrangement = fittingArrangement(layout, sizeClass, activePane, room, metrics, options);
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
    // Leaving a presentation closes the sheet (owner D5, CH-51): a modal side sheet left open at large does not
    // reappear after a round trip through extra-large, nor an expanded compact sheet after medium. Only the open state
    // resets; the panes, and what they hold, are untouched.
    const supportingMode = arrangement.supporting;
    const supportingModeRef = useRef(supportingMode);
    useEffect(() => {
        if (supportingModeRef.current === supportingMode) return;
        supportingModeRef.current = supportingMode;
        if (open) setOpen(false);
    }, [supportingMode, open, setOpen]);

    const slots = { [PANE.LIST]: list, [PANE.DETAIL]: detail, [PANE.PRIMARY]: primary, [PANE.SUPPORTING]: supporting };
    const filled = (role) => slots[role] !== undefined && slots[role] !== null;
    const panes = arrangement.panes.filter(filled);
    const filledRoles = Object.keys(slots).filter(filled).join(',');
    useEffect(() => {
        if (!__DEV__) return;
        const roles = filledRoles.split(',').filter(Boolean);
        invalidInputOf({ layout, filledRoles: roles, activePane, supportingPlacement, fixedPane }).forEach((notice) =>
            console.warn(`PaneLayout: ${notice}`)
        );
    }, [layout, filledRoles, activePane, supportingPlacement, fixedPane]);
    // The panes the window has drawn so far (React's state from previous renders, set while rendering): only those
    // stay mounted once hidden (`keepMounted`), so a pane never shown (a link opening a detail on a phone) mounts
    // nothing — no reads, no subscriptions — until it shows; with `preMount` the list and the detail count as drawn
    // from the start.
    const [drawn, setDrawn] = useState(
        () => new Set(preMount && keepMounted ? [...panes, PANE.LIST, PANE.DETAIL].filter(filled) : panes)
    );
    if (panes.some((role) => !drawn.has(role))) setDrawn(new Set([...drawn, ...panes]));
    const hasSupporting = supporting !== undefined && supporting !== null;
    // L3's supporting pane collapses into a modal side sheet, opened from the detail pane's header; L2B's into a
    // standard bottom sheet, always on screen, which its own handle drags and expands.
    const sideSheet = hasSupporting && arrangement.supporting === SUPPORTING_MODE.SIDE_SHEET;
    const bottomSheet = hasSupporting && arrangement.supporting === SUPPORTING_MODE.BOTTOM_SHEET;
    // `supportingBelow`'s one scroll, while the supporting pane is below the primary one; its footer pinned under it.
    const scrollBelow = supportingBelow && hasSupporting && arrangement.supporting === SUPPORTING_MODE.BELOW;
    // A flush layout's pane is the whole screen while it is the only one the window draws (a list-detail collapsed to
    // one, or a single-pane layout), and so are the panes of `supportingBelow`'s one scroll, which the window draws as
    // one screen (owner, 2026-12-04: «en pantalla pequeña el list se expande de lado a lado»); the host decides when it
    // is flush (beside what navigation, on what window).
    const fullBleed = flush && (panes.length === 1 || scrollBelow);
    const footer =hasSupporting && supportingFooter !== undefined && supportingFooter !== null ? supportingFooter : null;
    const pinnedFooter = scrollBelow ? footer : null;
    const hasHeader = header !== undefined && header !== null;
    const headerShown = hasHeader && panes.some((role) => role !== PANE.DETAIL);
    // Panes are painted by their slot's role, never their position (final review revision §2.3). One column (one pane,
    // or panes stacked): the window is `oneColumnWindow`, the panes unpainted. Two or more: the window is `window`, each
    // pane its role's ColorRef (null: unpainted, it shows the window). A layout inside a pane of another (`inPane`)
    // paints no window and inherits: its panes are unpainted, standing on the outer pane, unless it is given its own
    // `surfaces` prop (the prop alone, not `theme.surfaces`; §2.3 rule 3). The config's `navigation` is never read
    // here: it belongs to the navigation host (§2.2).
    const config = surfaceConfigOf(theme, surfaces);
    const oneColumn = panes.length === 1 || arrangement.stacked;
    const nested = parentLayout.inPane && surfaces === undefined;
    let windowSurface = oneColumn ? config.oneColumnWindow : config.window;
    if (nested) windowSurface = null;
    const rolesPainted = !oneColumn && !nested;
    // What a nested layout stands on (the outer pane's or sheet's color), for its header, as its panes inherit it.
    const outerSurface = useContext(PaneSurfaceContext);

    // Each pane's PaneContext value, one frozen object per `role|inSheet|visible` kept until a dependency changes, so a
    // consumer re-renders only when what it reads changes (react.dev `useContext`: memoize the value, compared by
    // `Object.is`), not on every render of the layout (a window step, a sheet toggle). `config` is the SurfaceConfig's
    // identity (a module constant or the theme's), so a new config gives new values. `supportingOpen`, the side sheet's
    // open state for the detail's show button (`PaneHeader`'s `aria-expanded`, CH-36), is an argument and part of the
    // key, so a sheet toggle gives the detail its other value and leaves every other pane's alone.
    const contextOf = useMemo(() => {
        const values = new Map();
        return (role, inSheet, visible = true, sheetOpen = false) => {
            const key = `${role}|${inSheet}|${visible}|${sheetOpen}`;
            if (!values.has(key)) {
                values.set(
                    key,
                    Object.freeze({
                        paneSurface: rolesPainted ? config[role] ?? null : null,
                        windowSurface,
                        role,
                        inSheet,
                        single: arrangement.single,
                        fullBleed,
                        visible,
                        onBack: arrangement.single && role === PANE.DETAIL && onBack ? onBack : null,
                        onShowSupporting: sideSheet && role === PANE.DETAIL ? showSupporting : null,
                        supportingOpen: sheetOpen,
                        onCloseSheet: inSheet && sideSheet ? closeSupporting : null,
                        supportingMode: arrangement.supporting,
                        inLayoutScroll: scrollBelow && !inSheet,
                        footer: null,
                    })
                );
            }
            return values.get(key);
        };
    }, [
        arrangement.single,
        arrangement.supporting,
        closeSupporting,
        config,
        fullBleed,
        rolesPainted,
        onBack,
        scrollBelow,
        showSupporting,
        sideSheet,
        windowSurface,
    ]);
    // The supporting pane's value with the footer its `Pane` draws (beside the primary pane, or in a sheet): a new
    // value when the footer is, as the footer is the host's element of this render.
    const supportingContextOf = (inSheet) => {
        const base = contextOf(PANE.SUPPORTING, inSheet);
        return footer && !pinnedFooter ? { ...base, footer } : base;
    };

    // The header, while it shows, is the one that clears the top inset.
    const top = headerShown ? 0 : insets.top;
    // The peek a compact bottom sheet keeps on screen: MD3's, above the bottom inset the sheet clears itself.
    const peekHeight = metrics.bottomSheetPeekHeight + bottom;
    // A pane inside the window's margins has its sides clear already; a full-bleed one is the screen and keeps them.
    // Under a compact bottom sheet the primary pane's bottom edge is the peek's top (Compose's BottomSheetScaffold gives
    // its content the peek as bottom padding). The providers stay in the tree either way, so a resize across these
    // never remounts a pane.
    // A pinned footer clears the bottom inset itself, so the panes scrolling above it have none to clear.
    const paneBottom = pinnedFooter ? 0 : bottom;
    const paneInsets = useMemo(
        () =>
            Object.freeze(
                fullBleed
                    ? { top, bottom: paneBottom, left, right }
                    : { top, bottom: paneBottom, left: 0, right: 0 }
            ),
        [fullBleed, top, paneBottom, left, right]
    );
    const primaryInsets = useMemo(
        () => (bottomSheet ? Object.freeze({ ...paneInsets, bottom: peekHeight }) : paneInsets),
        [bottomSheet, paneInsets, peekHeight]
    );
    // In the bottom sheet the sheet clears the bottom inset, and its top is nowhere near the window's.
    const sheetInsets = useMemo(() => Object.freeze({ top: 0, bottom: 0, left, right }), [left, right]);

    // Each pane's width, as the styles below draw it: in a row, `rowWidths` (a fixed pane `fixedPane` wide whatever
    // stands beside it, the flexible ones sharing the rest after the spacers); one pane, panes stacked (each the whole
    // width: F-03), and a hidden pane, the whole room; a full-bleed pane the whole width.
    const inner = fullBleed ? width : room;
    const inRow = !arrangement.single && !arrangement.stacked;
    const isFixed = (role) => inRow && fixedPanes.has(role);
    const sizes = panes.map((role) => ({ fixed: isFixed(role) }));
    const widths = inRow ? rowWidths(inner, sizes, metrics) : panes.map(() => inner);
    // PaneLayout's flexible panes are weight 1: those in a row are equally wide.
    const flexibleWidth = widths.find((_, index) => !sizes[index].fixed) ?? inner;
    // One context value per kind of slot, kept across renders, so a pane's subtree re-renders only when its width
    // changes. A pane within the window's margins tells its content the margin is taken (its own inset instead); a
    // full-bleed pane is the screen, whose content keeps the window's margin. Whether the pane has a color of its own
    // is its `Pane`'s to tell (`unpaintedPane`), not an outer pane's.
    // (`useLayoutValue`: the parent's `inBody`, no `paneSlot`.)
    const slotOf = { inPane: !fullBleed, unpaintedPane: false };
    const fixedLayout = useLayoutValue(parentLayout, { ...slotOf, width: metrics.fixedPane });
    const flexibleLayout = useLayoutValue(parentLayout, { ...slotOf, width: flexibleWidth });
    const innerLayout = useLayoutValue(parentLayout, { ...slotOf, width: inner });
    // A pane in `supportingBelow`'s one scroll stands in a column whose height is its content's: its `Pane` grows from
    // its content (`paneSlot`, as under `Panes`), never `flex: 1`, which would collapse it there.
    const belowLayout = useLayoutValue(parentLayout, { ...slotOf, width: inner, paneSlot: true });
    // A sheet holds the supporting pane: its content takes the pane's own inset, 16, as the inline pane's does (owner
    // D3; CH-09, F-66), whatever the window's margin. A component's own sheet padding (SheetHeader's) is its own.
    const sideSheetLayout = useLayoutValue(parentLayout, { width: sideSheetWidth, inPane: true, unpaintedPane: false });
    // The compact bottom sheet spans the layout.
    const bottomSheetLayout = useLayoutValue(parentLayout, { width, inPane: true, unpaintedPane: false });
    // The header spans the layout, on the window's side inset: the window's margin, or in a nested layout the outer
    // pane's inset, as the layout's own margin (CH-07).
    const headerLayout = useLayoutValue(parentLayout, { width });
    const layoutOf = (role, visible) => {
        if (!visible) return innerLayout;
        if (scrollBelow) return belowLayout;
        return isFixed(role) ? fixedLayout : flexibleLayout;
    };

    const inPane = (role, visible, content) => (
        <PaneContext.Provider
            value={
                role === PANE.SUPPORTING
                    ? supportingContextOf(false)
                    : contextOf(role, false, visible, sideSheet && role === PANE.DETAIL && open)
            }
        >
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

    // Focus on a single-pane swap (owner D4; CH-34). The list's and the detail's views (one instance each, shown or
    // hidden) and the header's, where their headings are; what had focus in a pane when it was left, to go back to.
    const [paneRefs] = useState(() => ({ [PANE.LIST]: createRef(), [PANE.DETAIL]: createRef() }));
    const headerRef = useRef(null);
    const focusOrigins = useRef({});
    // The element that last took focus on the web. By the time the commit that hides the pane left runs its layout
    // effects, the browser can already have moved that pane's focus to the body (HTML's focus fixup for an element no
    // longer rendered): seen in Chrome from a list's second swap on, where React's own focus restoration in that
    // commit already found the body focused (F-10).
    const lastFocused = useRef(null);
    useEffect(() => {
        if (!isWeb() || typeof document === 'undefined') return undefined;
        const remember = (event) => {
            lastFocused.current = event.target;
        };
        const subscribed = document;
        subscribed.addEventListener('focusin', remember, true);
        return () => subscribed.removeEventListener('focusin', remember, true);
    }, []);
    const shownPane = arrangement.single ? panes[0] ?? null : null;
    const shownPaneRef = useRef(shownPane);
    // A layout effect: it runs in the commit that hides the pane left, so what had focus there can still be found.
    useLayoutEffect(() => {
        const previous = shownPaneRef.current;
        shownPaneRef.current = shownPane;
        // Only a swap of the one pane shown: not the first render, not a window change to or from several panes.
        if (previous === null || shownPane === null || previous === shownPane) return;
        const node = paneRefs[shownPane]?.current;
        if (!isWeb()) {
            if (node) AccessibilityInfo.sendAccessibilityEvent(node, 'focus');
            return;
        }
        if (typeof document === 'undefined') return;
        const leftNode = paneRefs[previous]?.current;
        // What has focus, or, once the browser has moved it to the body, what last took it.
        const active = document.activeElement;
        const focused = active && active !== document.body ? active : lastFocused.current;
        focusOrigins.current[previous] = leftNode?.contains?.(focused) ? focused : null;
        const origin = focusOrigins.current[shownPane];
        focusOrigins.current[shownPane] = null;
        if (origin && node?.contains?.(origin)) {
            origin.focus();
            return;
        }
        // The list's own heading, or the layout header's above it (shown with the list, hidden with a detail); with no
        // heading shown, the pane itself, so focus never stays on what the swap hid.
        const heading = headingIn(node) ?? (shownPane === PANE.DETAIL ? null : headingIn(headerRef.current));
        if (heading) focusElement(heading);
        else if (node) focusElement(node);
    }, [shownPane, paneRefs]);

    // A full-bleed single pane is the screen itself; otherwise the panes stand on the window, within its margins. The
    // window has its color either way (`windowSurface`), except inside another layout's pane, where it has none.
    // Kept in the inline padding with the other sides: on web an inline padding beats a StyleSheet class.
    // MD3's window margins are the leading and trailing ones; a margin above and below shows only where a pane has a
    // color of its own, whose rounded corners it keeps clear of the window's edges (owner, 2026-12-04). Unpainted
    // panes run from the window's top edge (their own app bar, or the screen's, frames them) to its bottom edge, as
    // their content scrolls under it. Under the layout's header the panes start at its bottom edge either way.
    const anyPainted = rolesPainted && panes.some((role) => config[role] != null);
    const topMargin = headerShown || !anyPainted ? 0 : margin;
    const bottomMargin = anyPainted ? margin : 0;
    // Shown and hidden panes are one keyed list: React matches keys only among siblings of one array, so a pane moving
    // between drawn and hidden (a phone opening a row, then going back) keeps its instance; each is an Activity,
    // visible or hidden, so the same tree only changes its mode.
    const paneViews = [...panes, ...hidden].map((role, index) =>
        index < panes.length ? (
            <View
                key={role}
                ref={paneRefs[role]}
                // A native view of its own, the screen reader's focus target on a swap (CH-34).
                collapsable={false}
                testID={`${testID}-${role}`}
                style={[
                    // Stacked panes are flexible (MD3: the supporting pane below is «flexible»), sharing the height
                    // equally, RNC's rule for flexible panes (`paneSplit`'s weight 1); in `supportingBelow`'s one
                    // scroll each keeps its content's height.
                    !scrollBelow && (isFixed(role) ? [styles.fixed, { width: metrics.fixedPane }] : styles.flex),
                    index > 0 && (arrangement.stacked ? { marginTop: metrics.spacer } : { marginLeft: metrics.spacer }),
                ]}
            >
                <Activity mode="visible">{inPane(role, true, slots[role])}</Activity>
            </View>
        ) : (
            // The hidden pane takes no room (its own view), and React hides what it holds (the Activity).
            <View key={role} ref={paneRefs[role]} testID={`${testID}-${role}-hidden`} style={styles.hidden}>
                <Activity mode="hidden">{inPane(role, false, slots[role])}</Activity>
            </View>
        )
    );
    // `supportingBelow`'s one scroll: the window's margins pad the scrolled content, so the scroll and the pinned footer
    // under it span the window (between the side safe-area insets); full bleed, nothing pads it but the bottom inset
    // without a pinned footer: its panes are the screen and keep its insets and margins themselves. Moving between this and the panes beside each other
    // (a window crossing medium and expanded) draws the panes in another parent: what they hold mounts again, so a
    // host keeps the state it must not lose above the layout, as with the compact bottom sheet.
    const belowView = (
        <>
            <ScrollView
                style={styles.flex}
                contentContainerStyle={
                    fullBleed
                        ? { paddingBottom: paneBottom }
                        : {
                              paddingLeft: left + margin,
                              paddingRight: right + margin,
                              // Without a pinned footer the scroll's end clears the window's bottom inset itself.
                              paddingBottom: bottomMargin + paneBottom,
                          }
                }
                alwaysBounceVertical={false}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                testID={`${testID}-scroll`}
            >
                {paneViews}
            </ScrollView>
            {pinnedFooter ? (
                <View testID={`${testID}-footer`} style={{ paddingLeft: left, paddingRight: right, paddingBottom: bottom }}>
                    <PaneContext.Provider value={contextOf(PANE.SUPPORTING, false)}>
                        <PaneSurfaceProvider
                            color={windowSurface === null ? outerSurface : surfaceColor(theme, windowSurface)}
                        >
                            {/* The pinned footer spans the window, as the header does. */}
                            <LayoutContext.Provider value={headerLayout}>{pinnedFooter}</LayoutContext.Provider>
                        </PaneSurfaceProvider>
                    </PaneContext.Provider>
                </View>
            ) : null}
        </>
    );
    const windowView = (
        <View
            style={[
                styles.window,
                arrangement.stacked && styles.stacked,
                // A full-bleed pane is the screen: no padding at all. MD3's window margins are the leading and
                // trailing ones (m3 breakpoints › Spacing: «a leading and trailing margin of 24dp»); under the
                // layout's header the panes start at its bottom edge, the header framing the top (m3 parts of layout:
                // bars «frame the main content»), with no margin of its own between them.
                !fullBleed &&
                    (scrollBelow
                        ? { paddingTop: topMargin }
                        : {
                              padding: margin,
                              paddingTop: topMargin,
                              paddingBottom: bottomMargin,
                              paddingLeft: left + margin,
                              paddingRight: right + margin,
                          }),
                // A nested layout paints no window (null: no background).
                windowSurface !== null && { backgroundColor: surfaceColor(theme, windowSurface) },
            ]}
            testID={testID}
        >
            {scrollBelow ? belowView : paneViews}
            {sideSheet ? (
                <SideSheet
                    visible={open}
                    onDismiss={closeSupporting}
                    accessibilityLabel={supportingLabel}
                    testID={`${testID}-${PANE.SUPPORTING}-sheet`}
                >
                    <PaneContext.Provider value={supportingContextOf(true)}>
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
                    // Expanded, it stays below the window's top inset (the inset gorhom's wrapper used to read
                    // itself, through a hook that throws without a provider; CH-40, F-30).
                    topInset={insets.top}
                    accessibilityLabel={supportingLabel}
                    testID={`${testID}-${PANE.SUPPORTING}-sheet`}
                >
                    <PaneContext.Provider value={supportingContextOf(true)}>
                        {/* The bottom sheet spans the layout. */}
                        <LayoutContext.Provider value={bottomSheetLayout}>
                            <SafeAreaInsetsContext.Provider value={sheetInsets}>
                                {supporting}
                            </SafeAreaInsetsContext.Provider>
                        </LayoutContext.Provider>
                    </PaneContext.Provider>
                </StandardBottomSheet>
            ) : null}
        </View>
    );
    // The header stays mounted when it hides, as a hidden pane does (React's hidden `<Activity>`, taking no room): a
    // detail shown alone and back never mount its bar again. The wrapper is drawn with or without a `header`, its slot
    // left empty without one, so the window after it stays the same element at the same place whether a host gives
    // the prop or not (F-22).
    return (
        <View style={styles.screen}>
            {hasHeader ? (
                <View
                    ref={headerRef}
                    testID={headerShown ? `${testID}-header` : `${testID}-header-hidden`}
                    style={headerShown ? headerOverContent && styles.overContent : styles.hidden}
                >
                    <Activity mode={headerShown ? 'visible' : 'hidden'}>
                        <PaneSurfaceProvider
                            color={windowSurface === null ? outerSurface : surfaceColor(theme, windowSurface)}
                        >
                            {/* The header spans the layout. */}
                            <LayoutContext.Provider value={headerLayout}>{header}</LayoutContext.Provider>
                        </PaneSurfaceProvider>
                    </Activity>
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
    // Over the panes' top, drawn after them (`headerOverContent`).
    overContent: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1,
    },
});

export default PaneLayout;
