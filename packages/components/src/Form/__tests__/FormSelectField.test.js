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

const MAKES = [
    { value: 'vpic:448', label: 'Toyota' },
    { value: 'vpic:441', label: 'Tesla' },
    { value: 'dx:citroen', label: 'Citroën' },
];

const select = (props) =>
    render(
        <FormSelectField label="Color" value="SIL" options={COLORS} onSelect={() => {}} testID="color" {...props} />
    );

const buttons = (tree) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.accessibilityRole === 'button');

const dropdownIcons = (tree) => tree.root.findAllByType(TextInput.Icon);
const openSearch = (tree, testID = 'color') =>
    act(() => tree.root.find((node) => node.props.testID === testID && node.props.onPress).props.onPress());
const search = (tree) => tree.root.findByType(Searchbar);
const listedOf = (tree) => tree.root.findAllByType(List.Item).map((item) => item.props.title);

// Alta y consola plan 2.6: a read-only pick is shown as a read-only field — nothing to open, enabled colours.
describe('FormSelectField', () => {
    it('opens the focused search from a button with a dropdown icon while editable, never a menu', () => {
        const tree = select();
        expect(dropdownIcons(tree)).toHaveLength(1);
        expect(buttons(tree).map((node) => node.props.testID)).toContain('color');
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);

        openSearch(tree);

        expect(tree.root.findAllByType(Menu)).toHaveLength(0);
        expect(search(tree).props).toMatchObject({
            mode: 'bar',
            icon: 'arrow-left',
            autoFocus: true,
            accessibilityLabel: 'Search: Color',
            searchAccessibilityLabel: 'Back',
            clearAccessibilityLabel: 'Clear',
        });
    });

    it('opens it from the dropdown icon too, which is no second control inside the field (daxir-qa #368)', () => {
        const tree = select();
        const [icon] = dropdownIcons(tree);
        // Review C3 of wave 3: out of the tab order on the web too (react-native-web 0.21 lets a set `tabIndex` win).
        expect(icon.props).toMatchObject({ focusable: false, tabIndex: -1, 'aria-hidden': true });
        expect(buttons(tree)[0].props.accessibilityLabel).toBe('Color');

        act(() => icon.props.onPress());

        expect(tree.root.findAllByType(Searchbar)).toHaveLength(1);
    });

    it('closes with the back arrow and reports nothing', () => {
        const onSelect = jest.fn();
        const tree = select({ onSelect });
        openSearch(tree);
        act(() => search(tree).props.onIconPress());
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
        expect(onSelect).not.toHaveBeenCalled();
    });

    it('lists every option of a short list and reports the pick', () => {
        const onSelect = jest.fn();
        const tree = select({ onSelect });
        openSearch(tree);
        expect(listedOf(tree)).toEqual(['Silver', 'Black']);

        act(() =>
            tree.root.find((node) => node.props.testID === 'color.picker.BLK' && node.props.onPress).props.onPress()
        );

        expect(onSelect).toHaveBeenCalledWith(COLORS[1]);
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
    });

    it('narrows the options as the search is typed: «tes» finds Tesla, accents and case ignored', () => {
        const tree = select({ label: 'Make', options: MAKES, value: undefined, testID: 'make' });
        openSearch(tree, 'make');
        expect(listedOf(tree)).toEqual(['Toyota', 'Tesla', 'Citroën']);

        act(() => search(tree).props.onChangeText('tes'));
        expect(listedOf(tree)).toEqual(['Tesla']);

        act(() => search(tree).props.onChangeText('CITROEN'));
        expect(listedOf(tree)).toEqual(['Citroën']);
    });

    // Audit 2026-12-14: no source names «Enter picks the first match», so a match is picked as any option is.
    it('picks a match as any option is picked, never on Enter, and starts the search empty when opened again', () => {
        const onSelect = jest.fn();
        const tree = select({ label: 'Make', options: MAKES, value: undefined, testID: 'make', onSelect });
        openSearch(tree, 'make');
        act(() => search(tree).props.onChangeText('t'));
        expect(search(tree).props.onSubmitEditing).toBeUndefined();
        act(() => tree.root.findAllByType(List.Item)[0].props.onPress());
        expect(onSelect).toHaveBeenCalledWith(MAKES[0]);

        openSearch(tree, 'make');
        expect(search(tree).props.value).toBe('');
    });

    it('marks the picked option with a check and as selected', () => {
        const tree = select();
        openSearch(tree);
        const [silver, black] = tree.root.findAllByType(List.Item);
        expect(silver.props.accessibilityState).toEqual({ selected: true });
        expect(black.props.accessibilityState).toEqual({ selected: false });
        expect(silver.props.right).toEqual(expect.any(Function));
        expect(black.props.right).toBeUndefined();
    });

    it('says so when nothing matches', () => {
        const onSelect = jest.fn();
        const tree = select({ onSelect });
        openSearch(tree);
        act(() => search(tree).props.onChangeText('zzz'));
        expect(listedOf(tree)).toEqual(['Nothing matches the search.']);
        expect(onSelect).not.toHaveBeenCalled();
    });

    it('stays a disabled button with no dropdown, opening nothing, when disabled', () => {
        const tree = select({ disabled: true });
        expect(dropdownIcons(tree)).toHaveLength(0);
        expect(buttons(tree)[0].props.accessibilityState).toMatchObject({ disabled: true });
        expect(drawnInput(tree, 'Silver').textColor).toBe(colors.onSurfaceDisabled);
        openSearch(tree);
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
    });

    it('under readOnly: the label in a read-only field, nothing to open, no dropdown, no button, enabled colours', () => {
        const tree = select({ readOnly: true, highlighted: true });
        expect(dropdownIcons(tree)).toHaveLength(0);
        expect(buttons(tree)).toHaveLength(0);
        const drawn = drawnInput(tree, 'Silver');
        expect(drawn).toMatchObject({ editable: false, textColor: colors.onSurface, outlineColor: colors.primary });
        expect(JSON.stringify(tree.toJSON())).toContain('"Changed"');
        // The testID names the field the reader meets: the input itself.
        const input = tree.root.find((node) => node.type === 'TextInput' && node.props.value === 'Silver');
        expect(input.props.testID).toBe('color');
    });

    it('under readOnly shows a stored value the options no longer list by its name', () => {
        const tree = select({ readOnly: true, value: 'dx:retired', displayValue: 'Champagne' });
        expect(drawnInput(tree, 'Champagne').editable).toBe(false);
    });

    // daxir-qa #419: WHATWG HTML, the `button` element's content model: «there must be no interactive content
    // descendant». On the web every host with the button role is a control; none may hold another.
    it('#419: no control with the button role sits inside another', () => {
        const tree = select();
        const nested = buttons(tree).filter(
            (outer) =>
                outer.findAll(
                    (node) =>
                        node !== outer && typeof node.type === 'string' && node.props.accessibilityRole === 'button'
                ).length > 0
        );
        expect(nested.map((node) => node.props.testID)).toEqual([]);
    });
});
