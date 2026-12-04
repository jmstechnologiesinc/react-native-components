import React, { useCallback, useMemo, useState } from 'react';
import { I18nManager } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '../Theme/appTheme';

import { LayoutContext, useAvailableWidth, useLayoutContext } from './LayoutContext';
import { SIZE_CLASS, isLargeOrWider, paneMetrics } from './metrics';
import { SURFACES, surfaceColor } from './surfaces';
import { useWindowSizeClass } from './useWindowSizeClass';

/**
 * How an app's top-level navigation shows on a window (owner N-1/N-3, 2026-12-01; window size classes only, never the
 * device or its orientation): on a compact window the MD3 navigation bar (`BAR`) or the modal expanded Expressive rail
 * the app bar's menu opens (`MODAL_RAIL`); from medium up the Expressive rail on screen (`RAIL`), so a rail stands
 * beside the panes wherever two of them show.
 */
export const NAVIGATION_PRESENTATION = Object.freeze({
    BAR: 'bar',
    MODAL_RAIL: 'modalRail',
    RAIL: 'rail',
});

const COMPACT_PRESENTATIONS = new Set([NAVIGATION_PRESENTATION.BAR, NAVIGATION_PRESENTATION.MODAL_RAIL]);

/**
 * The presentation of an app's navigation on a window of `sizeClass`.
 *
 * @param {string} sizeClass a SIZE_CLASS
 * @param {string} [compactPresentation] what a compact window shows: `BAR` or `MODAL_RAIL` (the default)
 * @returns {string} a NAVIGATION_PRESENTATION
 */
export const navigationPresentation = (sizeClass, compactPresentation = NAVIGATION_PRESENTATION.MODAL_RAIL) => {
    if (!COMPACT_PRESENTATIONS.has(compactPresentation)) {
        throw new Error(`Unknown compact navigation presentation ${compactPresentation}`);
    }
    return sizeClass === SIZE_CLASS.COMPACT ? compactPresentation : NAVIGATION_PRESENTATION.RAIL;
};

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
 * The adaptive navigation of a host, for the current window (live, as `useWindowSizeClass`):
 * - `presentation`: a NAVIGATION_PRESENTATION (`navigationPresentation`);
 * - `railExpanded`: the modal rail is always expanded; the rail on screen starts expanded on large and wider windows,
 *   where the panes still have their room, collapsed below, and `toggleRail` (its menu button) flips it. The person's
 *   choice holds for the window class it was made in; another class starts from its own default;
 * - `railStyle`: the rail's container (none for the bar): the Expressive rail's width plus the leading edge's inset
 *   (the rail pads itself clear of it, as WideNavigationRail does), the navigation bar's color (the bar a compact
 *   window shows, Paper's BottomNavigation.Bar default; owner 2026-12-03), and, modal, MD3's large corner on its open
 *   side (md.comp.nav-rail.expanded.modal.container.shape);
 * - `contentInsets`: the safe-area insets left for the content beside the navigation, which a host hands its screens
 *   (react-native-safe-area-context's `SafeAreaInsetsContext`): the rail on screen has taken the leading edge, the bar
 *   the bottom (androidx NavigationBarDefaults.windowInsets: horizontal and bottom); a modal rail takes none of the
 *   content's.
 *
 * @param {{compactPresentation?: string}} [options] what a compact window shows (`navigationPresentation`)
 * @returns {{sizeClass: string, presentation: string, railExpanded: boolean, toggleRail: () => void,
 *     railStyle: ?object, contentInsets: {top: number, right: number, bottom: number, left: number}}}
 */
export const useAdaptiveNavigation = ({ compactPresentation = NAVIGATION_PRESENTATION.MODAL_RAIL } = {}) => {
    const theme = useAppTheme();
    const { sizeClass } = useWindowSizeClass();
    const insets = useSafeAreaInsets();
    const presentation = navigationPresentation(sizeClass, compactPresentation);
    const [railChoice, setRailChoice] = useState(null);
    let railExpanded = presentation === NAVIGATION_PRESENTATION.MODAL_RAIL;
    if (presentation === NAVIGATION_PRESENTATION.RAIL) {
        railExpanded = railChoice?.sizeClass === sizeClass ? railChoice.expanded : isLargeOrWider(sizeClass);
    }
    const toggleRail = useCallback(
        () => setRailChoice({ sizeClass, expanded: !railExpanded }),
        [sizeClass, railExpanded]
    );

    const { top, right, bottom, left } = insets;
    const railStyle = useMemo(() => {
        if (presentation === NAVIGATION_PRESENTATION.BAR) return null;
        const { expressiveRail, paneRadius } = paneMetrics(theme);
        const width =
            (railExpanded ? expressiveRail.expandedWidth : expressiveRail.collapsedWidth) +
            leadingInset({ top, right, bottom, left });
        // The rail, modal or on screen, has the color of the navigation bar it replaces from medium up: the bar's own,
        // Paper's MD3 BottomNavigation.Bar default (`elevation.level2`), so the navigation keeps one color across
        // window sizes (owner, 2026-12-03). MD3 deviation: m3 gives the standard rail `surface` (Compose
        // NavigationRailCollapsedTokens.ContainerColor) and the modal one `surfaceContainer`, and Compose
        // NavigationBarTokens the bar ContainerColor = SurfaceContainer at ContainerElevation = Level2 (owner D-F2).
        // The host is the only reader of the SurfaceConfig's `navigation` (`theme.surfaces`, else V2's
        // `elevation.level2`; final review revision §2.2): a screen's PaneLayout cannot reach the host above it.
        const backgroundColor = surfaceColor(theme, (theme.surfaces ?? SURFACES.V2).navigation);
        return presentation === NAVIGATION_PRESENTATION.MODAL_RAIL
            ? Object.freeze({
                  width,
                  backgroundColor,
                  borderTopEndRadius: paneRadius,
                  borderBottomEndRadius: paneRadius,
              })
            : Object.freeze({ width, backgroundColor });
    }, [presentation, railExpanded, theme, top, right, bottom, left]);

    const contentInsets = useMemo(() => {
        const window = { top, right, bottom, left };
        if (presentation === NAVIGATION_PRESENTATION.RAIL) return Object.freeze({ ...window, [leadingEdge()]: 0 });
        if (presentation === NAVIGATION_PRESENTATION.BAR) return Object.freeze({ ...window, bottom: 0 });
        return Object.freeze(window);
    }, [presentation, top, right, bottom, left]);

    return { sizeClass, presentation, railExpanded, toggleRail, railStyle, contentInsets };
};

/**
 * A host's content under its adaptive navigation (`adaptive`, `useAdaptiveNavigation`'s answer): it gives the screens
 * the width the navigation leaves them (`LayoutContext`), so their panes, bodies and feeds lay out at their final width
 * from the first frame, as Compose's adaptive scaffolds take the window's adaptive info rather than measure. The rail
 * on screen takes its own width (`railStyle`, its leading inset included); the bar and the modal rail take none.
 *
 * @param {{adaptive: ReturnType<typeof useAdaptiveNavigation>, children: React.ReactNode}} props
 */
export const AdaptiveNavigationContent = ({ adaptive, children }) => {
    const parent = useLayoutContext();
    const outer = useAvailableWidth();
    const rail = adaptive.presentation === NAVIGATION_PRESENTATION.RAIL ? adaptive.railStyle.width : 0;
    const width = Math.max(0, outer - rail);
    const value = useMemo(() => ({ ...parent, width }), [parent, width]);
    return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
};
