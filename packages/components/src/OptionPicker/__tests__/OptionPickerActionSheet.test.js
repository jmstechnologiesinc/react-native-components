jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Checkbox, Provider } from 'react-native-paper';

import ButtonWrapper from '../../ButtonWrapper/ButtonWrapper';
import DecisionDialog from '../../DecisionDialog/DecisionDialog';
import ListItem from '../../List/ListItem';
import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import OptionPickerActionSheet from '../OptionPickerActionSheet';

// Paper animates on timers; fake ones, and unmounting after each test, keep
// those animations from firing after the environment is torn down.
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

const OPTIONS = [
    { id: 'restaurant', title: 'Restaurant', description: 'Prepared food' },
    { id: 'grocery', title: 'Grocery', description: 'Food and household goods' },
];

describe('OptionPickerActionSheet', () => {
    it('picks in the basic dialog: headed by the field, Cancel keeps the picked options, Pick keeps the checked ones', () => {
        const picks = [];
        const tree = render(
            <OptionPickerActionSheet
                chipListTitle="Business type"
                options={OPTIONS}
                preSelectedOptions={[OPTIONS[0]]}
                onPress={(selected) => picks.push(selected.map((option) => option.id))}
            />
        );
        const dialog = () => tree.root.findByType(DecisionDialog);
        expect(dialog().props).toMatchObject({ visible: false, title: 'Business type' });

        act(() => tree.root.findByType(ButtonWrapper).props.onPress());
        expect(dialog().props.visible).toBe(true);
        const boxes = () => tree.root.findAllByType(Checkbox.Android).map((box) => box.props.status);
        expect(boxes()).toEqual(['checked', 'unchecked']);
        // The row is the control (MD3 list selection): pressed and announced as a checkbox, the box only its state.
        const rows = () => tree.root.findAllByType(ListItem);
        expect(rows().map((row) => [row.props.accessibilityRole, row.props.accessibilityState.checked])).toEqual([
            ['checkbox', true],
            ['checkbox', false],
        ]);
        expect(tree.root.findAllByType(Checkbox.Android)[0].props.onPress).toBeUndefined();
        // The control leads each row, the rows drawn at the dialog's full width (its `list`).
        expect(rows()[0].props.left).toEqual(expect.any(Function));
        expect(rows()[0].props.right).toBeNull();
        expect(dialog().props.list.data).toHaveLength(2);
        expect(dialog().props.list.choiceMade).toBe(true);

        // Pick waits for a choice (MD3: «Disable confirming actions until a choice is made»).
        act(() => rows()[0].props.onPress());
        expect(dialog().props.list.choiceMade).toBe(false);
        act(() => rows()[0].props.onPress());

        act(() => rows()[1].props.onPress());
        act(() => dialog().props.onDismiss());
        expect(dialog().props.visible).toBe(false);
        expect(picks).toEqual([]);

        // Reopened, it shows the picked options again, not what was checked and cancelled.
        act(() => tree.root.findByType(ButtonWrapper).props.onPress());
        expect(boxes()).toEqual(['checked', 'unchecked']);
        act(() => rows()[1].props.onPress());
        act(() => dialog().props.onConfirm());
        expect(picks).toEqual([['restaurant', 'grocery']]);
        expect(dialog().props.visible).toBe(false);
    });
});
