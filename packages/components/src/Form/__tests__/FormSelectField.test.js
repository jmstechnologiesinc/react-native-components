jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider, RadioButton } from 'react-native-paper';

import ButtonWrapper from '../../ButtonWrapper/ButtonWrapper';
import ChipList from '../../ChipList/ChipList';
import DecisionDialog from '../../DecisionDialog/DecisionDialog';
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

const chipsOf = (tree) => tree.root.findByType(ChipList).props.options;
const dialogOf = (tree) => tree.root.findByType(DecisionDialog);
const open = (tree) => act(() => tree.root.findByType(ButtonWrapper).props.onPress());
const rowOf = (tree, value) => tree.root.find((node) => node.props.testID === `color.${value}` && node.props.onPress);

// Alta y consola plan 2.6: a read-only pick is shown as a read-only field — nothing to open, enabled colours.
describe('FormSelectField', () => {
    it('is the vendor sign-up’s picker set to one choice: the picked label as a chip under the field’s title', () => {
        const tree = select();
        expect(chipsOf(tree)).toEqual(['Silver']);
        expect(tree.root.findByType(ButtonWrapper).props.title).toBe('Pick');
        expect(dialogOf(tree).props).toMatchObject({ visible: false, title: 'Color' });
    });

    it('opens its dialog from the Pick button, lists the options as radio rows and reports the pick on Pick', () => {
        const onSelect = jest.fn();
        const tree = select({ onSelect });
        open(tree);
        expect(dialogOf(tree).props.visible).toBe(true);
        expect(tree.root.findAllByType(RadioButton.Android).map((radio) => radio.props.status)).toEqual([
            'checked',
            'unchecked',
        ]);

        act(() => rowOf(tree, 'BLK').props.onPress());
        expect(onSelect).not.toHaveBeenCalled();
        act(() => dialogOf(tree).props.onConfirm());

        expect(onSelect).toHaveBeenCalledWith(COLORS[1]);
        expect(dialogOf(tree).props.visible).toBe(false);
    });

    it('reports nothing when the dialog is dismissed', () => {
        const onSelect = jest.fn();
        const tree = select({ onSelect });
        open(tree);
        act(() => rowOf(tree, 'BLK').props.onPress());
        act(() => dialogOf(tree).props.onDismiss());
        expect(onSelect).not.toHaveBeenCalled();
    });

    it('has no remove on its chip: a form’s required value is replaced, not emptied', () => {
        const tree = select();
        expect(tree.root.findByType(ChipList).props.onClose).toBeNull();
    });

    it('shows a stored value the options no longer list by its name', () => {
        const tree = select({ value: 'dx:retired', displayValue: 'Champagne' });
        expect(chipsOf(tree)).toEqual(['Champagne']);
    });

    it('shows no chip while nothing is picked', () => {
        const tree = select({ value: undefined });
        expect(chipsOf(tree)).toEqual([]);
    });

    it('says «Changed» under a highlighted field', () => {
        const tree = select({ highlighted: true });
        expect(JSON.stringify(tree.toJSON())).toContain('"Changed"');
    });

    it('is disabled as a whole when disabled', () => {
        const tree = select({ disabled: true });
        expect(tree.root.findByType(ButtonWrapper).props.isDisabled).toBe(true);
        expect(tree.root.findByType(ChipList).props.isDisabled).toBe(true);
    });

    it('under readOnly: the label in a read-only field, nothing to open, enabled colours', () => {
        const tree = select({ readOnly: true, highlighted: true });
        expect(tree.root.findAllByType(ButtonWrapper)).toHaveLength(0);
        expect(tree.root.findAllByType(DecisionDialog)).toHaveLength(0);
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
});
