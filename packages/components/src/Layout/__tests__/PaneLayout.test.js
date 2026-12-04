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
import { Dimensions, StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import Body from '../Body';
import { LayoutContext, NO_LAYOUT, useAvailableWidth } from '../LayoutContext';
import { appTheme } from '../../Theme/appTheme';
import {
    LAYOUT,
    PANE,
    Pane,
    PaneHeader,
    PaneLayout,
    paneMetrics,
    SIZE_CLASS,
    SUPPORTING_PLACEMENT,
    tokenScale,
    usePaneContext,
    usePaneSurfaceColor,
} from '..';
import { SURFACES } from '../surfaces';

// The pane scaffold per window size: which panes show, how wide, and the
// buttons PaneHeader adds from the layout (back, show supporting, close).

jest.useFakeTimers();

const INITIAL_WINDOW = Dimensions.get('window');
const SCALE = tokenScale(appTheme);
const METRICS = paneMetrics(appTheme);

/** Sets the window to `width` raw pixels: MD3 breakpoints are dp, and a web dp is a CSS pixel. */
const setWindow = (width) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height: 1000 } });
    });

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
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    });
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

    it('reads the class from the raw window width, whatever the token scale: 1700 pixels are XL', () => {
        setWindow(1700);
        const tree = render(<PaneLayout {...L3} />);
        expect(SCALE).toBeGreaterThan(0);
        expect(inlinePanes(tree)).toEqual(['list', 'detail', 'supporting']);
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
        // A pane, not a sheet, with no close button. Stacked, the panes are one column: the window is light and
        // neither pane has a color of its own (owner, 2026-12-03).
        expect(StyleSheet.flatten(hostOf(tree, 'pane-layout').props.style).backgroundColor).toBe(
            appTheme.colors.surfaceContainerLowest
        );
        expect(StyleSheet.flatten(hostOf(tree, 'pane-Support').props.style).backgroundColor).toBeUndefined();
        expect(StyleSheet.flatten(hostOf(tree, 'pane-Primary').props.style).backgroundColor).toBeUndefined();
        expect(hostOf(tree, 'header-Support-close')).toBeUndefined();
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
        expect(windowOf(flush).padding).toBe(0);
        // One column is light, the whole screen too (owner, 2026-12-03).
        expect(windowOf(flush).backgroundColor).toBe(appTheme.colors.surfaceContainerLowest);

        // Not flush, a single pane keeps the window's margins, light too.
        const framed = render(listDetail({}));
        expect(hostOf(framed, 'a').props.children).toBe('true/false');
        expect(windowOf(framed).padding).toBe(paneMetrics(appTheme, SIZE_CLASS.MEDIUM).margin);
        expect(windowOf(framed).backgroundColor).toBe(appTheme.colors.surfaceContainerLowest);

        // A single-pane layout's pane is the only one too.
        const single = render(<PaneLayout layout={LAYOUT.L1} primary={<Single name="p" />} flush />);
        expect(hostOf(single, 'p').props.children).toBe('false/true');
        expect(windowOf(single).padding).toBe(0);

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
        expect(windowOf(flush).padding).toBe(0);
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
        // One column: the header stands on the light window (owner, 2026-12-03).
        expect(hostOf(phone, 'header-color').props.children).toBe(appTheme.colors.surfaceContainerLowest);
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
    // in one of its panes adds the pane's own 16, never the margin again; a full-bleed pane is the screen, so a Body
    // there keeps the window's margin.
    it('owns the window margin: a Body in a pane adds the pane inset, in a full-bleed pane the margin', () => {
        setWindow(1426);
        const large = paneMetrics(appTheme, SIZE_CLASS.LARGE);
        const bodyIn = (flush) =>
            render(
                <PaneLayout
                    layout={LAYOUT.L1}
                    flush={flush}
                    primary={
                        <Pane accessibilityLabel="primary">
                            <Body testID="body" />
                        </Pane>
                    }
                />
            );
        const sidePadding = (tree) => StyleSheet.flatten(hostOf(tree, 'body').props.style).paddingHorizontal;
        expect(StyleSheet.flatten(hostOf(bodyIn(false), 'pane-layout').props.style).padding).toBe(large.margin);
        expect(sidePadding(bodyIn(false))).toBe(large.paneInset);
        expect(large.paneInset).toBe(16);
        expect(sidePadding(bodyIn(true))).toBe(large.margin);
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
});
