jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { StyleSheet, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { List, Provider } from 'react-native-paper';

import IconList from '../../Landing/IconList';
import Body from '../../Layout/Body';
import { LayoutContext, NO_LAYOUT } from '../../Layout/LayoutContext';
import ListDivider from '../../ListRow/ListDivider';
import ListRow from '../../ListRow/ListRow';
import { appTheme } from '../../Theme/appTheme';
import ListItem from '../ListItem';
import ListSection from '../ListSection';
import ListSubheader from '../ListSubheader';

// One rule for the system (owner, 2026-11-30): inside a Layout Body the body owns the side insets, so a list item there
// adds none of its own (as ScreenWrapper.Container); outside a Body Paper's MD3 insets stay (16 before the leading
// element, 24 after the content).

jest.useFakeTimers();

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
});

const LEADING = (props) => <View testID="leading" style={props.style} />;

const leadingOf = (tree) => tree.root.findAll((node) => node.type === 'View' && node.props.testID === 'leading')[0];
const itemOf = (tree) => tree.root.findByType(List.Item);
const flat = (style) => StyleSheet.flatten(style) ?? {};

describe('list insets', () => {
    it("outside a Body: Paper's own insets", () => {
        const tree = render(<ListItem title="Title" left={LEADING} />);
        expect(flat(leadingOf(tree).props.style).marginLeft).toBe(16);
        expect(flat(itemOf(tree).props.style).paddingRight).toBeUndefined();
        // Spanning the window, no side space: square corners (owner 2026-12-04).
        expect(flat(itemOf(tree).props.style).borderRadius).toBeUndefined();
    });

    it("inside a Body: none of the item's own, its leading element on the body's edge", () => {
        const tree = render(
            <Body>
                <ListItem title="Title" left={LEADING} />
            </Body>
        );
        expect(flat(leadingOf(tree).props.style).marginLeft).toBe(0);
        // Beside the window's margin: MD3's filled-state corner, 16 dp, unfilled at rest.
        expect(flat(itemOf(tree).props.style)).toMatchObject({ paddingLeft: 0, paddingRight: 0, borderRadius: 16 });
        expect(flat(itemOf(tree).props.style).backgroundColor).toBeUndefined();
    });

    it("in an uncolored pane within the window's margins: Paper's own insets, rounded; full bleed: square", () => {
        const inPane = (value) => (
            <LayoutContext.Provider value={{ ...NO_LAYOUT, inPane: value, unpaintedPane: value }}>
                <ListItem title="Title" left={LEADING} />
            </LayoutContext.Provider>
        );
        const pane = flat(itemOf(render(inPane(true))).props.style);
        expect(pane.borderRadius).toBe(16);
        expect(pane.paddingRight).toBeUndefined();
        expect(flat(itemOf(render(inPane(false))).props.style).borderRadius).toBeUndefined();
    });

    // Owner 2026-12-04: «los list no pueden ser redondo dentro de una columna colorida».
    it('in a colored pane or sheet: square, with or without a Body', () => {
        const colored = (children) => (
            <LayoutContext.Provider value={{ ...NO_LAYOUT, inPane: true, unpaintedPane: false }}>
                {children}
            </LayoutContext.Provider>
        );
        const item = <ListItem title="Title" left={LEADING} />;
        expect(flat(itemOf(render(colored(item))).props.style).borderRadius).toBeUndefined();
        const inBody = flat(itemOf(render(colored(<Body>{item}</Body>))).props.style);
        expect(inBody.borderRadius).toBeUndefined();
        expect(inBody).toMatchObject({ paddingLeft: 0, paddingRight: 0 });
    });

    it("a group's title starts where its rows' content does: Paper's 16 outside a Body, none inside", () => {
        const subheaderOf = (tree) => flat(tree.root.findByType(List.Subheader).props.style);
        const section = <ListSection title="Account" />;
        expect(subheaderOf(render(section)).paddingHorizontal).toBeUndefined();
        expect(subheaderOf(render(<Body>{section}</Body>)).paddingHorizontal).toBe(0);
        const subheader = (
            <Body>
                <ListSubheader>Help</ListSubheader>
            </Body>
        );
        expect(subheaderOf(render(subheader)).paddingHorizontal).toBe(0);
        // Untitled: Paper's section alone.
        expect(render(<ListSection />).root.findAllByType(List.Subheader)).toHaveLength(0);
    });

    it('a caller’s style still applies over the rule', () => {
        const tree = render(
            <Body>
                <ListItem title="Title" left={LEADING} style={{ paddingRight: 8 }} />
            </Body>
        );
        expect(flat(itemOf(tree).props.style).paddingRight).toBe(8);
    });

    it.each([
        [
            'IconList',
            <IconList key="list" items={[{ key: 'a', title: 'A', description: 'a', icon: 'store' }]} columns={1} />,
        ],
        ['ListRow', <ListRow key="row" title="A" icon="store" />],
    ])('%s follows the same rule inside a Body', (_, list) => {
        const tree = render(<Body>{list}</Body>);
        expect(flat(itemOf(tree).props.style)).toMatchObject({ paddingLeft: 0, paddingRight: 0 });
        const leading = tree.root.findAllByType(List.Icon)[0];
        expect(flat(leading.props.style).marginLeft).toBe(0);
    });
});

// MD3 list specs (Baseline measurements): a divider between rows is inset 16 dp before and 24 dp after, which Paper's
// `horizontalInset` (16/16) cannot draw; it stays Paper's Divider, in `outlineVariant`.
describe('ListDivider', () => {
    const dividerOf = (tree) =>
        flat(tree.root.findAll((node) => node.type === 'View' && node.props.testID === 'divider')[0].props.style);

    it('outside a Body: MD3 list insets, in outline variant', () => {
        const style = dividerOf(render(<ListDivider testID="divider" />));
        expect(style).toMatchObject({
            marginLeft: 16,
            marginRight: 24,
            backgroundColor: appTheme.colors.outlineVariant,
        });
    });

    it('inside a Body: none, the body owns the side insets', () => {
        const style = dividerOf(
            render(
                <Body>
                    <ListDivider testID="divider" />
                </Body>
            )
        );
        expect([style.marginLeft, style.marginRight]).toEqual([undefined, undefined]);
    });

    it('`inset={false}`: flush, as a ListRow drawn flush', () => {
        const style = dividerOf(render(<ListDivider inset={false} testID="divider" />));
        expect([style.marginLeft, style.marginRight]).toEqual([undefined, undefined]);
    });

    it('ignores the props a list hands its separators', () => {
        const style = dividerOf(render(<ListDivider testID="divider" highlighted leadingItem={{ id: 1 }} />));
        expect(style).toMatchObject({ marginLeft: 16, marginRight: 24 });
    });
});

// daxir-qa #119: WCAG 2.2 SC 1.3.1 (Info and Relationships) — a group's title that looks like a heading is exposed as
// one, so a screen reader can jump between the groups (the partner hub's sections).
describe("daxir-qa #119: a list group's title is a heading", () => {
    const headingsOf = (tree) =>
        tree.root.findAll(
            (node) =>
                typeof node.type === 'string' &&
                (node.props.accessibilityRole === 'header' || node.props.role === 'heading')
        );

    it('#119: ListSubheader and a titled ListSection expose their title as a heading', () => {
        expect(headingsOf(render(<ListSubheader>Help</ListSubheader>))).not.toHaveLength(0);
        expect(headingsOf(render(<ListSection title="Account" />))).not.toHaveLength(0);
    });
});
