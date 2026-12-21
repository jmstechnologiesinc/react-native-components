// The library barrel loads every module, and some read the device's locales when imported.
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
    getLocales: jest.fn(() => [{ languageCode: 'en', languageTag: 'en', countryCode: 'US', isRTL: false }]),
}));

import * as Layout from '..';
import * as Library from '../..';

// Characterization (C2): what Layout publishes, and the part of it the library's barrel publishes, by name.

const LAYOUT_EXPORTS = [
    'AdaptiveNavigationContent',
    'BOTTOM_SHEET_MAX_HEIGHT',
    'BottomSheet',
    'Breadcrumbs',
    'Feed',
    'LAYOUT',
    'LIGHT_SURFACE',
    'NAVIGATION_PRESENTATION',
    'PANE',
    'Pane',
    'PaneFooter',
    'PaneHeader',
    'PaneLayout',
    // b7fd032: the provider of a pane's surface color, for what paints its own (ScreenWrapper, SectionCard).
    'PaneSurfaceProvider',
    'Panes',
    'SIZE_CLASS',
    'SIZE_CLASS_BREAKPOINTS',
    'SUPPORTING_MODE',
    'SUPPORTING_PLACEMENT',
    'feedColumns',
    'footerButtons',
    'isExpandedOrWider',
    'isLargeOrWider',
    'leadingInset',
    'navigationPresentation',
    'paneArrangement',
    'paneMetrics',
    'sizeClassOf',
    'tokenScale',
    'useAdaptiveNavigation',
    'useFeedColumns',
    'useLayoutWidth',
    'usePaneContext',
    'usePaneMetrics',
    'usePaneSurfaceColor',
    'useWindowSizeClass',
];

describe('Layout exports', () => {
    it('Layout/index.js publishes exactly these names', () => {
        expect(Object.keys(Layout).sort()).toEqual([...LAYOUT_EXPORTS].sort());
    });

    it('the library barrel publishes every one of them, the same binding', () => {
        LAYOUT_EXPORTS.forEach((name) => {
            expect([name, Library[name]]).toEqual([name, Layout[name]]);
        });
    });
});
