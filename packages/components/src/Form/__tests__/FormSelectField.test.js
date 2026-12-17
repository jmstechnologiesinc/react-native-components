jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { List, Menu, Provider, Searchbar, TextInput } from 'react-native-paper';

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

    describe('with variant="search" (daxir-qa #362)', () => {
        const MAKES = [
            { value: 'vpic:448', label: 'Toyota' },
            { value: 'vpic:441', label: 'Tesla' },
            { value: 'dx:citroen', label: 'Citroën' },
        ];
        const listedOf = (tree) =>
            tree.root.findAllByType(List.Item).map((item) => item.props.title);
        const search = (tree) => tree.root.findByType(Searchbar);
        const openSearch = (tree) =>
            act(() => tree.root.find((node) => node.props.testID === 'make' && node.props.onPress).props.onPress());
        const makeField = (props) =>
            render(
                <FormSelectField
                    label="Make"
                    options={MAKES}
                    onSelect={() => {}}
                    testID="make"
                    variant="search"
                    {...props}
                />
            );

        it('opens MD3’s focused search instead of a menu, with the back arrow that closes it', () => {
            const tree = makeField();
            expect(tree.root.findAllByType(Menu)).toHaveLength(0);
            expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);

            openSearch(tree);

            expect(search(tree).props).toMatchObject({
                mode: 'bar',
                icon: 'arrow-left',
                autoFocus: true,
                accessibilityLabel: 'Search: Make',
                searchAccessibilityLabel: 'Back',
                clearAccessibilityLabel: 'Clear',
            });
            act(() => search(tree).props.onIconPress());
            expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
        });

        it('narrows the options as the search is typed: «tes» finds Tesla, accents and case ignored', () => {
            const tree = makeField();
            openSearch(tree);
            expect(listedOf(tree)).toEqual(['Toyota', 'Tesla', 'Citroën']);

            act(() => search(tree).props.onChangeText('tes'));
            expect(listedOf(tree)).toEqual(['Tesla']);

            act(() => search(tree).props.onChangeText('CITROEN'));
            expect(listedOf(tree)).toEqual(['Citroën']);
        });

        // Audit 2026-12-14: no source names «Enter picks the first match», so a match is picked as any option is.
        it('picks a match as any option is picked, never on Enter, and starts the search empty when opened again', () => {
            const onSelect = jest.fn();
            const tree = makeField({ onSelect });
            openSearch(tree);
            act(() => search(tree).props.onChangeText('t'));
            expect(search(tree).props.onSubmitEditing).toBeUndefined();
            act(() => tree.root.findAllByType(List.Item)[0].props.onPress());
            expect(onSelect).toHaveBeenCalledWith(MAKES[0]);
            expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);

            openSearch(tree);
            expect(search(tree).props.value).toBe('');
        });

        it('marks the picked option with a check and as selected', () => {
            const tree = makeField({ value: 'vpic:441' });
            openSearch(tree);
            const [toyota, tesla] = tree.root.findAllByType(List.Item);
            expect(toyota.props.accessibilityState).toEqual({ selected: false });
            expect(tesla.props.accessibilityState).toEqual({ selected: true });
            expect(toyota.props.right).toBeUndefined();
            expect(tesla.props.right).toEqual(expect.any(Function));
        });

        it('says so when nothing matches', () => {
            const onSelect = jest.fn();
            const tree = makeField({ onSelect });
            openSearch(tree);
            act(() => search(tree).props.onChangeText('zzz'));
            expect(listedOf(tree)).toEqual(['Nothing matches the search.']);
            expect(onSelect).not.toHaveBeenCalled();
        });

        it('opens nothing when disabled', () => {
            const tree = makeField({ disabled: true });
            openSearch(tree);
            expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
        });
    });

    it('is a menu by default: no search, every option', () => {
        const tree = select();
        act(() => tree.root.find((node) => node.props.testID === 'color' && node.props.onPress).props.onPress());
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
        expect(tree.root.findAllByType(Menu.Item)).toHaveLength(COLORS.length);
    });

    it('under readOnly shows a stored value the options no longer list by its name', () => {
        const tree = select({ readOnly: true, value: 'dx:retired', displayValue: 'Champagne' });
        expect(drawnInput(tree, 'Champagne').editable).toBe(false);
    });
});
