jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { List, Provider } from 'react-native-paper';

import ListRow from '../../ListRow/ListRow';
import { appTheme } from '../../Theme/appTheme';
import ListItem from '../ListItem';
import { MD3_LIST_ITEM, multilineItemStyles } from '../listItemSize';

// MD3's list item container (owner, 2026-12-02, spacing audit §7): 56 at least with a headline alone, 72 with
// supporting text, 8 above and below its content (Paper's own 6 around its row plus the container's 2).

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

const itemStyle = (tree) => StyleSheet.flatten(tree.root.findByType(List.Item).props.style);

describe('MD3 list item size', () => {
    it('is the tokens: 56 one-line, 72 two-line, 8 above and below, 12 with three lines', () => {
        expect(MD3_LIST_ITEM).toEqual({
            oneLineHeight: 56,
            twoLineHeight: 72,
            verticalPadding: 8,
            threeLineVerticalPadding: 12,
        });
    });

    it('multilineItemStyles: two lines of supporting text make 88, one keeps 72, its text at MD3 line heights', () => {
        const tree = render(<ListItem title="Soup" description="Hot" {...multilineItemStyles(appTheme)} />);
        const { props } = tree.root.findByType(List.Item);
        const lineHeight = (style) => StyleSheet.flatten(style).lineHeight;
        const height = (lines) =>
            lineHeight(props.titleStyle) + lines * lineHeight(props.descriptionStyle) + 2 * (6 + paddingVertical);
        const { minHeight, paddingVertical } = itemStyle(tree);

        expect(height(2)).toBe(88);
        expect(minHeight).toBe(72);
        expect(height(1)).toBeLessThanOrEqual(minHeight);
    });

    it.each([
        ['ListItem', (description) => <ListItem title="Bandeja Paisa" description={description} />],
        ['ListRow', (description) => <ListRow title="Profile" description={description} />],
    ])('%s: 56 with a headline alone, 72 with supporting text, centred', (_, element) => {
        expect(itemStyle(render(element(undefined)))).toEqual(
            expect.objectContaining({ minHeight: 56, paddingVertical: 2, justifyContent: 'center' })
        );
        expect(itemStyle(render(element('2.6 mi')))).toEqual(
            expect.objectContaining({ minHeight: 72, paddingVertical: 2 })
        );
    });

    it("ListItem: lines of description, or chips, are supporting text; an empty list of lines is not", () => {
        expect(itemStyle(render(<ListItem title="Soup" description={[]} />)).minHeight).toBe(56);
        expect(itemStyle(render(<ListItem title="Soup" description={['Out of stock']} />)).minHeight).toBe(72);
    });

    it("keeps a caller's own style over the size", () => {
        expect(itemStyle(render(<ListItem title="Soup" style={{ paddingVertical: 0 }} />)).paddingVertical).toBe(0);
    });
});
