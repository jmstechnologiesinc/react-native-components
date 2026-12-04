jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, I18nManager, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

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
import { useAvailableWidth } from '../LayoutContext';
import { SURFACES } from '../surfaces';

// How an app's navigation shows per window size class (owner N-1/N-2/N-3, 2026-12-01), and what of the safe area the
// navigation takes from the content beside it.

const INITIAL_WINDOW = Dimensions.get('window');
const INSETS = { top: 24, right: 21, bottom: 34, left: 47 };

const setWindow = (width) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height: 900 } });
    });

let mounted = null;

/** Renders the hook at `width` and returns a reader of its latest value. */
const renderAt = (width, options, theme = appTheme) => {
    setWindow(width);
    const latest = { current: null };
    const Probe = () => {
        latest.current = useAdaptiveNavigation(options);
        return null;
    };
    act(() => {
        mounted = renderer.create(
            <Provider theme={theme}>
                <SafeAreaInsetsContext.Provider value={INSETS}>
                    <Probe />
                </SafeAreaInsetsContext.Provider>
            </Provider>
        );
    });
    return () => latest.current;
};

afterEach(() => {
    act(() => {
        mounted?.unmount();
        mounted = null;
        Dimensions.set({ window: INITIAL_WINDOW });
    });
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
});

describe('useAdaptiveNavigation', () => {
    it('opens the modal rail expanded on a compact window, on the surface container with the large open corners', () => {
        const navigation = renderAt(400);
        expect(navigation()).toMatchObject({
            sizeClass: SIZE_CLASS.COMPACT,
            presentation: NAVIGATION_PRESENTATION.MODAL_RAIL,
            railExpanded: true,
            railStyle: {
                width: 220 + INSETS.left,
                // The navigation bar's color (Paper's BottomNavigation.Bar default; owner, 2026-12-03).
                backgroundColor: appTheme.colors.elevation.level2,
                borderTopEndRadius: 16,
                borderBottomEndRadius: 16,
            },
            // A modal rail takes none of the content's insets.
            contentInsets: INSETS,
        });
    });

    it('shows the bar on a compact window when asked, which takes the bottom inset', () => {
        const navigation = renderAt(400, { compactPresentation: NAVIGATION_PRESENTATION.BAR });
        expect(navigation()).toMatchObject({
            presentation: NAVIGATION_PRESENTATION.BAR,
            railExpanded: false,
            railStyle: null,
            contentInsets: { ...INSETS, bottom: 0 },
        });
    });

    it('keeps the rail on screen from medium up, collapsed below large, taking the leading edge from the content', () => {
        const navigation = renderAt(700, { compactPresentation: NAVIGATION_PRESENTATION.BAR });
        expect(navigation()).toMatchObject({
            presentation: NAVIGATION_PRESENTATION.RAIL,
            railExpanded: false,
            // The navigation bar's color, as the modal rail's (owner, 2026-12-03).
            railStyle: { width: 96 + INSETS.left, backgroundColor: appTheme.colors.elevation.level2 },
            contentInsets: { ...INSETS, left: 0 },
        });
        expect(navigation().railStyle.borderTopEndRadius).toBeUndefined();
    });

    it('starts the rail expanded on large windows; a choice holds for its window class only', () => {
        const navigation = renderAt(1300);
        expect(navigation().railExpanded).toBe(true);
        act(() => navigation().toggleRail());
        expect(navigation()).toMatchObject({ railExpanded: false, railStyle: { width: 96 + INSETS.left } });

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
        act(() => {
            mounted = renderer.create(
                <Provider theme={appTheme}>
                    <SafeAreaInsetsContext.Provider value={INSETS}>
                        <Host />
                    </SafeAreaInsetsContext.Provider>
                </Provider>
            );
        });
        // The layout takes its own config (V3's list is `surfaceContainerLow`), the rail stays V2's navigation.
        const list = mounted.root.findAll((node) => typeof node.type === 'string' && node.props.testID === 'pane-list');
        expect(StyleSheet.flatten(list[0].props.style).backgroundColor).toBe(appTheme.colors.surfaceContainerLow);
        expect(latest.current.railStyle.backgroundColor).toBe(appTheme.colors.elevation.level2);
    });

    it('takes the right edge in a right-to-left layout', () => {
        jest.spyOn(I18nManager, 'getConstants').mockReturnValue({ isRTL: true });
        const navigation = renderAt(1000);
        expect(navigation().railStyle.width).toBe(96 + INSETS.right);
        expect(navigation().contentInsets).toEqual({ ...INSETS, right: 0 });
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
        act(() => {
            mounted = renderer.create(
                <Provider theme={appTheme}>
                    <SafeAreaInsetsContext.Provider value={INSETS}>
                        <Host />
                    </SafeAreaInsetsContext.Provider>
                </Provider>
            );
        });
        return latest.current;
    };

    it('gives the screen the window less the rail on screen, its leading inset included', () => {
        expect(contentWidthAt(1000)).toBe(1000 - (96 + INSETS.left));
    });

    it('gives the screen the whole window beside the bar or the modal rail', () => {
        expect(contentWidthAt(400)).toBe(400);
        expect(contentWidthAt(400, NAVIGATION_PRESENTATION.BAR)).toBe(400);
    });
});
