jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Checkbox, List, Provider, RadioButton } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import CheckRadio from '../CheckRadio';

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

// Paper's List.Item takes the leading element in `left` and the trailing one in `right`.
const slotOf = (tree, control) => {
    const item = tree.root.findByType(List.Item);
    const inSlot = (slot) => {
        const rendered = item.props[slot]?.({ color: '#000', style: {} });
        return rendered ? render(<>{rendered}</>).root.findAllByType(control).length : 0;
    };
    return { left: inSlot('left'), right: inSlot('right') };
};

describe('List.CheckRadio controlPosition', () => {
    it('puts the radio in the leading element by default', () => {
        const tree = render(<CheckRadio title="Daily" isChecked onPress={() => {}} />);
        expect(slotOf(tree, RadioButton.Android)).toEqual({ left: 1, right: 0 });
    });

    it('puts the radio in the trailing element with controlPosition="trailing"', () => {
        const tree = render(<CheckRadio title="Daily" isChecked controlPosition="trailing" onPress={() => {}} />);
        expect(slotOf(tree, RadioButton.Android)).toEqual({ left: 0, right: 1 });
    });

    it('does the same for the checkbox', () => {
        const leading = render(<CheckRadio title="A" variant="checkbox" isChecked onPress={() => {}} />);
        const trailing = render(
            <CheckRadio title="A" variant="checkbox" controlPosition="trailing" isChecked onPress={() => {}} />
        );
        expect(slotOf(leading, Checkbox.Android)).toEqual({ left: 1, right: 0 });
        expect(slotOf(trailing, Checkbox.Android)).toEqual({ left: 0, right: 1 });
    });
});
