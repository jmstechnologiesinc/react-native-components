import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import Feed, { feedColumns } from '../Feed';
import { LayoutContext, NO_LAYOUT } from '../LayoutContext';
import { paneMetrics, SIZE_CLASS, sizeClassOf } from '../metrics';
import { restoreWindow, setWindow } from './__fixtures__/window';

// MD3's feed: as many columns as fit at least a fixed pane wide, each item as wide as its column.

const METRICS = paneMetrics(appTheme);
// Widths are taken from the theme's tokens; the default gap is MD3's most between cards, 8 dp.
const GAP = appTheme.spacing.x2;
const TWO_COLUMNS = 2 * METRICS.feedColumnMinWidth + GAP;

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
    });
    restoreWindow();
});

const hostOf = (tree, testID) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === testID)[0];

const flatStyle = (node) => Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean));

/** The feed in the width its parents give it (a pane's, a body's, the room beside a rail). */
const givenWidth = (width, element) => (
    <LayoutContext.Provider value={{ ...NO_LAYOUT, width }}>{element}</LayoutContext.Provider>
);

const feed = () => (
    <Feed>
        <Text key="ride">Ride</Text>
        <Text key="delivery">Delivery</Text>
        {null}
        <Text key="driver">Driver</Text>
    </Feed>
);

describe('feedColumns', () => {
    it('is one column until two fit at least a fixed pane wide each, with the gap between them', () => {
        expect(feedColumns(TWO_COLUMNS - 1, METRICS, GAP).columns).toBe(1);
        expect(feedColumns(TWO_COLUMNS, METRICS, GAP).columns).toBe(2);
        expect(feedColumns(3 * METRICS.feedColumnMinWidth + 2 * GAP, METRICS, GAP).columns).toBe(3);
    });

    it('fits columns at a given `minWidth` instead of the fixed pane', () => {
        expect(feedColumns(2 * 240 + GAP, METRICS, GAP, 240).columns).toBe(2);
        expect(feedColumns(2 * 240 + GAP - 1, METRICS, GAP, 240).columns).toBe(1);
    });

    it('never has more columns than `maxColumns`, which then share the whole width', () => {
        const width = 3 * METRICS.feedColumnMinWidth + 2 * GAP;
        expect(feedColumns(width, METRICS, GAP, undefined, 2)).toEqual({
            columns: 2,
            itemWidth: Math.floor((width - GAP) / 2),
        });
        expect(feedColumns(TWO_COLUMNS - 1, METRICS, GAP, undefined, 2).columns).toBe(1);
    });

    it('is never fewer than one column, however narrow the width', () => {
        expect(feedColumns(100, METRICS, GAP)).toEqual({ columns: 1, itemWidth: 100 });
    });

    it('shares the width between the columns in whole dp, so a row never wraps by a fraction', () => {
        const width = TWO_COLUMNS + 101;
        const { itemWidth } = feedColumns(width, METRICS, GAP);
        expect(itemWidth).toBe(Math.floor((width - GAP) / 2));
        expect(2 * itemWidth + GAP).toBeLessThanOrEqual(width);
    });
});

describe('Feed', () => {
    it('lays its items out in a wrapping row, each as wide as its column, the gap between them both ways', () => {
        const tree = render(givenWidth(TWO_COLUMNS + 100, feed()));
        expect(hostOf(tree, 'feed').props.onLayout).toBeUndefined();
        expect(flatStyle(hostOf(tree, 'feed'))).toEqual(
            expect.objectContaining({ flexDirection: 'row', flexWrap: 'wrap', gap: GAP })
        );
        expect(GAP).toBe(8);
        const itemWidth = Math.floor((TWO_COLUMNS + 100 - GAP) / 2);
        // An empty child is not an item.
        expect(['feed-item-0', 'feed-item-1', 'feed-item-2'].map((id) => flatStyle(hostOf(tree, id)).width)).toEqual([
            itemWidth,
            itemWidth,
            itemWidth,
        ]);
        expect(hostOf(tree, 'feed-item-3')).toBeUndefined();
    });

    it('with `rowGap`, its rows stand that far apart and its columns keep the gap', () => {
        const tree = render(
            givenWidth(
                TWO_COLUMNS,
                <Feed rowGap={0}>
                    <Text key="ride">Ride</Text>
                </Feed>
            )
        );
        const style = flatStyle(hostOf(tree, 'feed'));
        expect([style.columnGap, style.rowGap, style.gap]).toEqual([GAP, 0, undefined]);
    });

    it('is a single column as wide as itself on a phone', () => {
        const tree = render(givenWidth(358, feed()));
        expect(flatStyle(hostOf(tree, 'feed-item-0')).width).toBe(358);
    });

    it('takes its columns from the width its pane gives it, not the window, from its first render', () => {
        setWindow(4 * TWO_COLUMNS);
        const tree = render(givenWidth(TWO_COLUMNS - 1, feed()));
        expect(flatStyle(hostOf(tree, 'feed-item-0')).width).toBe(TWO_COLUMNS - 1);
    });

    it("outside any layout, takes its columns from the window's width, and follows a resized window", () => {
        setWindow(TWO_COLUMNS);
        const tree = render(feed());
        expect(flatStyle(hostOf(tree, 'feed-item-0')).width).toBe(Math.floor((TWO_COLUMNS - GAP) / 2));
        setWindow(TWO_COLUMNS - 1);
        expect(flatStyle(hostOf(tree, 'feed-item-0')).width).toBe(Math.floor(TWO_COLUMNS - 1));
    });

    it('keeps the 360 column minimum on large and wider windows, where the fixed pane is 412', () => {
        const fourColumns = 4 * METRICS.feedColumnMinWidth + 3 * GAP;
        const sizeClass = sizeClassOf(fourColumns);
        expect([SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE]).toContain(sizeClass);
        expect(paneMetrics(appTheme, sizeClass).fixedPane).toBeGreaterThan(METRICS.feedColumnMinWidth);

        setWindow(fourColumns);
        const tree = render(feed());
        expect(flatStyle(hostOf(tree, 'feed-item-0')).width).toBe(Math.floor((fourColumns - 3 * GAP) / 4));
    });
});
