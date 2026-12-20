jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Text } from 'react-native';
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

    // daxir-qa #227: WCAG 2.2 SC 4.1.2 (Name, Role, Value) and owner decision 2026-12-19 (the card counts as an
    // error): the checkbox a screen reader reaches (the sign-up's «accept these terms») is named by its item's title.
    // daxir-qa #238 (its ficha: «the whole row is the radio, the radio inside hidden», Paper's Checkbox.Item and
    // RadioButton.Item, NestedOptionPicker): the checkbox a screen reader reaches is the row, so the row carries the
    // role, the name and the state, and the drawn control is hidden from assistive technology.
    it('#227: the checkbox carries its title as its accessible name', () => {
        const tree = render(<CheckRadio title="I accept these terms" variant="checkbox" onPress={() => {}} />);
        const item = tree.root.findByType(List.Item);
        expect(item.props.accessibilityRole).toBe('checkbox');
        expect(nameOf(rowOf(tree, 'checkbox'))).toBe('I accept these terms');
        expect(item.props.accessibilityState).toEqual({ checked: false, disabled: false });
        const rendered = item.props.left({ color: '#000', style: {} });
        expect(rendered.props['aria-hidden']).toBe(true);
        expect(rendered.props.pointerEvents).toBe('none');
        expect(render(<>{rendered}</>).root.findByType(Checkbox.Android).props.onPress).toBeUndefined();
    });

    // daxir-qa #238: a radio row is announced as a radio, named by its title and description, with its state.
    it('#238: a radio row is the radio: role, name and checked state on the row', () => {
        const tree = render(<CheckRadio title="Massachusetts" description="US" isChecked onPress={() => {}} />);
        const item = tree.root.findByType(List.Item);
        expect(item.props.accessibilityRole).toBe('radio');
        expect(nameOf(rowOf(tree, 'radio'))).toBe('Massachusetts US');
        expect(item.props.accessibilityState).toEqual({ checked: true, disabled: false });
    });

    // Review C2 of wave 3 (WCAG 2.2 SC 2.5.3 Label in Name, SC 4.1.2): the row is named by everything it shows —
    // the fee a fulfilment method carries in its meta (FulfillmentMethodsView, DynamicFormSwitch), lines of
    // description and chips — so no label of its own replaces its content.
    it('names the row by all it shows: meta, lines of description and chips', () => {
        const tree = render(
            <CheckRadio
                title="Marketplace couriers"
                description={['Daxir delivers', 'Up to 5 km']}
                metaTitle="15%"
                chips={[<Text key="chip">Recommended</Text>]}
                variant="checkbox"
                controlPosition="trailing"
                onPress={() => {}}
            />
        );
        const row = rowOf(tree, 'checkbox');
        expect(row.props.accessibilityLabel ?? row.props['aria-label']).toBeUndefined();
        const name = nameOf(row);
        ['Marketplace couriers', 'Daxir delivers', 'Up to 5 km', '15%', 'Recommended'].forEach((text) =>
            expect(name).toContain(text)
        );
    });

    // Review C1 of wave 3: Paper's radio gives its ripple a press of its own, a tab stop on the web
    // (react-native-web 0.21 Pressable); the hidden control is kept out of the tab order, the row the one control.
    it('keeps the hidden radio and checkbox out of the tab order', () => {
        ['radio', 'checkbox'].forEach((variant) => {
            const tree = render(<CheckRadio title="Daily" variant={variant} onPress={() => {}} />);
            const inner = tree.root.findAll(
                (node) =>
                    typeof node.type === 'string' &&
                    node.props.accessibilityRole === variant &&
                    node !== rowOf(tree, variant)
            );
            expect(inner).toHaveLength(1);
            // react-native-web 0.21 Pressable: a given `tabIndex`, else -1 only when disabled.
            expect({
                variant,
                tabIndex: inner[0].props.tabIndex,
                disabled: inner[0].props.accessibilityState?.disabled,
            }).toEqual(
                variant === 'radio'
                    ? { variant, tabIndex: -1, disabled: false }
                    : { variant, tabIndex: undefined, disabled: true }
            );
        });
    });
});

// The row a screen reader reaches: the drawn host with the role, outside the hidden control.
const isHidden = (node) =>
    node.props['aria-hidden'] === true ||
    node.props.accessibilityElementsHidden === true ||
    node.props.importantForAccessibility === 'no-hide-descendants';
const rowOf = (tree, role) =>
    tree.root.find(
        (node) =>
            typeof node.type === 'string' &&
            node.props.accessibilityRole === role &&
            node.findAll((inner) => inner !== node && isHidden(inner)).length > 0
    );
// The name of a host: its own label, else the text it holds outside hidden parts (name from content).
const textOf = (node) => {
    if (typeof node === 'string') return [node];
    if (isHidden(node)) return [];
    return node.children.flatMap(textOf);
};
const nameOf = (host) =>
    host.props.accessibilityLabel ?? host.props['aria-label'] ?? textOf(host).join(' ').replace(/\s+/g, ' ').trim();
