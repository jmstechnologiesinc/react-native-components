jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { List, Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import ProductListSticky from '../ProductListSticky';

// The catalog beside a product detail (MD3 list-detail): the product the detail shows is the selected row.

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

beforeAll(() => setI18nConfig());

const product = (id, title) => ({
    id,
    title,
    price: { formattedValue: '$24.15' },
    availability: { isOutofStock: false },
});

const SECTIONS = [{ title: 'Platos', data: [product('a', 'Bandeja Paisa'), product('b', 'Ajiaco')] }];

const rowOf = (tree, title) => tree.root.findAll((node) => node.type === List.Item && node.props.title === title)[0];

describe('ProductList.Sticky', () => {
    it('marks the row `isSelected` answers for as the selected one, and only that one', () => {
        const tree = render(
            <ProductListSticky sections={SECTIONS} isSelected={(item) => item.id === 'b'} onPress={jest.fn()} />
        );

        const selected = rowOf(tree, 'Ajiaco');
        expect(selected.props['aria-current']).toBe('true');
        expect(StyleSheet.flatten(selected.props.style).backgroundColor).toBe(appTheme.colors.surfaceContainerHigh);
        expect(rowOf(tree, 'Bandeja Paisa').props['aria-current']).toBeUndefined();
    });

    it('selects nothing without `isSelected`, and still opens the row pressed', () => {
        const onPress = jest.fn();
        const tree = render(<ProductListSticky sections={SECTIONS} onPress={onPress} />);

        expect(rowOf(tree, 'Ajiaco').props['aria-current']).toBeUndefined();
        act(() => rowOf(tree, 'Ajiaco').props.onPress());
        expect(onPress).toHaveBeenCalledWith(SECTIONS[0].data[1]);
    });});
