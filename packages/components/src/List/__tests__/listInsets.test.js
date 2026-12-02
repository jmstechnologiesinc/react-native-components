jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { StyleSheet, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { List, Provider } from 'react-native-paper';

import IconList from '../../Landing/IconList';
import Body from '../../Layout/Body';
import ListDivider from '../../ListRow/ListDivider';
import ListRow from '../../ListRow/ListRow';
import { appTheme } from '../../Theme/appTheme';
import ListItem from '../ListItem';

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
    });

    it("inside a Body: none of the item's own, its leading element on the body's edge", () => {
        const tree = render(
            <Body>
                <ListItem title="Title" left={LEADING} />
            </Body>
        );
        expect(flat(leadingOf(tree).props.style).marginLeft).toBe(0);
        expect(flat(itemOf(tree).props.style)).toMatchObject({ paddingLeft: 0, paddingRight: 0 });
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
