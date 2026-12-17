jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Menu, Provider, Searchbar, TextInput } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import FormSelectField from '../FormSelectField';
import { drawnInput } from './__fixtures__/drawnInput';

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

const { colors } = appTheme;

const COLORS = [
    { value: 'SIL', label: 'Silver' },
    { value: 'BLK', label: 'Black' },
];

const select = (props) =>
    render(
        <FormSelectField label="Color" value="SIL" options={COLORS} onSelect={() => {}} testID="color" {...props} />
    );

const buttons = (tree) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.accessibilityRole === 'button');

const dropdownIcons = (tree) => tree.root.findAllByType(TextInput.Icon);

// Alta y consola plan 2.6: a read-only pick is shown as a read-only field — no menu, no dropdown, enabled colours.
describe('FormSelectField', () => {
    it('opens its menu from a button with a dropdown icon while editable, and reports the pick', () => {
        const onSelect = jest.fn();
        const tree = select({ onSelect });
        expect(dropdownIcons(tree)).toHaveLength(1);
        expect(buttons(tree).map((node) => node.props.testID)).toContain('color');
        act(() => tree.root.find((node) => node.props.testID === 'color' && node.props.onPress).props.onPress());
        act(() => tree.root.find((node) => node.props.testID === 'color.BLK').props.onPress());
        expect(onSelect).toHaveBeenCalledWith(COLORS[1]);
    });

    it('marks the picked option in its menu with a check', () => {
        const tree = select();
        act(() => tree.root.find((node) => node.props.testID === 'color' && node.props.onPress).props.onPress());
        expect(tree.root.findAllByType(Menu.Item).map((item) => item.props.trailingIcon)).toEqual(['check', undefined]);
    });

    it('opens its menu from the dropdown icon too, which is no second control inside the field (daxir-qa #368)', () => {
        const tree = select();
        const [icon] = dropdownIcons(tree);
        expect(icon.props).toMatchObject({ focusable: false, 'aria-hidden': true });
        expect(buttons(tree)[0].props.accessibilityLabel).toBe('Color');
        expect(tree.root.findByType(Menu).props.visible).toBe(false);

        act(() => icon.props.onPress());

        expect(tree.root.findByType(Menu).props.visible).toBe(true);
    });

    it('stays a disabled button with no dropdown when disabled, as before', () => {
        const tree = select({ disabled: true });
        expect(dropdownIcons(tree)).toHaveLength(0);
        expect(buttons(tree)[0].props.accessibilityState).toMatchObject({ disabled: true });
        expect(drawnInput(tree, 'Silver').textColor).toBe(colors.onSurfaceDisabled);
    });

    it('under readOnly: the label in a read-only field, no menu, no dropdown, no button, enabled colours', () => {
        const tree = select({ readOnly: true, highlighted: true });
        expect(tree.root.findAllByType(Menu)).toHaveLength(0);
        expect(dropdownIcons(tree)).toHaveLength(0);
        expect(buttons(tree)).toHaveLength(0);
        const drawn = drawnInput(tree, 'Silver');
        expect(drawn).toMatchObject({ editable: false, textColor: colors.onSurface, outlineColor: colors.primary });
        expect(JSON.stringify(tree.toJSON())).toContain('"Changed"');
        // The testID names the field the reader meets: the input itself.
        const input = tree.root.find((node) => node.type === 'TextInput' && node.props.value === 'Silver');
        expect(input.props.testID).toBe('color');
    });

    describe('with filterable (daxir-qa #362)', () => {
        const MAKES = [
            { value: 'vpic:448', label: 'Toyota' },
            { value: 'vpic:441', label: 'Tesla' },
            { value: 'dx:citroen', label: 'Citroën' },
        ];
        const listedOf = (tree) =>
            tree.root
                .findAllByType(Menu.Item)
                .filter((item) => !item.props.disabled)
                .map((item) => item.props.title);
        const search = (tree) => tree.root.findAll((node) => node.props.testID === 'make.search')[0];
        const openMenu = (tree) =>
            act(() => tree.root.find((node) => node.props.testID === 'make' && node.props.onPress).props.onPress());
        const makeField = (props) =>
            render(
                <FormSelectField label="Make" options={MAKES} onSelect={() => {}} testID="make" filterable {...props} />
            );

        it('narrows the options as the search is typed: «tes» finds Tesla, accents and case ignored', () => {
            const tree = makeField();
            openMenu(tree);
            expect(listedOf(tree)).toEqual(['Toyota', 'Tesla', 'Citroën']);
            // The search is Paper's own Searchbar, at the head of the menu.
            expect(tree.root.findAllByType(Searchbar)).toHaveLength(1);
            expect(search(tree).props).toMatchObject({ autoFocus: true, accessibilityLabel: 'Search: Make' });

            act(() => search(tree).props.onChangeText('tes'));
            expect(listedOf(tree)).toEqual(['Tesla']);

            act(() => search(tree).props.onChangeText('CITROEN'));
            expect(listedOf(tree)).toEqual(['Citroën']);
        });

        // Audit 2026-12-14: no source names «Enter picks the first match», so a match is picked as any option is.
        it('picks a match as any option is picked, never on Enter, and starts the search empty when opened again', () => {
            const onSelect = jest.fn();
            const tree = makeField({ onSelect });
            openMenu(tree);
            act(() => search(tree).props.onChangeText('t'));
            expect(search(tree).props.onSubmitEditing).toBeUndefined();
            act(() => tree.root.findAllByType(Menu.Item)[0].props.onPress());
            expect(onSelect).toHaveBeenCalledWith(MAKES[0]);
            expect(tree.root.findByType(Menu).props.visible).toBe(false);

            openMenu(tree);
            expect(search(tree).props.value).toBe('');
        });

        it('says so when nothing matches', () => {
            const onSelect = jest.fn();
            const tree = makeField({ onSelect });
            openMenu(tree);
            act(() => search(tree).props.onChangeText('zzz'));
            expect(listedOf(tree)).toEqual([]);
            expect(tree.root.findAllByType(Menu.Item).map((item) => item.props.title)).toEqual([
                'Nothing matches the search.',
            ]);
            expect(onSelect).not.toHaveBeenCalled();
        });

        it('is off by default: no search, every option', () => {
            const tree = select();
            act(() => tree.root.find((node) => node.props.testID === 'color' && node.props.onPress).props.onPress());
            expect(tree.root.findAll((node) => node.props.testID === 'color.search')).toHaveLength(0);
            expect(tree.root.findAllByType(Menu.Item)).toHaveLength(COLORS.length);
        });
    });

    it('under readOnly shows a stored value the options no longer list by its name', () => {
        const tree = select({ readOnly: true, value: 'dx:retired', displayValue: 'Champagne' });
        expect(drawnInput(tree, 'Champagne').editable).toBe(false);
    });
});
