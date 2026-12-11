jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import Body from '../../Layout/Body';
import { appTheme } from '../../Theme/appTheme';
import ImageCards from '../ImageCards';

// The cards share their row: never more columns than cards, nor than the most the host gives. On a theme that renders
// dp 1:1 (Paper scales its tokens under jest).

const IDENTITY = {
    ...appTheme,
    roundness: 4,
    spacing: Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`x${index + 1}`, 4 * (index + 1)])),
};
const INITIAL_WINDOW = Dimensions.get('window');

afterEach(() =>
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    })
);

const cardWidth = (window, count, props) => {
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width: window, height: 1000 } });
    });
    const items = Array.from({ length: count }, (_, index) => ({ key: `${index}`, title: 'Title', text: 'Text' }));
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={IDENTITY}>
                <Body width="contained">
                    <ImageCards items={items} testID="cards" {...props} />
                </Body>
            </Provider>
        );
    });
    const [item] = tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === 'cards-item-0');
    const { width } = StyleSheet.flatten(item.props.style);
    act(() => tree.unmount());
    return width;
};

describe('ImageCards', () => {
    it.each([
        ['two cards share a wide window’s row', 1440, 2, {}, 692],
        ['one column on a phone', 390, 2, {}, 358],
        ['four compact ones stand in a row on a desktop', 1440, 4, { compact: true }, 342],
        ['no more columns than the host’s most', 834, 4, { compact: true, maxColumns: 2 }, 389],
        ['and on a tall tablet', 1024, 4, { compact: true, maxColumns: 2 }, 484],
    ])('%s', (_, window, count, props, width) => {
        expect(cardWidth(window, count, props)).toBe(width);
    });
});
