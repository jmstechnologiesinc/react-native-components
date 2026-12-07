jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));
// The standard bottom sheet is @gorhom/bottom-sheet's (its own test double: the sheet renders its children).
// The double is CommonJS with a `default` key: marked as an ES module so `import BottomSheet from` gets that key.
jest.mock('@jmstechnologiesinc/bottom-sheet', () => ({
    __esModule: true,
    ...require('@jmstechnologiesinc/bottom-sheet/mock'),
}));

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { ActivityIndicator, Appbar, Provider, TextInput } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import Body, { bodyMaxWidth } from '../Body';
import { LayoutContext, NO_LAYOUT, useAvailableWidth, useLayoutContext, useSideInset } from '../LayoutContext';
import { appTheme } from '../../Theme/appTheme';
import {
    LAYOUT,
    PANE,
    Pane,
    PaneHeader,
    PaneLayout,
    paneMetrics,
    SIZE_CLASS,
    sizeClassOf,
    SUPPORTING_PLACEMENT,
    tokenScale,
    usePaneContext,
    usePaneSurfaceColor,
} from '..';
import { SURFACES } from '../surfaces';
import ScreenWrapper from '../../ScreenWrapper';
import SectionCard from '../../SectionCard/SectionCard';
import TNActivityIndicator, { INSTANT_WAIT_MS } from '../../truly-native/TNActivityIndicator/TNActivityIndicator';
import { NO_INSETS, restoreWindow, SafeArea, setWindow } from './__fixtures__/window';

// The pane scaffold per window size: which panes show, how wide, and the
// buttons PaneHeader adds from the layout (back, show supporting, close).

jest.useFakeTimers();

const SCALE = tokenScale(appTheme);
const METRICS = paneMetrics(appTheme);

const mounted = [];

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
    restoreWindow();
});

beforeAll(() => setI18nConfig());

const hostOf = (tree, testID) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === testID)[0];

const pressableOf = (tree, testID) =>
    tree.root.findAll((node) => node.props.testID === testID && typeof node.props.onPress === 'function')[0];

const press = (tree, testID) => act(() => pressableOf(tree, testID).props.onPress());

const slot = (name) => (
    <Pane accessibilityLabel={name} testID={`pane-${name}`}>
        <PaneHeader title={name} testID={`header-${name}`} />
    </Pane>
);

const L3 = { layout: LAYOUT.L3, list: slot('List'), detail: slot('Detail'), supporting: slot('Support') };
const L2A = { layout: LAYOUT.L2A, list: slot('List'), detail: slot('Detail') };
// Where a screen puts its loading state in a pane: a flexible, centred region holding the shared indicator.
const centred = StyleSheet.create({ loading: { flex: 1, justifyContent: 'center', alignItems: 'center' } });
const L2B = { layout: LAYOUT.L2B, primary: slot('Primary'), supporting: slot('Support') };

const inlinePanes = (tree) =>
    ['list', 'detail', 'primary', 'supporting'].filter((role) => hostOf(tree, `pane-layout-${role}`));

const widthOf = (tree, role) => StyleSheet.flatten(hostOf(tree, `pane-layout-${role}`).props.style).width;

const labelOf = (tree, testID) => hostOf(tree, testID)?.props.accessibilityLabel;

describe('PaneLayout', () => {
    it('L3 at XL: three panes side by side, list and supporting MD3 412dp (large and wider) in tokens', () => {
        setWindow(1700);
        const tree = render(<PaneLayout {...L3} />);
        const { fixedPane } = paneMetrics(appTheme, SIZE_CLASS.EXTRA_LARGE);

        expect(fixedPane).toBeCloseTo(412 * tokenScale(appTheme));
        expect(inlinePanes(tree)).toEqual(['list', 'detail', 'supporting']);
        expect(widthOf(tree, 'list')).toBe(fixedPane);
        expect(widthOf(tree, 'supporting')).toBe(fixedPane);
        expect(widthOf(tree, 'detail')).toBeUndefined();
        expect(StyleSheet.flatten(hostOf(tree, 'pane-layout').props.style).padding).toBe(
            paneMetrics(appTheme, SIZE_CLASS.EXTRA_LARGE).margin
        );
        expect(StyleSheet.flatten(hostOf(tree, 'pane-layout-detail').props.style).marginLeft).toBe(METRICS.spacer);
        expect(hostOf(tree, 'header-Detail-show-supporting')).toBeUndefined();
    });

    it('L3 at large: supporting becomes a SideSheet opened from the detail header', () => {
        setWindow(1400);
        const tree = render(<PaneLayout {...L3} supportingLabel="Case" />);

        expect(inlinePanes(tree)).toEqual(['list', 'detail']);
        expect(hostOf(tree, 'pane-layout-supporting-sheet')).toBeUndefined();
        expect(labelOf(tree, 'header-Detail-show-supporting')).toBe('Show side panel');
        expect(hostOf(tree, 'header-List-show-supporting')).toBeUndefined();

        press(tree, 'header-Detail-show-supporting');
        const sheet = hostOf(tree, 'pane-layout-supporting-sheet');
        expect(sheet.props.role).toBe('dialog');
        expect(sheet.props['aria-label']).toBe('Case');
        // Paper's Surface (iOS, Jest's platform) keeps the sheet's size on its outer layer.
        expect(StyleSheet.flatten(hostOf(tree, 'pane-layout-supporting-sheet-outer-layer').props.style).width).toBe(
            METRICS.sideSheetWidth
        );
        // The pane inside the sheet is flat and its header closes the sheet.
        expect(StyleSheet.flatten(hostOf(tree, 'pane-Support').props.style).borderRadius).toBeUndefined();
        expect(labelOf(tree, 'header-Support-close')).toBe('Close');

        press(tree, 'header-Support-close');
        expect(hostOf(tree, 'pane-layout-supporting-sheet')).toBeUndefined();
    });

    it('L3 at expanded keeps list + detail', () => {
        setWindow(1000);
        const tree = render(<PaneLayout {...L3} />);
        expect(inlinePanes(tree)).toEqual(['list', 'detail']);
    });

    it('L2A at medium: one pane, list ⇄ detail, with a back arrow on the detail', () => {
        setWindow(700);
        const onBack = jest.fn();
        const tree = render(<PaneLayout {...L2A} activePane={PANE.LIST} onBack={onBack} />);
        expect(inlinePanes(tree)).toEqual(['list']);
        expect(hostOf(tree, 'header-List-back')).toBeUndefined();
        // A single pane fills the window.
        expect(widthOf(tree, 'list')).toBeUndefined();

        act(() => {
            tree.update(
                <Provider theme={appTheme}>
                    <PaneLayout {...L2A} activePane={PANE.DETAIL} onBack={onBack} />
                </Provider>
            );
        });
        expect(inlinePanes(tree)).toEqual(['detail']);
        expect(labelOf(tree, 'header-Detail-back')).toBe('Back');
        press(tree, 'header-Detail-back');
        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('L2A at large shows both panes and no back arrow', () => {
        setWindow(1400);
        const tree = render(<PaneLayout {...L2A} activePane={PANE.DETAIL} onBack={jest.fn()} />);
        expect(inlinePanes(tree)).toEqual(['list', 'detail']);
        expect(hostOf(tree, 'header-Detail-back')).toBeUndefined();
    });

    it('L2A with the detail fixed: the list leads and flexes, the detail trails at the fixed width', () => {
        setWindow(1400);
        const tree = render(<PaneLayout {...L2A} fixedPane={PANE.DETAIL} activePane={PANE.DETAIL} />);
        const { fixedPane } = paneMetrics(appTheme, SIZE_CLASS.LARGE);

        expect(inlinePanes(tree)).toEqual(['list', 'detail']);
        expect(widthOf(tree, 'detail')).toBe(fixedPane);
        expect(widthOf(tree, 'list')).toBeUndefined();
        // The default fixes the list, as before.
        act(() => {
            tree.update(
                <Provider theme={appTheme}>
                    <PaneLayout {...L2A} activePane={PANE.DETAIL} />
                </Provider>
            );
        });
        expect(widthOf(tree, 'list')).toBe(fixedPane);
        expect(widthOf(tree, 'detail')).toBeUndefined();
    });

    it('L2A with the detail fixed collapses as any list-detail: one pane below expanded, with the way back', () => {
        setWindow(700);
        const onBack = jest.fn();
        const tree = render(<PaneLayout {...L2A} fixedPane={PANE.DETAIL} activePane={PANE.DETAIL} onBack={onBack} />);

        expect(inlinePanes(tree)).toEqual(['detail']);
        expect(widthOf(tree, 'detail')).toBeUndefined();
        press(tree, 'header-Detail-back');
        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('L2B at expanded keeps primary + supporting, the supporting pane trailing and fixed', () => {
        setWindow(1000);
        const tree = render(<PaneLayout {...L2B} />);
        expect(inlinePanes(tree)).toEqual(['primary', 'supporting']);
        expect(widthOf(tree, 'supporting')).toBe(METRICS.fixedPane);
        expect(hostOf(tree, 'header-Primary-show-supporting')).toBeUndefined();
    });

    it('L2B puts the supporting pane on the leading side when asked, from expanded up', () => {
        setWindow(1000);
        const tree = render(<PaneLayout {...L2B} supportingPlacement={SUPPORTING_PLACEMENT.LEADING} />);
        const window = hostOf(tree, 'pane-layout');
        const order = window.children
            .filter((node) => typeof node.type === 'string' || node.props?.testID)
            .map((node) => node.props.testID)
            .filter((id) => /^pane-layout-(primary|supporting)$/.test(id));
        expect(order).toEqual(['pane-layout-supporting', 'pane-layout-primary']);
        expect(StyleSheet.flatten(hostOf(tree, 'pane-layout-primary').props.style).marginLeft).toBe(METRICS.spacer);
    });

    it('L2B at medium: the supporting pane stands below the primary one, both flexible, no sheet', () => {
        setWindow(700);
        const tree = render(<PaneLayout {...L2B} />);

        expect(inlinePanes(tree)).toEqual(['primary', 'supporting']);
        expect(StyleSheet.flatten(hostOf(tree, 'pane-layout').props.style).flexDirection).toBe('column');
        expect(widthOf(tree, 'supporting')).toBeUndefined();
        expect(StyleSheet.flatten(hostOf(tree, 'pane-layout-supporting').props.style).marginTop).toBe(METRICS.spacer);
        expect(hostOf(tree, 'pane-layout-supporting-sheet')).toBeUndefined();
        expect(hostOf(tree, 'header-Primary-show-supporting')).toBeUndefined();
        // A pane, not a sheet, with no close button. Stacked, the panes are one column: the window is V2's
        // `oneColumnWindow`, the window's own color (owner, 2026-12-04), and neither pane has a color of its own.
        expect(StyleSheet.flatten(hostOf(tree, 'pane-layout').props.style).backgroundColor).toBe(
            appTheme.colors.background
        );
        expect(StyleSheet.flatten(hostOf(tree, 'pane-Support').props.style).backgroundColor).toBeUndefined();
        expect(StyleSheet.flatten(hostOf(tree, 'pane-Primary').props.style).backgroundColor).toBeUndefined();
        expect(hostOf(tree, 'header-Support-close')).toBeUndefined();
    });

    describe('supportingBelow (m3: the supporting pane «below the focus pane» on compact and medium)', () => {
        const Scroll = ({ name }) => {
            const { inLayoutScroll } = usePaneContext();
            return <Text testID={`scroll-${name}`}>{String(inLayoutScroll)}</Text>;
        };
        const below = (
            <PaneLayout
                layout={LAYOUT.L2B}
                primary={<Pane testID="pane-Primary">{<Scroll name="primary" />}</Pane>}
                supporting={<Pane testID="pane-Support">{<Scroll name="supporting" />}</Pane>}
                supportingFooter={<Text testID="footer">Place order</Text>}
                supportingBelow
            />
        );
        const textOf = (tree, testID) => hostOf(tree, testID).props.children;
        const isInside = (tree, outer, testID) =>
            hostOf(tree, outer)
                .findAll((node) => node.props.testID === testID)
                .some((node) => typeof node.type === 'string');

        [400, 700].forEach((windowWidth) => {
            it(`at ${windowWidth}: both panes in one scroll, the footer pinned under it, no sheet`, () => {
                setWindow(windowWidth);
                const tree = render(below);

                expect(inlinePanes(tree)).toEqual(['primary', 'supporting']);
                expect(hostOf(tree, 'pane-layout-supporting-sheet')).toBeUndefined();
                expect(isInside(tree, 'pane-layout-scroll', 'pane-layout-primary')).toBe(true);
                expect(isInside(tree, 'pane-layout-scroll', 'pane-layout-supporting')).toBe(true);
                // Each pane keeps its content's height, the supporting one a spacer below the primary one.
                expect(StyleSheet.flatten(hostOf(tree, 'pane-layout-primary').props.style)?.flex).toBeUndefined();
                expect(StyleSheet.flatten(hostOf(tree, 'pane-layout-supporting').props.style).marginTop).toBe(
                    METRICS.spacer
                );
                expect(textOf(tree, 'scroll-primary')).toBe('true');
                expect(textOf(tree, 'scroll-supporting')).toBe('true');
                // Pinned once, outside the scroll and the supporting pane.
                expect(isInside(tree, 'pane-layout-footer', 'footer')).toBe(true);
                expect(isInside(tree, 'pane-layout-scroll', 'footer')).toBe(false);
                expect(tree.root.findAll((node) => node.props.testID === 'footer' && node.type === 'Text')).toHaveLength(
                    1
                );
            });
        });

        it('beside the primary pane (expanded), the supporting Pane draws the footer at its bottom; no scroll', () => {
            setWindow(1000);
            const tree = render(below);

            expect(inlinePanes(tree)).toEqual(['primary', 'supporting']);
            expect(hostOf(tree, 'pane-layout-scroll')).toBeUndefined();
            expect(hostOf(tree, 'pane-layout-footer')).toBeUndefined();
            expect(isInside(tree, 'pane-Support', 'footer')).toBe(true);
            expect(isInside(tree, 'pane-Primary', 'footer')).toBe(false);
            expect(textOf(tree, 'scroll-supporting')).toBe('false');
        });

        it('without it, compact keeps the bottom sheet (a map host, Ride)', () => {
            setWindow(400);
            const tree = render(<PaneLayout {...L2B} />);
            expect(hostOf(tree, 'pane-layout-scroll')).toBeUndefined();
            expect(inlinePanes(tree)).toEqual(['primary']);
        });

        it('a ScreenWrapper in a pane the layout scrolls draws no scroll view of its own', () => {
            setWindow(400);
            const tree = render(
                <PaneLayout
                    layout={LAYOUT.L2B}
                    primary={
                        <Pane testID="pane-Primary">
                            <ScreenWrapper testID="frame">
                                <Text>Lines</Text>
                            </ScreenWrapper>
                        </Pane>
                    }
                    supporting={slot('Support')}
                    supportingBelow
                />
            );
            expect(hostOf(tree, 'pane-layout-primary').findAllByType(ScrollView)).toHaveLength(0);
        });
    });

    it('L2B at compact: the primary pane alone, the supporting one in a standard bottom sheet over it', () => {
        setWindow(400);
        const { SafeAreaInsetsContext } = jest.requireActual('react-native-safe-area-context');
        const onToggleSupporting = jest.fn();
        const Insets = () => {
            const insets = React.useContext(SafeAreaInsetsContext);
            return <Text testID="primary-insets">{String(insets?.bottom)}</Text>;
        };
        const tree = render(
            <SafeAreaInsetsContext.Provider value={{ top: 20, bottom: 34, left: 0, right: 0 }}>
                <PaneLayout
                    layout={LAYOUT.L2B}
                    primary={<Insets />}
                    supporting={slot('Support')}
                    supportingLabel="Booking"
                    onToggleSupporting={onToggleSupporting}
                />
            </SafeAreaInsetsContext.Provider>
        );

        expect(inlinePanes(tree)).toEqual(['primary']);
        const sheet = hostOf(tree, 'pane-layout-supporting-sheet');
        expect(sheet.props['aria-label']).toBe('Booking');
        // The sheet clears the bottom inset; the primary pane ends at the peek's top (MD3's 56 above that inset).
        expect(StyleSheet.flatten(sheet.props.style).paddingBottom).toBe(34);
        expect(hostOf(tree, 'primary-insets').props.children).toBe(String(METRICS.bottomSheetPeekHeight + 34));
        // In the sheet the pane is flat and keeps no close button: the standard sheet stays, its handle expands it.
        expect(StyleSheet.flatten(hostOf(tree, 'pane-Support').props.style).backgroundColor).toBeUndefined();
        expect(hostOf(tree, 'header-Support-close')).toBeUndefined();
        const gorhom = tree.root.findByType(require('@jmstechnologiesinc/bottom-sheet').default);
        expect(gorhom.props.snapPoints).toEqual([METRICS.bottomSheetPeekHeight + 34]);
        expect(gorhom.props.enableDynamicSizing).toBe(true);
        expect(gorhom.props.index).toBe(0);
        expect(gorhom.props.backgroundStyle).toEqual(
            expect.objectContaining({
                backgroundColor: appTheme.colors.surfaceContainerLow,
                borderTopLeftRadius: METRICS.bottomSheetRadius,
            })
        );

        // Dragged up to its content: reported as the supporting pane shown.
        act(() => gorhom.props.onChange(1));
        expect(onToggleSupporting).toHaveBeenLastCalledWith(true);
        expect(tree.root.findByType(require('@jmstechnologiesinc/bottom-sheet').default).props.index).toBe(1);
    });

    it('keeps the primary pane’s instance from compact to medium to expanded and back', () => {
        const mounts = { primary: 0 };
        const Primary = () => {
            const [instance] = React.useState(() => ++mounts.primary);
            return <Text testID="primary-instance">{String(instance)}</Text>;
        };
        const element = (
            <PaneLayout
                layout={LAYOUT.L2B}
                primary={<Primary />}
                supporting={slot('Support')}
                supportingPlacement={SUPPORTING_PLACEMENT.LEADING}
            />
        );
        setWindow(400);
        const tree = render(element);
        [700, 1000, 1400, 700, 400].forEach((width) => {
            setWindow(width);
            expect(hostOf(tree, 'primary-instance').props.children).toBe('1');
        });
        expect(mounts.primary).toBe(1);
    });

    it('lets the host control the supporting sheet', () => {
        setWindow(1400);
        const onToggleSupporting = jest.fn();
        const tree = render(<PaneLayout {...L3} supportingOpen onToggleSupporting={onToggleSupporting} />);

        expect(hostOf(tree, 'pane-layout-supporting-sheet')).toBeDefined();
        press(tree, 'header-Support-close');
        expect(onToggleSupporting).toHaveBeenCalledWith(false);
        // Controlled: it stays open until the host says otherwise.
        expect(hostOf(tree, 'pane-layout-supporting-sheet')).toBeDefined();
    });

    describe('the compact bottom sheet is the fork’s BottomSheet, used directly (CH-40, CH-37)', () => {
        const gorhomOf = (tree) => tree.root.findByType(require('@jmstechnologiesinc/bottom-sheet').default);

        it('is controlled by its index alone, never snapped by hand, and drawn without a sentinel style', () => {
            setWindow(400);
            const BottomSheet = require('@jmstechnologiesinc/bottom-sheet').default;
            const snapToIndex = jest.spyOn(BottomSheet.prototype, 'snapToIndex');
            const tree = render(<PaneLayout {...L2B} />);

            expect(gorhomOf(tree).props.index).toBe(0);
            expect(gorhomOf(tree).props.style).toBeUndefined();
            act(() => gorhomOf(tree).props.onChange(1));
            expect(gorhomOf(tree).props.index).toBe(1);
            act(() => gorhomOf(tree).props.onChange(0));
            expect(gorhomOf(tree).props.index).toBe(0);
            // The handle is the sheet's own component, the MD3 drag handle.
            expect(gorhomOf(tree).props.handleComponent).toBeDefined();
            expect(snapToIndex).not.toHaveBeenCalled();
            snapToIndex.mockRestore();
        });

        it('wraps no slider around the pane: the library’s accessible container is off', () => {
            setWindow(400);
            const tree = render(<PaneLayout {...L2B} supportingLabel="Booking" />);
            const gorhom = gorhomOf(tree);

            expect(gorhom.props.accessible).toBe(false);
            expect(gorhom.props.accessibilityRole).toBeNull();
            expect(gorhom.props.accessibilityLabel).toBeNull();
            expect(tree.root.findAll((node) => node.props.role === 'slider')).toHaveLength(0);
            // The content is named by its own region.
            expect(hostOf(tree, 'pane-layout-supporting-sheet').props.role).toBe('region');
        });

        // CH-42 (the library's scrollable) waits for the device check (Rev 6 §18.3, handoff B2): the measured view stays.
        it('holds its content in the library’s measured view and keeps the expanded sheet below the top inset', () => {
            setWindow(400);
            const tree = render(
                <SafeArea insets={{ top: 24, bottom: 0, left: 0, right: 0 }}>
                    <PaneLayout {...L2B} />
                </SafeArea>
            );
            const { BottomSheetView } = require('@jmstechnologiesinc/bottom-sheet');
            const view = tree.root.findByType(BottomSheetView);
            const inView = view.findAll((node) => node.props.testID === 'pane-layout-supporting-sheet');
            expect(inView).not.toHaveLength(0);
            expect(tree.root.findAllByType(ScrollView)).toHaveLength(0);
            expect(gorhomOf(tree).props.topInset).toBe(24);
            expect(gorhomOf(tree).props.enableDynamicSizing).toBe(true);
        });
    });

    describe('closes the supporting sheet when the window leaves its presentation (D5, CH-51)', () => {
        it('a modal side sheet left open at large does not reappear after extra-large', () => {
            setWindow(1400);
            const onToggleSupporting = jest.fn();
            const tree = render(<PaneLayout {...L3} onToggleSupporting={onToggleSupporting} />);
            press(tree, 'header-Detail-show-supporting');
            expect(hostOf(tree, 'pane-layout-supporting-sheet')).toBeDefined();

            setWindow(1700);
            expect(onToggleSupporting).toHaveBeenLastCalledWith(false);
            setWindow(1400);
            expect(hostOf(tree, 'pane-layout-supporting-sheet')).toBeUndefined();
        });

        it('keeps the sheet open while it stays a sheet, and keeps what the panes hold', () => {
            setWindow(1400);
            const mounts = { detail: 0 };
            const Detail = () => {
                const [instance] = React.useState(() => ++mounts.detail);
                return (
                    <Pane accessibilityLabel="Detail">
                        <PaneHeader title="Detail" testID="header-Detail" />
                        <Text>{String(instance)}</Text>
                    </Pane>
                );
            };
            const tree = render(<PaneLayout {...L3} detail={<Detail />} />);
            press(tree, 'header-Detail-show-supporting');
            setWindow(1300);
            expect(hostOf(tree, 'pane-layout-supporting-sheet')).toBeDefined();
            setWindow(1700);
            setWindow(1400);
            expect(mounts.detail).toBe(1);
        });

        it('a compact sheet expanded is collapsed after medium', () => {
            setWindow(400);
            const tree = render(<PaneLayout {...L2B} />);
            const gorhomOf = () => tree.root.findByType(require('@jmstechnologiesinc/bottom-sheet').default);
            act(() => gorhomOf().props.onChange(1));
            expect(gorhomOf().props.index).toBe(1);
            setWindow(700);
            setWindow(400);
            expect(gorhomOf().props.index).toBe(0);
        });
    });

    it('the show-supporting button exposes the sheet’s open state (CH-36)', () => {
        setWindow(1400);
        const tree = render(<PaneLayout {...L3} />);
        const expandedOf = () =>
            tree.root.findAll(
                (node) =>
                    node.props.testID === 'header-Detail-show-supporting' && node.props['aria-expanded'] !== undefined
            )[0].props['aria-expanded'];

        expect(expandedOf()).toBe(false);
        press(tree, 'header-Detail-show-supporting');
        expect(expandedOf()).toBe(true);
        press(tree, 'header-Support-close');
        expect(expandedOf()).toBe(false);
    });

    describe('development notices (CH-43, CH-44)', () => {
        afterEach(() => jest.restoreAllMocks());

        it('says when no safe-area context is above it, and draws without insets', () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
            setWindow(1400);
            let tree;
            act(() => {
                tree = renderer.create(<PaneLayout layout={LAYOUT.L1} primary={<Text>Primary</Text>} />);
            });
            mounted.push(tree);
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('no safe-area context'));
            expect(hostOf(tree, 'pane-layout-primary')).toBeDefined();
        });

        it('says nothing under Paper’s Provider with valid input', () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
            setWindow(1400);
            render(<PaneLayout {...L3} />);
            expect(warn).not.toHaveBeenCalled();
        });

        it('says what in its input it ignores', () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
            setWindow(700);
            render(
                <PaneLayout
                    {...L2A}
                    primary={slot('Primary')}
                    activePane="map"
                    supportingPlacement="top"
                    fixedPane={PANE.SUPPORTING}
                />
            );
            const notices = warn.mock.calls.map(([message]) => message);
            expect(notices).toEqual([
                'PaneLayout: the primary slot is not a pane of L2A: it is never drawn',
                'PaneLayout: activePane map is neither PANE.LIST nor PANE.DETAIL: the list shows',
                'PaneLayout: supportingPlacement top is not a SUPPORTING_PLACEMENT: it trails',
                'PaneLayout: fixedPane supporting is neither PANE.LIST nor PANE.DETAIL: the list is fixed',
            ]);
        });
    });

    describe('collapses to what fits its own width (a host rail beside it, the token scale)', () => {
        // The console's theme: Paper scales its tokens by the window the page loaded in, 1.157 at 1440 × 900.
        const CONSOLE_SCALE = 1.157;
        const CONSOLE_THEME = {
            ...appTheme,
            spacing: Object.fromEntries(
                Object.entries(appTheme.spacing).map(([key, value]) => [key, (value / SCALE) * CONSOLE_SCALE])
            ),
        };
        const CONSOLE = paneMetrics(CONSOLE_THEME);
        /** The layout in the console, given `width` beside its rail (`AdaptiveNavigationContent`). */
        const renderInConsole = (element, width) => {
            let tree;
            act(() => {
                tree = renderer.create(
                    <Provider theme={CONSOLE_THEME}>
                        <LayoutContext.Provider value={{ ...NO_LAYOUT, width }}>{element}</LayoutContext.Provider>
                    </Provider>
                );
            });
            mounted.push(tree);
            return tree;
        };
        /** The flexible pane's width with the list beside it, in a layout `width` wide. */
        const detailWidth = (width) =>
            width - 2 * paneMetrics(CONSOLE_THEME, SIZE_CLASS.EXPANDED).margin - CONSOLE.spacer - CONSOLE.fixedPane;

        it('at 840 beside the rail the detail would be narrower than the list: one pane at a time', () => {
            // The window's class alone (expanded) would show two panes; the width beside the rail decides, from the
            // first render, with nothing measured.
            setWindow(840);
            const width = 840 - CONSOLE.rail;
            expect(detailWidth(width)).toBeLessThan(CONSOLE.fixedPane);
            const tree = renderInConsole(<PaneLayout {...L2A} activePane={PANE.DETAIL} onBack={jest.fn()} />, width);
            expect(hostOf(tree, 'pane-layout').props.onLayout).toBeUndefined();
            expect(inlinePanes(tree)).toEqual(['detail']);
            expect(labelOf(tree, 'header-Detail-back')).toBe('Back');
        });

        it('at 840 L2B, too narrow for the panes side by side, stacks the supporting one below', () => {
            setWindow(840);
            const tree = renderInConsole(<PaneLayout {...L2B} />, 840 - CONSOLE.rail);
            expect(inlinePanes(tree)).toEqual(['primary', 'supporting']);
            expect(StyleSheet.flatten(hostOf(tree, 'pane-layout').props.style).flexDirection).toBe('column');
        });

        it('at 1024 beside the rail both panes fit, the detail at least as wide as the list', () => {
            setWindow(1024);
            const width = 1024 - CONSOLE.rail;
            expect(detailWidth(width)).toBeGreaterThanOrEqual(CONSOLE.fixedPane);
            const tree = renderInConsole(<PaneLayout {...L2A} />, width);
            expect(inlinePanes(tree)).toEqual(['list', 'detail']);
            expect(widthOf(tree, 'list')).toBe(CONSOLE.fixedPane);
        });

        it('gives each pane its own width, for what lays out inside it (a feed)', () => {
            setWindow(1024);
            const width = 1024 - CONSOLE.rail;
            const Width = ({ testID }) => <Text testID={testID}>{String(useAvailableWidth())}</Text>;
            const tree = renderInConsole(
                <PaneLayout
                    layout={LAYOUT.L2A}
                    list={<Width testID="list-width" />}
                    detail={<Width testID="detail-width" />}
                />,
                width
            );
            expect(hostOf(tree, 'list-width').props.children).toBe(String(CONSOLE.fixedPane));
            expect(hostOf(tree, 'detail-width').props.children).toBe(String(detailWidth(width)));
        });

        it('tells a fixed pane left alone in its row the width it is drawn at (an L2A whose detail is empty)', () => {
            setWindow(1440);
            const Width = () => <Text testID="list-width">{String(useAvailableWidth())}</Text>;
            const tree = renderInConsole(<PaneLayout layout={LAYOUT.L2A} list={<Width />} />, 1440 - CONSOLE.rail);
            expect(inlinePanes(tree)).toEqual(['list']);
            const drawn = widthOf(tree, 'list');
            expect(drawn).toBe(paneMetrics(CONSOLE_THEME, SIZE_CLASS.LARGE).fixedPane);
            expect(hostOf(tree, 'list-width').props.children).toBe(String(drawn));
        });

        it('an XL window whose layout is too narrow for three panes keeps two and a side sheet', () => {
            setWindow(1700);
            const tree = renderInConsole(<PaneLayout {...L3} />, 1100);
            expect(inlinePanes(tree)).toEqual(['list', 'detail']);
            expect(hostOf(tree, 'header-Detail-show-supporting')).toBeDefined();
        });
    });

    it('follows a live window resize from XL to medium and back', () => {
        setWindow(1700);
        const tree = render(<PaneLayout {...L3} />);
        expect(inlinePanes(tree)).toEqual(['list', 'detail', 'supporting']);

        setWindow(700);
        expect(inlinePanes(tree)).toEqual(['list']);

        setWindow(1400);
        expect(inlinePanes(tree)).toEqual(['list', 'detail']);
    });

    it('gives an empty slot no room, and no «show supporting» button without a supporting pane', () => {
        setWindow(700);
        const tree = render(<PaneLayout layout={LAYOUT.L2B} primary={slot('Primary')} />);
        expect(inlinePanes(tree)).toEqual(['primary']);
        expect(hostOf(tree, 'header-Primary-show-supporting')).toBeUndefined();
    });

    it('tells each slot its role', () => {
        setWindow(1700);
        const Role = ({ name }) => {
            const { role, inSheet } = usePaneContext();
            return <Text testID={name}>{`${role}:${inSheet}`}</Text>;
        };
        const tree = render(<PaneLayout layout={LAYOUT.L2A} list={<Role name="a" />} detail={<Role name="b" />} />);
        expect(hostOf(tree, 'a').props.children).toBe('list:false');
        expect(hostOf(tree, 'b').props.children).toBe('detail:false');
    });

    // A phone app keeps its full-bleed screen when the layout shows one pane, and knows it is alone.
    it('tells a pane it shows alone, and a flush layout drops the window padding only then; one column is light', () => {
        const Single = ({ name }) => {
            const { single, fullBleed } = usePaneContext();
            return <Text testID={name}>{`${single}/${fullBleed}`}</Text>;
        };
        const listDetail = (props) => (
            <PaneLayout
                layout={LAYOUT.L2A}
                activePane={PANE.LIST}
                list={<Single name="a" />}
                detail={<Single name="b" />}
                {...props}
            />
        );
        const windowOf = (tree) => StyleSheet.flatten(hostOf(tree, 'pane-layout').props.style);

        setWindow(700);
        const flush = render(listDetail({ flush: true }));
        expect(hostOf(flush, 'a').props.children).toBe('true/true');
        // No window padding at all (CH-15: the `padding: 0` style it had was a no-op).
        expect(windowOf(flush).padding).toBeUndefined();
        expect(windowOf(flush).paddingLeft).toBeUndefined();
        // One column is on the window's color, the whole screen too (owner, 2026-12-04: no light one-column window).
        expect(windowOf(flush).backgroundColor).toBe(appTheme.colors.background);

        // Not flush, a single pane keeps the window's margins, on the same color.
        const framed = render(listDetail({}));
        expect(hostOf(framed, 'a').props.children).toBe('true/false');
        expect(windowOf(framed).padding).toBe(paneMetrics(appTheme, SIZE_CLASS.MEDIUM).margin);
        expect(windowOf(framed).backgroundColor).toBe(appTheme.colors.background);

        // A single-pane layout's pane is the only one too.
        const single = render(<PaneLayout layout={LAYOUT.L1} primary={<Single name="p" />} flush />);
        expect(hostOf(single, 'p').props.children).toBe('false/true');
        expect(windowOf(single).padding).toBeUndefined();

        setWindow(1400);
        const wide = render(listDetail({ flush: true }));
        expect(hostOf(wide, 'a').props.children).toBe('false/false');
        expect(windowOf(wide).padding).toBe(paneMetrics(appTheme, SIZE_CLASS.LARGE).margin);
        // Two columns: the window is V2's `window`, the default background (final review revision §2.4).
        expect(windowOf(wide).backgroundColor).toBe(appTheme.colors.background);
    });

    // Panes are painted by their slot's role in the SurfaceConfig, never by their position (final review revision
    // §2.3; V2, owner D-F1: detail `surfaceContainerLowest`, supporting `surfaceContainerLow`, list and primary none).
    const Colored = ({ name }) => <Text testID={name}>{usePaneSurfaceColor()}</Text>;
    const painted = (tree, testID) => StyleSheet.flatten(hostOf(tree, testID).props.style).backgroundColor;

    it('paints L3 by role: the detail lowest, the supporting pane low, the list showing the default window', () => {
        setWindow(1700);
        const three = render(
            <PaneLayout
                layout={LAYOUT.L3}
                list={
                    <Pane testID="pane-l">
                        <Colored name="l" />
                    </Pane>
                }
                detail={
                    <Pane testID="pane-d">
                        <Colored name="d" />
                    </Pane>
                }
                supporting={
                    <Pane testID="pane-s">
                        <Colored name="s" />
                    </Pane>
                }
            />
        );
        expect(painted(three, 'pane-layout')).toBe(appTheme.colors.background);
        expect(painted(three, 'pane-l')).toBeUndefined();
        expect(painted(three, 'pane-d')).toBe(appTheme.colors.surfaceContainerLowest);
        expect(painted(three, 'pane-s')).toBe(appTheme.colors.surfaceContainerLow);
        expect(hostOf(three, 'l').props.children).toBe(appTheme.colors.background);
        expect(hostOf(three, 'd').props.children).toBe(appTheme.colors.surfaceContainerLowest);
        expect(hostOf(three, 's').props.children).toBe(appTheme.colors.surfaceContainerLow);
    });

    // Paper paints an outlined TextInput's container and the gap behind its label with the theme's `background`: in a
    // pane or a card it is the surface the field stands on (`PaneSurfaceProvider`), not the window's.
    it("gives an outlined field the color of the pane or card it stands on, not the window's", () => {
        setWindow(1700);
        const field = (label) => <TextInput mode="outlined" label={label} value="" onChangeText={() => {}} />;
        const outlineIn = (tree, testID) =>
            StyleSheet.flatten(
                hostOf(tree, testID).findAll(
                    (node) => typeof node.type === 'string' && node.props.testID === 'text-input-outline'
                )[0].props.style
            ).backgroundColor;
        const tree = render(
            <PaneLayout
                layout={LAYOUT.L3}
                list={<Pane testID="pane-l">{field('List')}</Pane>}
                detail={
                    <Pane testID="pane-d">
                        {field('Detail')}
                        <SectionCard title="Card" testID="card">
                            {field('Card')}
                        </SectionCard>
                    </Pane>
                }
                supporting={<Pane testID="pane-s">{field('Support')}</Pane>}
            />
        );
        expect(outlineIn(tree, 'pane-l')).toBe(appTheme.colors.background);
        expect(outlineIn(tree, 'pane-d')).toBe(appTheme.colors.surfaceContainerLowest);
        expect(outlineIn(tree, 'pane-s')).toBe(appTheme.colors.surfaceContainerLow);
        expect(outlineIn(tree, 'card')).toBe(appTheme.colors.surface);
    });

    it('paints L2B by role: the supporting pane low on either side, the primary showing the default window', () => {
        setWindow(1000);
        [SUPPORTING_PLACEMENT.TRAILING, SUPPORTING_PLACEMENT.LEADING].forEach((supportingPlacement) => {
            const tree = render(<PaneLayout {...L2B} supportingPlacement={supportingPlacement} />);
            expect(painted(tree, 'pane-layout')).toBe(appTheme.colors.background);
            expect(painted(tree, 'pane-Primary')).toBeUndefined();
            expect(painted(tree, 'pane-Support')).toBe(appTheme.colors.surfaceContainerLow);
        });
    });

    it('paints L2A by role as the store has it: the detail lowest, the list showing the default window', () => {
        setWindow(1400);
        const tree = render(<PaneLayout {...L2A} fixedPane={PANE.DETAIL} activePane={PANE.DETAIL} />);
        expect(painted(tree, 'pane-layout')).toBe(appTheme.colors.background);
        expect(painted(tree, 'pane-List')).toBeUndefined();
        expect(painted(tree, 'pane-Detail')).toBe(appTheme.colors.surfaceContainerLowest);
    });

    it('paints no window for a layout nested in a pane: its panes stand on the outer pane', () => {
        setWindow(1400);
        const tree = render(
            <PaneLayout
                {...L2A}
                activePane={PANE.DETAIL}
                detail={
                    <Pane testID="pane-outer">
                        <PaneLayout
                            layout={LAYOUT.L2A}
                            activePane={PANE.LIST}
                            testID="inner"
                            list={
                                <Pane testID="pane-inner">
                                    <Colored name="inner-color" />
                                </Pane>
                            }
                        />
                    </Pane>
                }
            />
        );
        expect(painted(tree, 'pane-outer')).toBe(appTheme.colors.surfaceContainerLowest);
        expect(painted(tree, 'inner')).toBeUndefined();
        expect(painted(tree, 'pane-inner')).toBeUndefined();
        expect(hostOf(tree, 'inner-color').props.children).toBe(appTheme.colors.surfaceContainerLowest);
    });

    it("stands a nested layout's header on the outer pane, as its panes", () => {
        setWindow(1400);
        const tree = render(
            <PaneLayout
                {...L2A}
                activePane={PANE.DETAIL}
                detail={
                    <Pane testID="pane-outer">
                        <PaneLayout
                            layout={LAYOUT.L2A}
                            activePane={PANE.LIST}
                            testID="inner"
                            header={<Colored name="inner-header-color" />}
                            list={<Pane testID="pane-inner" />}
                        />
                    </Pane>
                }
            />
        );
        expect(painted(tree, 'pane-outer')).toBe(appTheme.colors.surfaceContainerLowest);
        expect(hostOf(tree, 'inner-header-color').props.children).toBe(appTheme.colors.surfaceContainerLowest);
    });

    it('paints a nested layout given its own surfaces prop by that config', () => {
        setWindow(1400);
        const tree = render(
            <PaneLayout
                {...L2A}
                activePane={PANE.DETAIL}
                detail={
                    <Pane testID="pane-outer">
                        <PaneLayout
                            layout={LAYOUT.L2A}
                            surfaces={SURFACES.V3}
                            testID="inner"
                            list={<Pane testID="pane-inner-list" />}
                            detail={<Pane testID="pane-inner-detail" />}
                        />
                    </Pane>
                }
            />
        );
        expect(painted(tree, 'inner')).toBe(appTheme.colors.surface);
        expect(painted(tree, 'pane-inner-list')).toBe(appTheme.colors.surfaceContainerLow);
        expect(painted(tree, 'pane-inner-detail')).toBe(appTheme.colors.surfaceContainerLow);
    });

    // Mandate §11 (CH-59): prop → the theme's SurfaceConfig → the generic V1; Daxir's V2 is the product theme's.
    it("paints by the theme's SurfaceConfig, and by the generic V1 under a product theme that sets none", () => {
        setWindow(1400);
        const { surfaces: productSurfaces, ...withoutSurfaces } = appTheme;
        expect(productSurfaces).toBe(SURFACES.V2);
        const under = (theme) => {
            let tree;
            act(() => {
                tree = renderer.create(
                    <Provider theme={theme}>
                        <PaneLayout {...L2A} activePane={PANE.DETAIL} />
                    </Provider>
                );
            });
            mounted.push(tree);
            return tree;
        };
        const generic = under(withoutSurfaces);
        expect(painted(generic, 'pane-layout')).toBe(appTheme.colors.surface);
        expect(painted(generic, 'pane-List')).toBeUndefined();
        expect(painted(generic, 'pane-Detail')).toBeUndefined();
        const themed = under({ ...appTheme, surfaces: SURFACES.V3 });
        expect(painted(themed, 'pane-List')).toBe(appTheme.colors.surfaceContainerLow);
        expect(painted(themed, 'pane-Detail')).toBe(appTheme.colors.surfaceContainerLow);
    });

    // Owner 2026-12-03 (the settings' Profile): the detail pane owns its surface, corners and size whatever its
    // content shows. Loading changes only the content, to the shared TNActivityIndicator (Paper's spinner centred),
    // which paints only the pane's own color: the pane, the color its header reads and its width stay those of the
    // loaded content, under V2 and under the official list-detail (OC-1), reached through the theme's config.
    it('keeps the detail pane surface, corners and size while its content is a loading indicator', () => {
        setWindow(1400);
        const loading = (
            <View testID="detail-loading" style={centred.loading}>
                <TNActivityIndicator />
            </View>
        );
        const loaded = <Text testID="detail-loaded">Profile</Text>;
        const element = (theme, content) => (
            <Provider theme={theme}>
                <PaneLayout
                    {...L2A}
                    activePane={PANE.DETAIL}
                    detail={
                        <Pane accessibilityLabel="Detail" testID="pane-Detail">
                            <Colored name="detail-header-color" />
                            {content}
                        </Pane>
                    }
                />
            </Provider>
        );
        const paneOf = (tree) => {
            const style = StyleSheet.flatten(hostOf(tree, 'pane-Detail').props.style);
            return {
                color: style.backgroundColor,
                radius: style.borderRadius,
                // The slot's geometry (the flexible pane here: its flex, no fixed width).
                slot: StyleSheet.flatten(hostOf(tree, 'pane-layout-detail').props.style),
                header: hostOf(tree, 'detail-header-color').props.children,
            };
        };
        const configs = [
            [appTheme, appTheme.colors.surfaceContainerLowest],
            [{ ...appTheme, surfaces: SURFACES.OC1 }, appTheme.colors.surfaceContainerLow],
        ];
        configs.forEach(([theme, detailColor]) => {
            let tree;
            act(() => {
                tree = renderer.create(element(theme, loading));
            });
            mounted.push(tree);
            const whileLoading = paneOf(tree);
            expect(whileLoading).toEqual({
                color: detailColor,
                radius: METRICS.paneRadius,
                slot: expect.any(Object),
                header: detailColor,
            });
            // Nothing in the loading content paints a color other than the pane's (it once painted the window's).
            const painted = hostOf(tree, 'detail-loading')
                .findAll((node) => typeof node.type === 'string' && StyleSheet.flatten(node.props.style)?.backgroundColor)
                .map((node) => StyleSheet.flatten(node.props.style).backgroundColor);
            expect(painted.length).toBeGreaterThan(0);
            expect(painted.every((color) => color === detailColor)).toBe(true);
            // The spinner itself comes past MD3's instant wait (owner, 2026-12-05).
            act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
            expect(hostOf(tree, 'detail-loading').findAllByType(ActivityIndicator)).toHaveLength(1);
            act(() => tree.update(element(theme, loaded)));
            expect(hostOf(tree, 'detail-loaded')).toBeDefined();
            expect(paneOf(tree)).toEqual(whileLoading);
        });
    });

    // Rev 6 CH-04 (F-04): one frozen value per role|inSheet|visible, kept until what it says changes.
    it("keeps each pane's PaneContext value while what it says stays: no pane reader renders on a step in its class", () => {
        const values = { List: [], Detail: [] };
        const Reader = ({ name }) => {
            values[name].push(usePaneContext());
            return null;
        };
        // A new element each time, so an update renders the whole tree again.
        const element = () => (
            <PaneLayout
                layout={LAYOUT.L2A}
                activePane={PANE.LIST}
                list={
                    <Pane accessibilityLabel="List">
                        <Reader name="List" />
                    </Pane>
                }
                detail={
                    <Pane accessibilityLabel="Detail">
                        <Reader name="Detail" />
                    </Pane>
                }
            />
        );
        setWindow(1300);
        const tree = render(element());
        setWindow(1350);
        expect([values.List.length, values.Detail.length]).toEqual([1, 1]);
        act(() => tree.update(<Provider theme={appTheme}>{element()}</Provider>));
        expect(values.List[1]).toBe(values.List[0]);
        expect(values.Detail[1]).toBe(values.Detail[0]);
        expect(Object.isFrozen(values.List[0])).toBe(true);
        // What a value says changes (one pane at a time): a new value.
        setWindow(700);
        expect(values.List[values.List.length - 1]).toMatchObject({ role: PANE.LIST, single: true });
    });

    // Rev 6 CH-12 (F-22): the window stands in the same wrapper with or without a header.
    it('keeps every pane instance when a host gives or takes the header prop', () => {
        const mounts = { list: 0, detail: 0 };
        const Instance = ({ name }) => {
            React.useState(() => ++mounts[name]);
            return null;
        };
        const at = (header) => (
            <PaneLayout
                layout={LAYOUT.L2A}
                header={header}
                list={<Instance name="list" />}
                detail={<Instance name="detail" />}
            />
        );
        const show = (tree, header) => act(() => tree.update(<Provider theme={appTheme}>{at(header)}</Provider>));
        setWindow(1400);
        const tree = render(at(null));
        show(tree, <Text>Bar</Text>);
        expect(hostOf(tree, 'pane-layout-header')).toBeDefined();
        show(tree, null);
        expect(hostOf(tree, 'pane-layout-header')).toBeUndefined();
        expect(mounts).toEqual({ list: 1, detail: 1 });
    });

    // The store's photo under its bar (owner, 2026-12-04): `headerOverContent` lays the shown header over the panes'
    // top instead of above them; without it the header takes its own room.
    it('lays the header over the panes when asked, above them otherwise', () => {
        const at = (over) => (
            <PaneLayout layout={LAYOUT.L2A} header={<Text>Bar</Text>} headerOverContent={over} list={<Text>L</Text>} />
        );
        setWindow(400);
        const styleOf = (tree) => StyleSheet.flatten(hostOf(tree, 'pane-layout-header').props.style) ?? {};
        expect(styleOf(render(at(true)))).toMatchObject({ position: 'absolute', top: 0, left: 0, right: 0 });
        expect(styleOf(render(at(false))).position).toBeUndefined();
    });

    it("clears each side's own safe-area inset at the window, the panes inside getting none; full bleed keeps them", () => {
        const { SafeAreaInsetsContext, useSafeAreaInsets } = jest.requireActual('react-native-safe-area-context');
        const SIDES = { top: 0, bottom: 0, left: 47, right: 21 };
        const Sides = ({ name }) => {
            const { left, right } = useSafeAreaInsets();
            return <Text testID={name}>{`${left}/${right}`}</Text>;
        };
        const withSides = (props) => (
            <SafeAreaInsetsContext.Provider value={SIDES}>
                <PaneLayout layout={LAYOUT.L2A} list={<Sides name="l" />} detail={<Sides name="d" />} {...props} />
            </SafeAreaInsetsContext.Provider>
        );
        const windowOf = (tree) => StyleSheet.flatten(hostOf(tree, 'pane-layout').props.style);

        setWindow(1400);
        const wide = render(withSides({}));
        const { margin } = paneMetrics(appTheme, SIZE_CLASS.LARGE);
        expect(windowOf(wide)).toMatchObject({ paddingLeft: 47 + margin, paddingRight: 21 + margin });
        expect([hostOf(wide, 'l').props.children, hostOf(wide, 'd').props.children]).toEqual(['0/0', '0/0']);

        setWindow(700);
        const flush = render(withSides({ flush: true }));
        expect(windowOf(flush).padding).toBeUndefined();
        expect(windowOf(flush).paddingLeft).toBeUndefined();
        expect(hostOf(flush, 'l').props.children).toBe('47/21');
    });

    // Back from a detail, a phone finds the list where it left it, as under a pushed screen; a pane never drawn (a link
    // opening the detail) mounts nothing until it shows.
    it('keeps the hidden list or detail mounted, not drawn, once drawn, when asked', () => {
        setWindow(700);
        const Seen = ({ name }) => <Text testID={name}>{String(usePaneContext().visible)}</Text>;
        const at = (activePane) => (
            <PaneLayout
                layout={LAYOUT.L2A}
                activePane={activePane}
                list={<Seen name="list" />}
                detail={<Seen name="detail" />}
                keepMounted
            />
        );
        const linked = render(at(PANE.DETAIL));
        expect(inlinePanes(linked)).toEqual(['detail']);
        expect(hostOf(linked, 'list')).toBeUndefined();
        expect(hostOf(linked, 'pane-layout-list-hidden')).toBeUndefined();

        const tree = render(at(PANE.LIST));
        act(() => tree.update(<Provider theme={appTheme}>{at(PANE.DETAIL)}</Provider>));
        expect(inlinePanes(tree)).toEqual(['detail']);
        expect(hostOf(tree, 'detail').props.children).toBe('true');
        expect(hostOf(tree, 'list').props.children).toBe('false');
        expect(StyleSheet.flatten(hostOf(tree, 'pane-layout-list-hidden').props.style).display).toBe('none');

        setWindow(1400);
        expect(hostOf(tree, 'pane-layout-list-hidden')).toBeUndefined();
        expect(hostOf(tree, 'list').props.children).toBe('true');
    });

    // A detail that must be ready before its first row (the store's product, owner 2026-12-03): mounted hidden from the
    // first frame, its state kept, its effects only while it shows (React's Activity).
    it('pre-mounts the hidden detail from the first frame, its effects only while it shows, when asked', () => {
        setWindow(700);
        const mounts = { detail: 0 };
        const effects = [];
        const Detail = () => {
            const [instance] = React.useState(() => ++mounts.detail);
            React.useEffect(() => {
                effects.push('on');
                return () => effects.push('off');
            }, []);
            return <Text testID="detail">{`${instance}/${usePaneContext().visible}`}</Text>;
        };
        const at = (activePane) => (
            <PaneLayout
                layout={LAYOUT.L2A}
                activePane={activePane}
                list={<Text testID="list">list</Text>}
                detail={<Detail />}
                keepMounted
                preMount
            />
        );
        const tree = render(at(PANE.LIST));
        expect(inlinePanes(tree)).toEqual(['list']);
        expect(hostOf(tree, 'detail').props.children).toBe('1/false');
        expect(effects).toEqual([]);

        act(() => tree.update(<Provider theme={appTheme}>{at(PANE.DETAIL)}</Provider>));
        expect(hostOf(tree, 'detail').props.children).toBe('1/true');
        expect(effects).toEqual(['on']);

        act(() => tree.update(<Provider theme={appTheme}>{at(PANE.LIST)}</Provider>));
        expect(hostOf(tree, 'detail').props.children).toBe('1/false');
        expect(effects).toEqual(['on', 'off']);
        expect(mounts.detail).toBe(1);
    });

    // A phone opening a row and coming back must not remount either pane: their state (and a nested navigator's
    // scroll) lives in that instance.
    it('keeps each pane instance across a list → detail → list round trip on one pane', () => {
        setWindow(700);
        const mounts = { list: 0, detail: 0 };
        const Instance = ({ name }) => {
            const [instance] = React.useState(() => ++mounts[name]);
            return <Text testID={name}>{String(instance)}</Text>;
        };
        const at = (activePane) => (
            <PaneLayout
                layout={LAYOUT.L2A}
                activePane={activePane}
                list={<Instance name="list" />}
                detail={<Instance name="detail" />}
                keepMounted
            />
        );
        const show = (tree, activePane) =>
            act(() => tree.update(<Provider theme={appTheme}>{at(activePane)}</Provider>));
        const tree = render(at(PANE.LIST));
        show(tree, PANE.DETAIL);
        expect(inlinePanes(tree)).toEqual(['detail']);
        show(tree, PANE.LIST);
        expect(inlinePanes(tree)).toEqual(['list']);
        expect(mounts).toEqual({ list: 1, detail: 1 });
        expect([hostOf(tree, 'list').props.children, hostOf(tree, 'detail').props.children]).toEqual(['1', '1']);
    });

    // The screen's top app bar above the panes (owner, 2026-12-02): shown with the list, gone when the detail shows
    // alone (it has its own bar), the top inset its own while it shows, and never a pane, nor the header itself (kept
    // mounted, hidden, 2026-12-03), remounted for it.
    it('draws the header above the panes while the list shows, clearing the top inset, on the window color', () => {
        const { SafeAreaInsetsContext, useSafeAreaInsets } = jest.requireActual('react-native-safe-area-context');
        const mounts = { list: 0, detail: 0, header: 0 };
        const Instance = ({ name }) => {
            const [instance] = React.useState(() => ++mounts[name]);
            const { top } = useSafeAreaInsets();
            return <Text testID={name}>{`${instance}/${top}`}</Text>;
        };
        const Header = () => {
            React.useState(() => ++mounts.header);
            return <Text testID="header-color">{usePaneSurfaceColor()}</Text>;
        };
        const at = (activePane) => (
            <SafeAreaInsetsContext.Provider value={{ top: 20, bottom: 0, left: 0, right: 0 }}>
                <PaneLayout
                    layout={LAYOUT.L2A}
                    activePane={activePane}
                    header={<Header />}
                    list={<Instance name="list" />}
                    detail={<Instance name="detail" />}
                    flush
                    keepMounted
                />
            </SafeAreaInsetsContext.Provider>
        );
        const show = (tree, activePane) =>
            act(() => tree.update(<Provider theme={appTheme}>{at(activePane)}</Provider>));

        setWindow(1400);
        const wide = render(at(PANE.LIST));
        expect(hostOf(wide, 'pane-layout-header')).toBeDefined();
        expect(hostOf(wide, 'header-color').props.children).toBe(appTheme.colors.background);
        expect([hostOf(wide, 'list').props.children, hostOf(wide, 'detail').props.children]).toEqual(['1/0', '1/0']);

        setWindow(700);
        Object.assign(mounts, { list: 0, detail: 0, header: 0 });
        const phone = render(at(PANE.LIST));
        // One column: the header stands on the window, the same color as beside two columns (owner, 2026-12-04).
        expect(hostOf(phone, 'header-color').props.children).toBe(appTheme.colors.background);
        expect(hostOf(phone, 'list').props.children).toBe('1/0');
        show(phone, PANE.DETAIL);
        expect(hostOf(phone, 'pane-layout-header')).toBeUndefined();
        expect(hostOf(phone, 'pane-layout-header-hidden')).toBeDefined();
        expect(hostOf(phone, 'detail').props.children).toBe('1/20');
        show(phone, PANE.LIST);
        expect(hostOf(phone, 'pane-layout-header')).toBeDefined();
        expect(mounts).toEqual({ list: 1, detail: 1, header: 1 });
    });

    // One owner of the window's margin (owner, 2026-12-02, spacing audit §7): the layout pads the window, and a Body
    // in one of its panes never adds the margin again: the pane's own 16 where the pane has a color (MD3 list-detail
    // codelab), none where it has none, its edge unseen (owner, 2026-12-04); a full-bleed pane is the screen, so a
    // Body there keeps the window's margin.
    it('owns the window margin: a Body adds the pane inset in a painted pane, none in an unpainted one', () => {
        setWindow(1426);
        const large = paneMetrics(appTheme, SIZE_CLASS.LARGE);
        const body = (testID) => (
            <Pane accessibilityLabel={testID}>
                <Body testID={testID} />
            </Pane>
        );
        const bodyIn = (flush) => render(<PaneLayout layout={LAYOUT.L1} flush={flush} primary={body('body')} />);
        const sidePadding = (tree, testID = 'body') =>
            StyleSheet.flatten(hostOf(tree, testID).props.style).paddingHorizontal;
        expect(StyleSheet.flatten(hostOf(bodyIn(false), 'pane-layout').props.style).padding).toBe(large.margin);
        // One column: the pane has no color of its own.
        expect(sidePadding(bodyIn(false))).toBe(0);
        expect(sidePadding(bodyIn(true))).toBe(large.margin);
        // Two columns: V2 paints the detail, not the list.
        const listDetail = render(
            <PaneLayout layout={LAYOUT.L2A} list={body('list-body')} detail={body('detail-body')} />
        );
        expect(sidePadding(listDetail, 'list-body')).toBe(0);
        expect(sidePadding(listDetail, 'detail-body')).toBe(large.paneInset);
        expect(large.paneInset).toBe(16);
    });

    // A form's column (640) is centred where the pane shows no edge; a pane with a color of its own bounds it, so the
    // form fills it rather than standing off its edges (owner, 2026-12-04).
    it('caps a form body in an unpainted pane, not in a painted one', () => {
        setWindow(1426);
        const form = (testID) => (
            <Pane accessibilityLabel={testID}>
                <Body>
                    <Body width="form" testID={testID} />
                </Body>
            </Pane>
        );
        const tree = render(<PaneLayout layout={LAYOUT.L2A} list={form('list-form')} detail={form('detail-form')} />);
        const maxWidthOf = (testID) => StyleSheet.flatten(hostOf(tree, testID).props.style).maxWidth;
        expect(maxWidthOf('list-form')).toBe(bodyMaxWidth(appTheme, 'form'));
        expect(maxWidthOf('detail-form')).toBeUndefined();
    });

    // MD3's window margins are the leading and trailing ones; below, the margin keeps a painted pane's rounded corners
    // off the window's edge, and an unpainted pane runs to it (owner, 2026-12-04).
    it('keeps a bottom margin only below a pane with a color of its own', () => {
        setWindow(1426);
        const large = paneMetrics(appTheme, SIZE_CLASS.LARGE);
        const bottomOf = (tree) => StyleSheet.flatten(hostOf(tree, 'pane-layout').props.style).paddingBottom;
        expect(bottomOf(render(<PaneLayout layout={LAYOUT.L1} primary={<Pane accessibilityLabel="p" />} />))).toBe(0);
        expect(
            bottomOf(
                render(
                    <PaneLayout
                        layout={LAYOUT.L2A}
                        list={<Pane accessibilityLabel="list" />}
                        detail={<Pane accessibilityLabel="detail" />}
                    />
                )
            )
        ).toBe(large.margin);
    });

    // Rev 6 Phase 1A geometry: one row rule (CH-06, F-03 + F-18 + N-15) and one side inset rule for nested layouts and
    // sheets (CH-07 / F-67, CH-09 / F-66, owner D3), the nested arrangement by its own width (CN-25).
    describe('tells each pane the width it is drawn at, and its content the one side inset', () => {
        const Probe = ({ name }) => {
            const width = useAvailableWidth();
            const inset = useSideInset();
            const { inPane } = useLayoutContext();
            return <Text testID={name}>{`${width}|${inset}|${inPane}`}</Text>;
        };
        const probe = (tree, name) => hostOf(tree, name).props.children;
        const windowStyle = (tree, testID = 'pane-layout') => StyleSheet.flatten(hostOf(tree, testID).props.style);

        it('L2B stacked at 700: each pane is told the whole inner width it is drawn at, 652 (F-03)', () => {
            setWindow(700);
            const medium = paneMetrics(appTheme, SIZE_CLASS.MEDIUM);
            const tree = render(
                <PaneLayout layout={LAYOUT.L2B} primary={<Probe name="p" />} supporting={<Probe name="s" />} />
            );
            expect(inlinePanes(tree)).toEqual(['primary', 'supporting']);
            expect(700 - 2 * medium.margin).toBe(652);
            expect(probe(tree, 'p')).toBe('652|16|true');
            expect(probe(tree, 's')).toBe('652|16|true');
        });

        it('fits its panes in the room its sides’ safe-area insets leave: a right inset of 47 moves the boundary', () => {
            setWindow(1300);
            const large = paneMetrics(appTheme, SIZE_CLASS.LARGE);
            const RIGHT = 47;
            // The detail exactly as wide as the list beside it, after the margins and the right inset.
            const boundary = 2 * large.margin + RIGHT + large.spacer + 2 * large.fixedPane;
            const at = (width, right) =>
                render(
                    <SafeArea insets={{ ...NO_INSETS, right }}>
                        <LayoutContext.Provider value={{ ...NO_LAYOUT, width }}>
                            <PaneLayout {...L2A} />
                        </LayoutContext.Provider>
                    </SafeArea>
                );
            expect(inlinePanes(at(boundary, RIGHT))).toEqual(['list', 'detail']);
            expect(inlinePanes(at(boundary - 1, RIGHT))).toEqual(['list']);
            expect(inlinePanes(at(boundary - 1, 0))).toEqual(['list', 'detail']);
        });

        it('a layout nested in a pane pads by the pane inset, 16, and arranges by its own width’s class (F-67, CN-25)', () => {
            setWindow(1400);
            const large = paneMetrics(appTheme, SIZE_CLASS.LARGE);
            const outerDetail = 1400 - 2 * large.margin - large.spacer - large.fixedPane;
            // The room it is given is an expanded width on a large window: MD3's 360 fixed pane, not the window's 412.
            expect(sizeClassOf(outerDetail)).toBe(SIZE_CLASS.EXPANDED);
            const nested = paneMetrics(appTheme, SIZE_CLASS.EXPANDED);
            expect(nested.fixedPane).not.toBe(large.fixedPane);
            const tree = render(
                <PaneLayout
                    {...L2A}
                    detail={
                        <Pane testID="pane-outer">
                            <PaneLayout
                                layout={LAYOUT.L2A}
                                testID="inner"
                                header={<Probe name="nested-header" />}
                                list={<Probe name="nested-list" />}
                                detail={<Probe name="nested-detail" />}
                            />
                        </Pane>
                    }
                />
            );
            expect(windowStyle(tree).padding).toBe(large.margin);
            // Under its shown header, no top margin (m3 breakpoints: leading and trailing margins).
            expect(windowStyle(tree, 'inner')).toMatchObject({
                padding: 16,
                paddingTop: 0,
                paddingLeft: 16,
                paddingRight: 16,
            });
            const innerDetail = outerDetail - 2 * 16 - nested.spacer - nested.fixedPane;
            expect(probe(tree, 'nested-list')).toBe(`${nested.fixedPane}|16|true`);
            expect(probe(tree, 'nested-detail')).toBe(`${innerDetail}|16|true`);
            // Its header spans it, on the outer pane's inset as its own margin.
            expect(probe(tree, 'nested-header')).toBe(`${outerDetail}|16|true`);
        });

        it('keeps the window margin for a layout that is not nested, its header on the window margin', () => {
            setWindow(1400);
            const { margin } = paneMetrics(appTheme, SIZE_CLASS.LARGE);
            const tree = render(<PaneLayout {...L2A} header={<Probe name="header" />} />);
            expect(windowStyle(tree)).toMatchObject({
                padding: margin,
                paddingTop: 0,
                paddingLeft: margin,
                paddingRight: margin,
            });
            expect(probe(tree, 'header')).toBe(`1400|${margin}|false`);
        });

        // MD3's window margins are the leading and trailing ones (m3 breakpoints › Spacing): under a shown header the
        // panes start at its bottom edge; without one the margin stays on top only above a pane with a color of its
        // own, as below it (owner, 2026-12-04).
        it('keeps the top margin only above a painted pane with no header', () => {
            setWindow(1400);
            const { margin } = paneMetrics(appTheme, SIZE_CLASS.LARGE);
            expect(windowStyle(render(<PaneLayout {...L2A} />)).paddingTop).toBe(margin);
            const withHeader = render(<PaneLayout {...L2A} header={<Probe name="header" />} />);
            expect(windowStyle(withHeader).paddingTop).toBe(0);
            // One column: no pane has a color of its own.
            setWindow(700);
            expect(windowStyle(render(<PaneLayout {...L2A} />)).paddingTop).toBe(0);
        });

        it('a side sheet holds its content on the pane inset, 16, as the inline pane does (F-66, owner D3)', () => {
            setWindow(1400);
            const large = paneMetrics(appTheme, SIZE_CLASS.LARGE);
            expect(large.margin).toBe(24);
            const tree = render(<PaneLayout {...L3} supporting={<Probe name="sheet" />} />);
            press(tree, 'header-Detail-show-supporting');
            expect(probe(tree, 'sheet')).toBe(`${large.sideSheetWidth}|16|true`);
        });

        it('the compact bottom sheet holds its content on the pane inset, spanning the layout', () => {
            setWindow(400);
            const tree = render(
                <PaneLayout layout={LAYOUT.L2B} primary={<Probe name="p" />} supporting={<Probe name="sheet" />} />
            );
            expect(probe(tree, 'sheet')).toBe('400|16|true');
        });
    });
});

describe('Pane and PaneHeader outside a layout', () => {
    it('Pane is a named surface region with the large shape', () => {
        const tree = render(<Pane accessibilityLabel="Queue" testID="pane" />);
        const pane = hostOf(tree, 'pane');
        expect(pane.props.role).toBe('region');
        expect(pane.props['aria-label']).toBe('Queue');
        const style = StyleSheet.flatten(pane.props.style);
        expect(style.backgroundColor).toBe(appTheme.colors.surface);
        expect(style.borderRadius).toBe(METRICS.paneRadius);
    });

    // Supplement final revision §2.6 (CH-62): outside a layout a screen is one column, on the theme's oneColumnWindow.
    it("an unpainted Pane and a reader stand on the theme's one-column window: V2's background, V1's surface", () => {
        const Color = ({ testID }) => <Text testID={testID}>{usePaneSurfaceColor()}</Text>;
        const { surfaces: _surfaces, ...withoutSurfaces } = appTheme;
        const colorsUnder = (theme) => {
            let tree;
            act(() => {
                tree = renderer.create(
                    <Provider theme={theme}>
                        <Color testID="bare" />
                        <Pane surface={false}>
                            <Color testID="in-pane" />
                        </Pane>
                    </Provider>
                );
            });
            mounted.push(tree);
            return [hostOf(tree, 'bare').props.children, hostOf(tree, 'in-pane').props.children];
        };
        const { background } = appTheme.colors;
        expect(colorsUnder(appTheme)).toEqual([background, background]);
        expect(colorsUnder(withoutSurfaces)).toEqual([appTheme.colors.surface, appTheme.colors.surface]);
    });

    it('PaneHeader draws the title, subtitle, actions and its own back arrow with host labels', () => {
        const onBack = jest.fn();
        const onRefresh = jest.fn();
        const tree = render(
            <PaneHeader
                title="Queue"
                subtitle="3 open"
                onBack={onBack}
                backLabel="Atrás"
                actions={[{ icon: 'refresh', label: 'Refresh', onPress: onRefresh, testID: 'refresh' }]}
            />
        );
        const json = JSON.stringify(tree.toJSON());
        expect(json).toContain('Queue');
        expect(json).toContain('3 open');
        expect(labelOf(tree, 'pane-header-back')).toBe('Atrás');
        press(tree, 'refresh');
        press(tree, 'pane-header-back');
        expect(onRefresh).toHaveBeenCalledTimes(1);
        expect(onBack).toHaveBeenCalledTimes(1);
        expect(hostOf(tree, 'pane-header-close')).toBeUndefined();
    });

    // The system's one bar (owner, 2026-12-04): its title is Paper's own Appbar.Content, so Paper spaces it (its 12 dp
    // inside the bar's 4: 16 dp, as Compose Material 3's TopAppBar) in every place it stands: alone, with a subtitle,
    // after a back arrow, at the top of a window. No caller pads it.
    it("PaneHeader's title is Paper's Appbar.Content, spaced by Paper wherever the bar stands", () => {
        const contentStyleOf = (element) => {
            const tree = render(<SafeArea>{element}</SafeArea>);
            const [content] = tree.root.findAllByType(Appbar.Content);
            return StyleSheet.flatten(content.props.style);
        };
        expect(contentStyleOf(<PaneHeader title="Queue" />)).toMatchObject({ marginLeft: 12 });
        expect(contentStyleOf(<PaneHeader title="Queue" subtitle="3 open" />)).toMatchObject({ marginLeft: 12 });
        expect(contentStyleOf(<PaneHeader title="Queue" onBack={() => {}} />)).toMatchObject({ marginLeft: 12 });
        expect(contentStyleOf(<PaneHeader title="Queue" statusBarHeight={0} />)).toMatchObject({ marginLeft: 12 });
        expect(contentStyleOf(<PaneHeader title="Queue" leading={null} />)).toMatchObject({ marginLeft: 12 });
    });

    it("PaneHeader leads with the caller's `leading` (none for null) over its own back arrow", () => {
        const onBack = jest.fn();
        const none = render(<PaneHeader title="Queue" onBack={onBack} leading={null} />);
        expect(hostOf(none, 'pane-header-back')).toBeUndefined();
        const own = render(
            <PaneHeader title="Queue" onBack={onBack} leading={<Appbar.Action icon="menu" testID="menu" />} />
        );
        expect(hostOf(own, 'menu')).toBeDefined();
        expect(hostOf(own, 'pane-header-back')).toBeUndefined();
    });

    // The bar is the surface it stands on, given to Paper as the theme's `surface` (the role Appbar paints flat).
    it('PaneHeader paints the surface it stands on through Paper, at the top of a window as in a pane', () => {
        const barColorOf = (element) => {
            const tree = render(<SafeArea>{element}</SafeArea>);
            return tree.root.findAllByType(Appbar)[0].props.theme.colors.surface;
        };
        expect(barColorOf(<PaneHeader title="Queue" />)).toBe(appTheme.colors.background);
        expect(barColorOf(<PaneHeader title="Queue" statusBarHeight={24} />)).toBe(appTheme.colors.background);
    });
});
