jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { I18nManager, Platform, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import {
    AdaptiveNavigationContent,
    LAYOUT,
    NAVIGATION_PRESENTATION,
    Pane,
    PaneLayout,
    SIZE_CLASS,
    navigationPresentation,
    useAdaptiveNavigation,
} from '..';
import { LayoutContext, useAvailableWidth, useLayoutContext } from '../LayoutContext';
import { HEIGHT_CLASS } from '../metrics';
import { SURFACES } from '../surfaces';
import { restoreWindow, SafeArea, setWindow } from './__fixtures__/window';

// How an app's navigation shows per window size class (owner N-1/N-2/N-3, 2026-12-01), and what of the safe area the
// navigation takes from the content beside it.

const INSETS = { top: 24, right: 21, bottom: 34, left: 47 };

const mounted = [];

/** Renders `element` in the theme and the safe area `INSETS`; every tree is unmounted after the test. */
const render = (element, theme = appTheme) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={theme}>
                <SafeArea insets={INSETS}>{element}</SafeArea>
            </Provider>
        );
    });
    mounted.push(tree);
    return tree;
};

/** Renders the hook at `width` and returns a reader of its latest value. */
const renderAt = (width, options, theme = appTheme) => {
    setWindow(width);
    const latest = { current: null };
    const Probe = () => {
        latest.current = useAdaptiveNavigation(options);
        return null;
    };
    render(<Probe />, theme);
    return () => latest.current;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
    });
    restoreWindow();
    jest.restoreAllMocks();
});

describe('navigationPresentation', () => {
    it('is the bar or the modal rail on a compact window, the rail on screen from medium up', () => {
        expect(navigationPresentation(SIZE_CLASS.COMPACT)).toBe(NAVIGATION_PRESENTATION.MODAL_RAIL);
        expect(navigationPresentation(SIZE_CLASS.COMPACT, NAVIGATION_PRESENTATION.BAR)).toBe(
            NAVIGATION_PRESENTATION.BAR
        );
        [SIZE_CLASS.MEDIUM, SIZE_CLASS.EXPANDED, SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE].forEach((sizeClass) => {
            expect(navigationPresentation(sizeClass)).toBe(NAVIGATION_PRESENTATION.RAIL);
            expect(navigationPresentation(sizeClass, NAVIGATION_PRESENTATION.BAR)).toBe(NAVIGATION_PRESENTATION.RAIL);
        });
        expect(() => navigationPresentation(SIZE_CLASS.COMPACT, NAVIGATION_PRESENTATION.RAIL)).toThrow();
    });

    // D8: androidx NavigationSuiteScaffoldDefaults.navigationSuiteType (a bar for a compact height at any width).
    it('is the compact presentation on a window of compact height, whatever its width', () => {
        [SIZE_CLASS.MEDIUM, SIZE_CLASS.EXPANDED, SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE].forEach((sizeClass) => {
            expect(navigationPresentation(sizeClass, undefined, HEIGHT_CLASS.COMPACT)).toBe(
                NAVIGATION_PRESENTATION.MODAL_RAIL
            );
            expect(navigationPresentation(sizeClass, NAVIGATION_PRESENTATION.BAR, HEIGHT_CLASS.COMPACT)).toBe(
                NAVIGATION_PRESENTATION.BAR
            );
            [HEIGHT_CLASS.MEDIUM, HEIGHT_CLASS.EXPANDED].forEach((heightClass) => {
                expect(navigationPresentation(sizeClass, NAVIGATION_PRESENTATION.BAR, heightClass)).toBe(
                    NAVIGATION_PRESENTATION.RAIL
                );
            });
        });
    });
});

describe('useAdaptiveNavigation', () => {
    it('opens the modal rail expanded on a compact window, on the surface container with the large open corners', () => {
        const navigation = renderAt(400);
        expect(navigation()).toMatchObject({
            sizeClass: SIZE_CLASS.COMPACT,
            presentation: NAVIGATION_PRESENTATION.MODAL_RAIL,
            railExpanded: true,
            railWidth: 220 + INSETS.left,
            // MD3's scrim role at 32 % (androidx ScrimTokens; owner, 2026-12-06).
            scrimColor: 'rgba(0, 0, 0, 0.32)',
            railStyle: {
                // CH-46 (F-35): the container owns the leading inset, inside its width.
                width: 220 + INSETS.left,
                paddingStart: INSETS.left,
                // The navigation bar's color (Paper's BottomNavigation.Bar default; owner, 2026-12-03).
                backgroundColor: appTheme.colors.elevation.level2,
                borderTopEndRadius: 16,
                borderBottomEndRadius: 16,
            },
            barStyle: null,
            // A modal rail takes none of the content's insets.
            contentInsets: INSETS,
        });
    });

    it('shows the bar on a compact window when asked, which takes the bottom inset, in the navigation color', () => {
        const navigation = renderAt(400, { compactPresentation: NAVIGATION_PRESENTATION.BAR });
        expect(navigation()).toMatchObject({
            presentation: NAVIGATION_PRESENTATION.BAR,
            railExpanded: false,
            railWidth: 0,
            railStyle: null,
            scrimColor: null,
            // CH-61 (RNC half): the bar's color is the rail's, V2's `elevation.level2`.
            barStyle: { backgroundColor: appTheme.colors.elevation.level2 },
            contentInsets: { ...INSETS, bottom: 0 },
        });
    });

    it('keeps the rail on screen from medium up, collapsed below large, taking the leading edge from the content', () => {
        const navigation = renderAt(700, { compactPresentation: NAVIGATION_PRESENTATION.BAR });
        expect(navigation()).toMatchObject({
            presentation: NAVIGATION_PRESENTATION.RAIL,
            railExpanded: false,
            railWidth: 96 + INSETS.left,
            // The navigation bar's color, as the modal rail's (owner, 2026-12-03). The container takes the rail's
            // width as it moves between its widths (owner, 2026-12-06).
            railStyle: {
                width: 'auto',
                paddingStart: INSETS.left,
                backgroundColor: appTheme.colors.elevation.level2,
            },
            scrimColor: null,
            barStyle: null,
            contentInsets: { ...INSETS, left: 0 },
        });
        expect(navigation().railStyle.borderTopEndRadius).toBeUndefined();
    });

    it('starts the rail expanded on large windows; a choice holds for its window class only', () => {
        const navigation = renderAt(1300);
        expect(navigation().railExpanded).toBe(true);
        act(() => navigation().toggleRail());
        expect(navigation()).toMatchObject({ railExpanded: false, railWidth: 96 + INSETS.left });

        setWindow(1000);
        expect(navigation().railExpanded).toBe(false);
        act(() => navigation().toggleRail());
        expect(navigation().railExpanded).toBe(true);

        setWindow(1300);
        expect(navigation().railExpanded).toBe(true);
    });

    // The host is the only reader of the SurfaceConfig's `navigation`, through `theme.surfaces` (final review
    // revision §2.2).
    it("paints the rail, modal or on screen, with the theme's SurfaceConfig navigation", () => {
        const theme = { ...appTheme, surfaces: SURFACES.V1 };
        const navigation = renderAt(400, undefined, theme);
        expect(navigation().presentation).toBe(NAVIGATION_PRESENTATION.MODAL_RAIL);
        expect(navigation().railStyle.backgroundColor).toBe(appTheme.colors.surfaceContainer);
        setWindow(1000);
        expect(navigation().presentation).toBe(NAVIGATION_PRESENTATION.RAIL);
        expect(navigation().railStyle.backgroundColor).toBe(appTheme.colors.surfaceContainer);
    });

    // Mandate §11: Daxir's V2 is the product theme's; a theme without `surfaces` gets the generic V1's navigation.
    it('paints the bar and the rail with the generic V1 navigation under a theme without surfaces', () => {
        const theme = { ...appTheme, surfaces: undefined };
        const bar = renderAt(400, { compactPresentation: NAVIGATION_PRESENTATION.BAR }, theme);
        expect(bar().barStyle.backgroundColor).toBe(appTheme.colors.surfaceContainer);
        setWindow(1000);
        expect(bar().railStyle.backgroundColor).toBe(appTheme.colors.surfaceContainer);
    });

    it("keeps the rail's color whatever SurfaceConfig a screen's PaneLayout is given", () => {
        setWindow(1400);
        const latest = { current: null };
        const Host = () => {
            latest.current = useAdaptiveNavigation();
            return (
                <AdaptiveNavigationContent adaptive={latest.current}>
                    <PaneLayout
                        layout={LAYOUT.L2A}
                        surfaces={SURFACES.V3}
                        list={<Pane testID="pane-list" />}
                        detail={<Pane testID="pane-detail" />}
                    />
                </AdaptiveNavigationContent>
            );
        };
        const tree = render(<Host />);
        // The layout takes its own config (V3's list is `surfaceContainerLow`), the rail stays V2's navigation.
        const list = tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === 'pane-list');
        expect(StyleSheet.flatten(list[0].props.style).backgroundColor).toBe(appTheme.colors.surfaceContainerLow);
        expect(latest.current.railStyle.backgroundColor).toBe(appTheme.colors.elevation.level2);
    });

    it('takes the right edge in a right-to-left layout', () => {
        jest.spyOn(I18nManager, 'getConstants').mockReturnValue({ isRTL: true });
        const navigation = renderAt(1000);
        expect(navigation().railWidth).toBe(96 + INSETS.right);
        expect(navigation().railStyle).toMatchObject({ paddingStart: INSETS.right });
        expect(navigation().contentInsets).toEqual({ ...INSETS, right: 0 });
    });

    // D8 (owner, 2026-12-03, approved for the web): androidx navigationSuiteType gives a compact height the compact
    // window's navigation at any width.
    describe('on a window of compact height', () => {
        /** Renders the hook at `width` × `height` and counts its renders. */
        const renderCounted = (width, height, options) => {
            setWindow(width, height);
            const latest = { current: null, renders: 0 };
            const Probe = () => {
                latest.current = useAdaptiveNavigation(options);
                latest.renders += 1;
                return null;
            };
            render(<Probe />);
            return latest;
        };

        it("shows each host's compact navigation on the web, the rail again from a medium height", () => {
            jest.replaceProperty(Platform, 'OS', 'web');
            const rail = renderCounted(1000, 400);
            expect(rail.current).toMatchObject({
                sizeClass: SIZE_CLASS.EXPANDED,
                presentation: NAVIGATION_PRESENTATION.MODAL_RAIL,
                railExpanded: true,
            });
            const tabs = renderCounted(1000, 400, { compactPresentation: NAVIGATION_PRESENTATION.BAR });
            expect(tabs.current).toMatchObject({
                presentation: NAVIGATION_PRESENTATION.BAR,
                barStyle: { backgroundColor: appTheme.colors.elevation.level2 },
                contentInsets: { ...INSETS, bottom: 0 },
            });

            setWindow(1000, 480);
            expect(rail.current.presentation).toBe(NAVIGATION_PRESENTATION.RAIL);
            expect(tabs.current.presentation).toBe(NAVIGATION_PRESENTATION.RAIL);
        });

        it('renders the host on a crossing into or out of a compact height only', () => {
            jest.replaceProperty(Platform, 'OS', 'web');
            const host = renderCounted(1000, 700);
            const renders = () => host.renders;
            const before = renders();
            // Within medium, and a medium ↔ expanded crossing: nothing the navigation decides from changes.
            setWindow(1000, 800);
            setWindow(1000, 950);
            setWindow(1000, 600);
            // A resize within the width class (CH-03 at this site).
            setWindow(1100, 700);
            setWindow(1000, 700);
            expect(renders()).toBe(before);
            // Into a compact height and back: one render each, the presentation's.
            setWindow(1000, 470);
            expect(renders()).toBe(before + 1);
            setWindow(1000, 300);
            expect(renders()).toBe(before + 1);
            setWindow(1000, 700);
            expect(renders()).toBe(before + 2);
        });

        it('keeps the width-only presentation on native, pending a device check', () => {
            jest.replaceProperty(Platform, 'OS', 'android');
            expect(renderCounted(1000, 400).current.presentation).toBe(NAVIGATION_PRESENTATION.RAIL);
        });
    });
});

describe('AdaptiveNavigationContent', () => {
    /** The width a screen under the host's navigation is given, at a window `width` wide. */
    const contentWidthAt = (width, options) => {
        setWindow(width);
        const latest = { current: null };
        const Screen = () => {
            latest.current = useAvailableWidth();
            return null;
        };
        const Host = () => (
            <AdaptiveNavigationContent adaptive={useAdaptiveNavigation(options)}>
                <Screen />
            </AdaptiveNavigationContent>
        );
        render(<Host />);
        return latest.current;
    };

    it('gives the screen the window less the rail on screen, its leading inset included', () => {
        expect(contentWidthAt(1000)).toBe(1000 - (96 + INSETS.left));
    });

    // CH-05 (F-05): the value comes from useLayoutValue, so a pane slot above does not leak into the screens.
    it("keeps the parent's layout fields but not its pane slot", () => {
        setWindow(1000);
        const latest = { current: null };
        const Screen = () => {
            latest.current = useLayoutContext();
            return null;
        };
        const Host = () => (
            <AdaptiveNavigationContent adaptive={useAdaptiveNavigation()}>
                <Screen />
            </AdaptiveNavigationContent>
        );
        render(
            <LayoutContext.Provider value={{ width: 1000, inBody: false, inPane: true, paneSlot: true }}>
                <Host />
            </LayoutContext.Provider>
        );
        expect(latest.current).toEqual({
            width: 1000 - (96 + INSETS.left),
            inBody: false,
            inPane: true,
            paneSlot: false,
        });
        expect(Object.isFrozen(latest.current)).toBe(true);
    });

    it('gives the screen the whole window beside the bar or the modal rail', () => {
        expect(contentWidthAt(400)).toBe(400);
        expect(contentWidthAt(400, { compactPresentation: NAVIGATION_PRESENTATION.BAR })).toBe(400);
    });
});
