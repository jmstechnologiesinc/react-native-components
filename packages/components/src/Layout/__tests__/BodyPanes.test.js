import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import Body from '../Body';
import { LayoutContext, NO_LAYOUT, useAvailableWidth } from '../LayoutContext';
import { paneMetrics, SIZE_CLASS, tokenScale } from '../metrics';
import Pane from '../Pane';
import { fitsWeights, fitsWidth, paneSplit } from '../paneArrangement';
import Panes, { usePaneSplit } from '../Panes';

// The body and its panes: the width each subtree is given, from the window's first frame, and how panes stand in it.
// Geometry and boundaries run on a theme that renders dp 1:1 (Paper scales its tokens under jest), as metrics.test.js;
// a few cases run on the scaled theme too.

const IDENTITY = {
    ...appTheme,
    roundness: 4,
    spacing: Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`x${index + 1}`, 4 * (index + 1)])),
};
const INITIAL_WINDOW = Dimensions.get('window');
const HERO = [{ weight: 2 }, { weight: 3 }];
const HALVES = [{}, {}];

const setWindow = (width) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height: 1000 } });
    });

const mounted = [];

const render = (element, theme = IDENTITY) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={theme}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
    });
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    });
});

const isHost = (node) => typeof node.type === 'string';
const hostOf = (tree, testID) => tree.root.findAll((node) => isHost(node) && node.props.testID === testID)[0];
const styleOf = (tree, testID) => StyleSheet.flatten(hostOf(tree, testID).props.style);

// Reports the width its subtree is given.
const Probe = ({ testID }) => <View testID={testID} width={useAvailableWidth()} />;
const widthOf = (tree, testID) => hostOf(tree, testID).props.width;

const SplitProbe = ({ panes }) => {
    const split = usePaneSplit(panes);
    return <View testID="split" split={split} />;
};

describe('the pane rule (identity theme)', () => {
    const expanded = paneMetrics(IDENTITY, SIZE_CLASS.EXPANDED);
    const large = paneMetrics(IDENTITY, SIZE_CLASS.LARGE);

    // Hero panes 2:3 in a contained body: the window less 2 × 24.
    it.each([
        [971, false],
        [972, true],
        [973, true],
    ])('hero 2:3 at a %i window: side by side %s (the 2 share at least the 360 fixed pane)', (window, expected) => {
        expect(fitsWeights(window - 48, HERO, expanded)).toBe(expected);
    });

    it('shares the room left after the spacer by weight, fixed panes at fixedPane', () => {
        expect(paneSplit(976, HERO, expanded, true)).toEqual({ sideBySide: true, widths: [380.8, 571.2] });
        expect(paneSplit(1392, HERO, large, true)).toEqual({ sideBySide: true, widths: [547.2, 820.8] });
        expect(paneSplit(1552, [{ fixed: true }, {}, {}], large, true)).toEqual({
            sideBySide: true,
            widths: [412, 546, 546],
        });
    });

    it('the fixed pane widens to 412 from large up: 1199 and 1200 both fit the hero, at their own fixed pane', () => {
        expect(paneSplit(1151, HERO, expanded, true).sideBySide).toBe(true);
        expect(paneSplit(1152, HERO, large, true)).toEqual({ sideBySide: true, widths: [451.2, 676.8] });
    });

    it('stacks when a flexible pane would be narrower than a fixed one, each pane the whole width, in order', () => {
        expect(paneSplit(792, HERO, expanded, true)).toEqual({ sideBySide: false, widths: [792, 792] });
        expect(paneSplit(700, [{ fixed: true }, {}], expanded, true)).toEqual({
            sideBySide: false,
            widths: [700, 700],
        });
    });

    it('never puts panes side by side on a compact or medium window, whatever the room (MD3: one pane)', () => {
        expect(paneSplit(791, HALVES, paneMetrics(IDENTITY, SIZE_CLASS.MEDIUM), false).sideBySide).toBe(false);
        expect(paneSplit(792, HALVES, expanded, true).sideBySide).toBe(true);
    });

    it('one pane, or only fixed panes, always fit', () => {
        expect(fitsWeights(100, [{}], expanded)).toBe(true);
        expect(fitsWeights(100, [{ fixed: true }, { fixed: true }], expanded)).toBe(true);
        expect(paneSplit(100, [{}], expanded, true)).toEqual({ sideBySide: false, widths: [100] });
    });

    it('fitsWidth weighs the panes the layout fixes: a fixed detail leaves the list as the flexible one', () => {
        const listDetail = { panes: ['list', 'detail'], single: false };
        // The flexible pane exactly as wide as the fixed one: the boundary of both readings.
        const boundary = 2 * expanded.margin + expanded.spacer + 2 * expanded.fixedPane;
        [boundary - 1, boundary, boundary + 1].forEach((width) =>
            expect(fitsWidth(listDetail, width, expanded, new Set(['detail']))).toBe(
                fitsWidth(listDetail, width, expanded)
            )
        );
        expect(fitsWidth(listDetail, boundary - 1, expanded, new Set(['detail']))).toBe(false);
        expect(fitsWidth(listDetail, boundary, expanded, new Set(['detail']))).toBe(true);
    });

    it('is the same rule as fitsWidth for equal panes (fitsWidth subtracts the margins itself)', () => {
        const twoFlexible = { panes: ['detail', 'primary'], single: false };
        [767, 768, 769, 900].forEach((width) =>
            expect(fitsWidth(twoFlexible, width, expanded)).toBe(
                fitsWeights(width - 2 * expanded.margin, HALVES, expanded)
            )
        );
    });
});

describe('Body (identity theme)', () => {
    const page = (props) => (
        <Body testID="body" {...props}>
            <Probe testID="probe" />
        </Body>
    );

    it.each([
        // window, margin, available
        [360, 16, 328],
        [599, 16, 567],
        [600, 24, 552],
        [1439, 24, 1391],
        [1440, 24, 1392],
        [1441, 24, 1392],
        [1599, 24, 1392],
        [1600, 24, 1392],
        [3840, 24, 1392],
    ])('contained at %i: margin %i, available %i from the first frame', (window, margin, available) => {
        setWindow(window);
        const tree = render(page({ width: 'contained' }));
        expect(widthOf(tree, 'probe')).toBe(available);
        expect(styleOf(tree, 'body')).toMatchObject({
            width: '100%',
            maxWidth: 1440,
            alignSelf: 'center',
            paddingHorizontal: margin,
        });
    });

    it('full spans the window, no maximum', () => {
        setWindow(1920);
        const tree = render(page({}));
        expect(widthOf(tree, 'probe')).toBe(1872);
        expect(styleOf(tree, 'body').maxWidth).toBeUndefined();
    });

    it("keeps the page's own vertical style, never its side padding", () => {
        setWindow(1000);
        const tree = render(page({ style: { paddingTop: 48, gap: 64, paddingHorizontal: 0 } }));
        expect(styleOf(tree, 'body')).toMatchObject({ paddingTop: 48, gap: 64, paddingHorizontal: 24 });
    });

    it('takes the room its parents give it (a pane, beside a rail), never a measurement of itself', () => {
        setWindow(1440);
        const tree = render(
            <LayoutContext.Provider value={{ ...NO_LAYOUT, width: 1139 }}>{page({})}</LayoutContext.Provider>
        );
        expect(widthOf(tree, 'probe')).toBe(1139 - 2 * 24);
        // Nothing to measure: a screen hidden under another (measured 0 on the web) keeps its width.
        expect(hostOf(tree, 'body').props.onLayout).toBeUndefined();
    });

    it('follows a resized window in the same render', () => {
        setWindow(1024);
        const tree = render(page({ width: 'contained' }));
        expect(widthOf(tree, 'probe')).toBe(976);
        setWindow(1300);
        expect(widthOf(tree, 'probe')).toBe(1252);
    });

    it("nested: adds no margins and takes its parent's width, never the window's, capped at its own maximum", () => {
        setWindow(1920);
        const tree = render(
            <Body testID="outer">
                <Body testID="inner" width="contained">
                    <Probe testID="probe" />
                </Body>
            </Body>
        );
        expect(widthOf(tree, 'probe')).toBe(1440);
        expect(styleOf(tree, 'inner').paddingHorizontal).toBe(0);
        expect(hostOf(tree, 'inner').props.onLayout).toBeUndefined();
    });

    it.each([
        // window, column: the window less its margins (16 compact / 24 medium+) up to the readable 640.
        [360, 328],
        [599, 567],
        [600, 552],
        [687, 639],
        [688, 640],
        [840, 640],
        [1600, 640],
    ])("a form's column (Body form in Body) at %i: %i wide inside the window's margins, centred", (window, width) => {
        setWindow(window);
        const tree = render(
            <Body>
                <Body testID="form" width="form">
                    <Probe testID="probe" />
                </Body>
            </Body>
        );
        expect(widthOf(tree, 'probe')).toBe(width);
        expect(styleOf(tree, 'form')).toMatchObject({ maxWidth: 640, alignSelf: 'center', paddingHorizontal: 0 });
    });

    it('nested in a pane: the pane is its parent', () => {
        setWindow(1440);
        const tree = render(
            <Body width="contained">
                <Panes>
                    <Pane weight={2}>
                        <Body testID="inner">
                            <Probe testID="probe" />
                        </Body>
                    </Pane>
                    <Pane weight={3} />
                </Panes>
            </Body>
        );
        expect(widthOf(tree, 'probe')).toBeCloseTo(547.2);
        expect(styleOf(tree, 'inner').paddingHorizontal).toBe(0);
    });
});

describe('Panes (identity theme)', () => {
    const hero = (props = {}) => (
        <Body width="contained">
            <Panes {...props}>
                <Pane weight={2} surface={false} testID="text">
                    <Probe testID="text-width" />
                </Pane>
                <Pane weight={3} surface={false} testID="photo">
                    <Probe testID="photo-width" />
                </Pane>
            </Panes>
        </Body>
    );
    const order = (tree) =>
        tree.root
            .findAll((node) => isHost(node) && ['text', 'photo'].includes(node.props.testID))
            .map((node) => node.props.testID);

    it.each([
        // window, side by side, text pane, photo pane (§5)
        [360, false, 328, 328],
        [840, false, 792, 792],
        [971, false, 923, 923],
        [972, true, 360, 540],
        [1024, true, 380.8, 571.2],
        [1200, true, 451.2, 676.8],
        [1440, true, 547.2, 820.8],
        [1920, true, 547.2, 820.8],
    ])('the hero at %i: side by side %s, panes %d / %d', (window, sideBySide, text, photo) => {
        setWindow(window);
        const tree = render(hero());
        expect(styleOf(tree, 'panes').flexDirection).toBe(sideBySide ? 'row' : undefined);
        expect(styleOf(tree, 'panes').gap).toBe(24);
        expect(widthOf(tree, 'text-width')).toBeCloseTo(text);
        expect(widthOf(tree, 'photo-width')).toBeCloseTo(photo);
        expect(order(tree)).toEqual(['text', 'photo']);
    });

    it('side by side: flexible slots grow by weight from nothing, a fixed slot is its width', () => {
        // A full body at 1920: 1872 less two spacers and the 412 fixed pane leaves 1412, 470.7 for the weight-1 pane.
        setWindow(1920);
        const tree = render(
            <Body>
                <Panes>
                    <Pane fixed />
                    <Pane />
                    <Pane weight={2} />
                </Panes>
            </Body>
        );
        expect(styleOf(tree, 'panes-0')).toMatchObject({ width: 412, flexShrink: 0 });
        expect(styleOf(tree, 'panes-1')).toMatchObject({ flexGrow: 1, flexBasis: 0, minWidth: 0 });
        expect(styleOf(tree, 'panes-2')).toMatchObject({ flexGrow: 2, flexBasis: 0, minWidth: 0 });
    });

    it('stacked: one under the other in reading order, slots unsized', () => {
        setWindow(700);
        const tree = render(hero());
        expect(order(tree)).toEqual(['text', 'photo']);
        expect(hostOf(tree, 'panes-0').props.style).toBeNull();
    });

    it.each([
        ['stretch', 'stretch'],
        ['center', 'center'],
        ['start', 'flex-start'],
    ])('align %s places the panes %s against each other', (align, alignItems) => {
        setWindow(1440);
        expect(styleOf(render(hero({ align })), 'panes').alignItems).toBe(alignItems);
    });

    it('usePaneSplit gives the decision Panes lays out, for a part placed outside the panes', () => {
        setWindow(839);
        const stacked = render(
            <Body>
                <SplitProbe panes={HALVES} />
            </Body>
        );
        expect(hostOf(stacked, 'split').props.split).toEqual({ sideBySide: false, widths: [791, 791] });
        setWindow(840);
        const sideBySide = render(
            <Body>
                <SplitProbe panes={HALVES} />
            </Body>
        );
        expect(hostOf(sideBySide, 'split').props.split).toEqual({ sideBySide: true, widths: [384, 384] });
    });
});

describe('Pane', () => {
    it('without the new props: the same styles as before (flex 1, clipped surface, large shape)', () => {
        const tree = render(<Pane testID="pane" />, appTheme);
        expect(styleOf(tree, 'pane')).toEqual({
            flex: 1,
            overflow: 'hidden',
            backgroundColor: appTheme.colors.surface,
            borderRadius: paneMetrics(appTheme).paneRadius,
        });
    });

    it('under Panes grows into its slot (flexGrow, never flex 1); its own children are not slots', () => {
        setWindow(1440);
        const tree = render(
            <Body>
                <Panes>
                    <Pane testID="outer">
                        <Pane testID="inner" />
                    </Pane>
                </Panes>
            </Body>
        );
        expect(styleOf(tree, 'outer').flexGrow).toBe(1);
        expect(styleOf(tree, 'outer').flex).toBeUndefined();
        expect(styleOf(tree, 'inner').flex).toBe(1);
    });

    it('surface={false}: transparent, no corners, nothing clipped', () => {
        const tree = render(<Pane testID="pane" surface={false} />);
        expect(styleOf(tree, 'pane')).toEqual({ flex: 1 });
    });
});

describe('on the scaled theme (Paper scales its tokens under jest)', () => {
    const scale = tokenScale(appTheme);

    it('caps a contained body at 1440 dp in tokens, its margin a token', () => {
        setWindow(4000);
        const tree = render(
            <Body testID="body" width="contained">
                <Probe testID="probe" />
            </Body>,
            appTheme
        );
        const { margin } = paneMetrics(appTheme, SIZE_CLASS.EXTRA_LARGE);
        expect(styleOf(tree, 'body').maxWidth).toBeCloseTo(1440 * scale);
        expect(widthOf(tree, 'probe')).toBeCloseTo(1440 * scale - 2 * margin);
    });

    it('decides the hero by the scaled fixed pane: 40 % of the room after the spacer', () => {
        const metrics = paneMetrics(appTheme, SIZE_CLASS.EXPANDED);
        const threshold = metrics.fixedPane / 0.4 + metrics.spacer;
        expect(fitsWeights(threshold - 1, HERO, metrics)).toBe(false);
        expect(fitsWeights(threshold + 1, HERO, metrics)).toBe(true);
    });
});
