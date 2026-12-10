import React, { useCallback, useMemo, useState } from 'react';
import { I18nManager } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import color from 'color';

import { isWeb } from '../accessibility';
import { useAppTheme } from '../Theme/appTheme';

import { LayoutContext, useAvailableWidth, useLayoutContext, useLayoutValue } from './LayoutContext';
import { HEIGHT_CLASS, SIZE_CLASS, heightClassOf, isLargeOrWider, paneMetrics } from './metrics';
import { surfaceColor, surfaceConfigOf } from './surfaces';
import { useWindowSnapshot } from './useWindowSize';
import { useSizeClass } from './useWindowSizeClass';

/**
 * How an app's top-level navigation shows on a window (owner N-1/N-3, 2026-12-01; window size classes only, never the
 * device or its orientation): on a compact window the MD3 navigation bar (`BAR`) or the modal expanded Expressive rail
 * the app bar's menu opens (`MODAL_RAIL`); from medium up the Expressive rail on screen (`RAIL`), so a rail stands
 * beside the panes wherever two of them show. A window of compact height shows the compact window's navigation at any
 * width (`navigationPresentation`).
 */
export const NAVIGATION_PRESENTATION = Object.freeze({
    BAR: 'bar',
    MODAL_RAIL: 'modalRail',
    RAIL: 'rail',
});

// androidx compose material3 ScrimTokens.ContainerOpacity.
const SCRIM_OPACITY = 0.32;

const COMPACT_PRESENTATIONS = new Set([NAVIGATION_PRESENTATION.BAR, NAVIGATION_PRESENTATION.MODAL_RAIL]);

/**
 * The presentation of an app's navigation on a window of `sizeClass` and `heightClass`.
 *
 * A window of compact height (a phone on its side) shows what a compact window shows, as androidx's adaptive
 * navigation suite decides: `NavigationSuiteScaffoldDefaults.navigationSuiteType` gives a navigation bar to a compact
 * width, and to a medium-or-wider width whose height class is compact (or a tabletop posture), else the collapsed wide
 * rail (compose/material3/material3-adaptive-navigation-suite NavigationSuiteScaffold.kt:1168–1180, androidx-main at
 * 85f242ae, 2026-11-05). A rail host's compact navigation is its modal rail, never a bar (owner N-1/N-3, 2026-12-01).
 *
 * @param {string} sizeClass a SIZE_CLASS
 * @param {string} [compactPresentation] what a compact window shows: `BAR` or `MODAL_RAIL` (the default)
 * @param {string} [heightClass] a HEIGHT_CLASS; without one only the width decides
 * @returns {string} a NAVIGATION_PRESENTATION
 */
export const navigationPresentation = (
    sizeClass,
    compactPresentation = NAVIGATION_PRESENTATION.MODAL_RAIL,
    heightClass = undefined
) => {
    if (!COMPACT_PRESENTATIONS.has(compactPresentation)) {
        throw new Error(`Unknown compact navigation presentation ${compactPresentation}`);
    }
    return sizeClass === SIZE_CLASS.COMPACT || heightClass === HEIGHT_CLASS.COMPACT
        ? compactPresentation
        : NAVIGATION_PRESENTATION.RAIL;
};

// Whether the window's height class is compact, the one height fact the navigation decides from: read as a boolean
// (`useWindowSnapshot`), the host renders when the window crosses into or out of a compact height only, never on
// another height change, a medium ↔ expanded crossing included. The web only (owner D8, 2026-12-03: approved for the
// web; on native the presentation stays width-only until a device validates rotating between them, Rev 6 N-1 / §14).
const isCompactHeightWindow = (window) => isWeb() && heightClassOf(window.height) === HEIGHT_CLASS.COMPACT;

// The rail stands at the window's leading edge: the left, or the right in a right-to-left layout (where React
// Navigation's drawer and the logical `start` styles put it too).
const leadingEdge = () => (I18nManager.getConstants().isRTL ? 'right' : 'left');

/**
 * The safe-area inset of the window's leading edge, the one the rail takes (androidx WideNavigationRailDefaults
 * .windowInsets: the system bars' vertical and start sides).
 *
 * @param {{top: number, right: number, bottom: number, left: number}} insets the window's
 * @returns {number}
 */
export const leadingInset = (insets) => insets[leadingEdge()];

/**
 * The adaptive navigation of a host, for the current window (live: it renders when the window's size class changes,
 * or on the web when its height crosses into or out of the compact class, never on a resize within them):
 * - `presentation`: a NAVIGATION_PRESENTATION (`navigationPresentation`);
 * - `railExpanded`: the modal rail is always expanded; the rail on screen starts expanded on large and wider windows,
 *   where the panes still have their room, collapsed below, and `toggleRail` (its menu button) flips it. The person's
 *   choice holds for the window class it was made in; another class starts from its own default;
 * - `railWidth`: the width the rail settles at (0 for the bar): the Expressive rail's, collapsed or expanded, plus the
 *   leading edge's inset;
 * - `railStyle`: the rail's container (none for the bar): the leading edge's inset, which the container pads (the hook
 *   is the inset's one owner: the rail inside pads only its top and bottom), its width (on screen the rail's as the
 *   rail moves, `auto`; modal `railWidth`), the navigation color, and, modal, MD3's large corner on its open side
 *   (md.comp.nav-rail.expanded.modal.container.shape);
 * - `scrimColor`: the modal rail's scrim (none otherwise), MD3's `scrim` at 32 %;
 * - `barStyle`: the navigation bar's (none for a rail): the navigation color, for Paper's `BottomNavigation.Bar`
 *   `style`, so the bar and the rail always show the same color;
 * - `contentInsets`: the safe-area insets left for the content beside the navigation, which a host hands its screens
 *   (react-native-safe-area-context's `SafeAreaInsetsContext`): the rail on screen has taken the leading edge, the bar
 *   the bottom (androidx NavigationBarDefaults.windowInsets: horizontal and bottom); a modal rail takes none of the
 *   content's.
 *
 * The navigation color is the theme's SurfaceConfig `navigation` (`surfaceConfigOf(theme)`), whatever the window,
 * the presentation or the rail's state.
 *
 * @param {{compactPresentation?: string}} [options] what a compact window shows (`navigationPresentation`)
 * @returns {{sizeClass: string, presentation: string, railExpanded: boolean, toggleRail: () => void,
 *     railWidth: number, railStyle: ?object, scrimColor: ?string, barStyle: ?object, contentInsets: {top: number, right: number, bottom: number, left: number}}}
 */
export const useAdaptiveNavigation = ({ compactPresentation = NAVIGATION_PRESENTATION.MODAL_RAIL } = {}) => {
    const theme = useAppTheme();
    const sizeClass = useSizeClass();
    const compactHeight = useWindowSnapshot(isCompactHeightWindow);
    const insets = useSafeAreaInsets();
    const presentation = navigationPresentation(
        sizeClass,
        compactPresentation,
        compactHeight ? HEIGHT_CLASS.COMPACT : undefined
    );
    const [railChoice, setRailChoice] = useState(null);
    let railExpanded = presentation === NAVIGATION_PRESENTATION.MODAL_RAIL;
    if (presentation === NAVIGATION_PRESENTATION.RAIL) {
        railExpanded = railChoice?.sizeClass === sizeClass ? railChoice.expanded : isLargeOrWider(sizeClass);
    }
    const toggleRail = useCallback(
        () => setRailChoice({ sizeClass, expanded: !railExpanded }),
        [sizeClass, railExpanded]
    );

    // One navigation color for the bar and the rail, modal or on screen, across window sizes (owner, 2026-12-03). The
    // host is the only reader of the SurfaceConfig's `navigation` (final review revision §2.2): a screen's PaneLayout
    // cannot reach the host above it. Daxir's V2 (`appTheme.surfaces`) gives `elevation.level2`, Paper's MD3
    // BottomNavigation.Bar default (owner D-F2). MD3 deviation: Compose NavigationBarTokens give the bar
    // ContainerColor = SurfaceContainer at ContainerElevation = Level2, NavigationRailCollapsedTokens the standard
    // rail `surface`, the modal rail `surfaceContainer`. A theme without `surfaces` gets the generic V1's.
    const navigationColor = surfaceColor(theme, surfaceConfigOf(theme).navigation);

    const { top, right, bottom, left } = insets;
    // The container clears the system bars at the window's leading edge (WideNavigationRailDefaults.windowInsets' start
    // side): its width is the rail's plus that padding.
    const paddingStart = leadingInset({ top, right, bottom, left });
    let railWidth = 0;
    if (presentation !== NAVIGATION_PRESENTATION.BAR) {
        const { expressiveRail } = paneMetrics(theme);
        railWidth = (railExpanded ? expressiveRail.expandedWidth : expressiveRail.collapsedWidth) + paddingStart;
    }
    const railStyle = useMemo(() => {
        if (presentation === NAVIGATION_PRESENTATION.BAR) return null;
        // The rail on screen moves between its widths (ExpressiveRail, WideNavigationRail's spring): its container takes
        // the rail's width as it moves (`auto`, which also overrides a fixed width a host's container would give). The
        // modal rail is always expanded: its container keeps its width.
        if (presentation === NAVIGATION_PRESENTATION.RAIL) {
            return Object.freeze({ width: 'auto', paddingStart, backgroundColor: navigationColor });
        }
        const { paneRadius } = paneMetrics(theme);
        return Object.freeze({
            width: railWidth,
            paddingStart,
            backgroundColor: navigationColor,
            borderTopEndRadius: paneRadius,
            borderBottomEndRadius: paneRadius,
        });
    }, [presentation, railWidth, paddingStart, theme, navigationColor]);

    // The modal rail's scrim: MD3's `scrim` role at its 32 % (androidx ScrimTokens: ContainerColor Scrim,
    // ContainerOpacity 0.32; ModalWideNavigationRail's scrim).
    const scrimColor = useMemo(
        () =>
            presentation === NAVIGATION_PRESENTATION.MODAL_RAIL
                ? color(theme.colors.scrim).alpha(SCRIM_OPACITY).rgb().string()
                : null,
        [presentation, theme.colors.scrim]
    );

    const barStyle = useMemo(
        () =>
            presentation === NAVIGATION_PRESENTATION.BAR ? Object.freeze({ backgroundColor: navigationColor }) : null,
        [presentation, navigationColor]
    );

    const contentInsets = useMemo(() => {
        const window = { top, right, bottom, left };
        if (presentation === NAVIGATION_PRESENTATION.RAIL) return Object.freeze({ ...window, [leadingEdge()]: 0 });
        if (presentation === NAVIGATION_PRESENTATION.BAR) return Object.freeze({ ...window, bottom: 0 });
        return Object.freeze(window);
    }, [presentation, top, right, bottom, left]);

    return {
        sizeClass,
        presentation,
        railExpanded,
        toggleRail,
        railWidth,
        railStyle,
        scrimColor,
        barStyle,
        contentInsets,
    };
};

/**
 * A host's content under its adaptive navigation (`adaptive`, `useAdaptiveNavigation`'s answer): it gives the screens
 * the width the navigation leaves them (`LayoutContext`), so their panes, bodies and feeds lay out at their final width
 * from the first frame, as Compose's adaptive scaffolds take the window's adaptive info rather than measure. The rail
 * on screen takes its own width (`railWidth`, its leading inset included), the one it settles at; the bar and the modal
 * rail take none.
 *
 * @param {{adaptive: ReturnType<typeof useAdaptiveNavigation>, children: React.ReactNode}} props
 */
export const AdaptiveNavigationContent = ({ adaptive, children }) => {
    const parent = useLayoutContext();
    const outer = useAvailableWidth();
    const rail = adaptive.presentation === NAVIGATION_PRESENTATION.RAIL ? adaptive.railWidth : 0;
    const value = useLayoutValue(parent, { width: Math.max(0, outer - rail) });
    return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
};
