// A menu's weekly hours editor (owner 2026-12-10): 24 hours by a switch, MD3's time picker (react-native-paper-dates,
// owner 2026-12-14) in the reader's own clock, and a warning for hours that overlap, which does not block the save.
let mockUses24HourClock = false;
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: () => ({ languageTag: 'en', isRTL: false }),
    uses24HourClock: () => mockUses24HourClock,
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { HelperText, IconButton, Provider, Switch, TextInput } from 'react-native-paper';
import { TimePickerModal } from 'react-native-paper-dates';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import MenuScheduleForm from '../MenuScheduleForm';
import { ALL_DAY_WEEK, hasInvalidRanges } from '../utils';

jest.useFakeTimers();
setI18nConfig();

const mounted = [];
let schedule;

// The screen that holds the hours, as the app's menu form does.
const Screen = ({ initial }) => {
    const [value, setValue] = React.useState(initial);
    schedule = value;
    return <MenuScheduleForm schedule={value} onChange={setValue} />;
};

const render = (initial) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <Screen initial={initial} />
            </Provider>
        );
    });
    mounted.push(tree);
    return tree.root;
};

afterEach(() => {
    act(() => mounted.splice(0).forEach((tree) => tree.unmount()));
    mockUses24HourClock = false;
});

const helpTexts = (root) => root.findAllByType(HelperText).map((help) => help.props.children);
const shownTimes = (root) =>
    root
        .findAllByType(TextInput)
        .filter((field) => field.props.editable === false)
        .map((field) => field.props.value);
const OVERLAP = 'These hours overlap with others. The menu is open for all of them.';

const MONDAY = { monday: [{ startTime: '09:00', endTime: '17:30' }] };

describe('24 hours', () => {
    const toggle = (root, value) => act(() => root.findByType(Switch).props.onValueChange(value));

    it('is a switch: on, every day is whole and there are no days to edit', () => {
        const root = render(MONDAY);
        expect(root.findByType(Switch).props.value).toBe(false);

        toggle(root, true);

        expect(schedule).toEqual(ALL_DAY_WEEK);
        expect(hasInvalidRanges(schedule)).toBe(false);
        expect(root.findByType(Switch).props.value).toBe(true);
        expect(shownTimes(root)).toEqual([]);
    });

    it('turned off again, the hours it had come back', () => {
        const root = render(MONDAY);
        toggle(root, true);
        toggle(root, false);
        expect(schedule).toEqual(MONDAY);
    });

    it('a menu that was always open all day is left with no hours, for its store to set', () => {
        const root = render(ALL_DAY_WEEK);
        toggle(root, false);
        expect(schedule).toEqual({});
        expect(helpTexts(root).filter((text) => text === 'Closed')).toHaveLength(7);
    });
});

describe('hours the server would refuse', () => {
    it.each([
        ['the same time', '09:00', 'The start and end times can’t be the same.'],
        ['no time', '', 'One of these times isn’t valid. Choose it again.'],
    ])('say why: %s', (_, endTime, text) => {
        const root = render({ monday: [{ startTime: '09:00', endTime }] });
        expect(helpTexts(root)).toContain(text);
    });
});

describe('a time', () => {
    const open = (root, label) =>
        act(() =>
            root.findAll((node) => node.props.accessibilityLabel === label && node.props.onPress)[0].props.onPress()
        );
    // The package's TimePickerModal is a memo; the rendered node is its inner component.
    const picker = (root) => root.findAllByType(TimePickerModal.type)[0];
    // The icon of the field the button `label` names (the icon itself is hidden from assistive technology).
    const clockIcon = (root, label) =>
        root
            .findAll((node) => node.props.accessibilityLabel === label && node.props.accessibilityRole === 'button')[0]
            .findByType(TextInput.Icon);

    it.each([
        ['of 12 hours', false, ['9:00 AM', '5:30 PM']],
        ['of 24 hours', true, ['09:00', '17:30']],
    ])("is shown on the reader's clock, %s", (_, is24Hour, times) => {
        mockUses24HourClock = is24Hour;
        expect(shownTimes(render(MONDAY))).toEqual(times);
    });

    it("opens the picker from the field's clock icon too, which is no second control inside the field (daxir-qa #368)", () => {
        const root = render(MONDAY);
        expect(picker(root)).toBeUndefined();
        const icon = clockIcon(root, 'End, 5:30 PM');
        expect(icon.props).toMatchObject({
            focusable: false,
            tabIndex: -1,
            'aria-hidden': true,
            accessibilityRole: 'none',
        });

        act(() => icon.props.onPress());

        expect(picker(root).props).toMatchObject({
            visible: true,
            label: 'End',
            hours: 17,
            minutes: 30,
            use24HourClock: false,
            locale: 'en',
            cancelLabel: 'Cancel',
            confirmLabel: 'OK',
        });
    });

    it('shows the dial first, with the keyboard input a toggle away', () => {
        const root = render(MONDAY);
        open(root, 'End, 5:30 PM');
        // The package's TimePicker draws the dial or the typed fields by its `inputType`.
        const mode = () => root.findAll((node) => typeof node.props.inputType === 'string')[0].props.inputType;
        const toggle = () =>
            root.findAllByType(IconButton).find((node) => node.props.accessibilityLabel === 'toggle keyboard');

        expect(mode()).toBe('picker');
        act(() => toggle().props.onPress());
        expect(mode()).toBe('keyboard');
        act(() => toggle().props.onPress());
        expect(mode()).toBe('picker');
    });

    it('is kept once the picker confirms it, as the server writes times', () => {
        const root = render(MONDAY);
        open(root, 'End, 5:30 PM');
        expect(schedule).toEqual(MONDAY);

        act(() => picker(root).props.onConfirm({ hours: 22, minutes: 5 }));

        expect(schedule.monday).toEqual([{ startTime: '09:00', endTime: '22:05' }]);
        expect(shownTimes(root)).toEqual(['9:00 AM', '10:05 PM']);
        expect(picker(root)).toBeUndefined();
    });

    it('cancelling keeps the one it had', () => {
        const root = render(MONDAY);
        open(root, 'End, 5:30 PM');
        act(() => picker(root).props.onDismiss());
        expect(schedule).toEqual(MONDAY);
        expect(picker(root)).toBeUndefined();
    });

    it("is picked on a clock of 24 hours where the reader's is, and midnight as an end is the day's", () => {
        mockUses24HourClock = true;
        const root = render(MONDAY);
        open(root, 'End, 17:30');
        expect(picker(root).props.use24HourClock).toBe(true);

        act(() => picker(root).props.onConfirm({ hours: 0, minutes: 0 }));
        expect(schedule.monday[0].endTime).toBe('24:00');
    });

    it('starts from the current time when the stored one is no time', () => {
        const root = render({ monday: [{ startTime: '09:00', endTime: '' }] });
        act(() => root.findAllByType(TextInput.Icon)[1].props.onPress());
        expect(picker(root).props.hours).toBeUndefined();
    });
});

describe('hours that overlap', () => {
    it.each([
        [
            'on the same day',
            {
                monday: [
                    { startTime: '09:00', endTime: '13:00' },
                    { startTime: '12:00', endTime: '17:00' },
                ],
            },
            1,
        ],
        [
            'with the night before',
            { sunday: [{ startTime: '20:00', endTime: '03:00' }], monday: [{ startTime: '02:00', endTime: '09:00' }] },
            2,
        ],
        [
            'not when they only touch',
            {
                monday: [
                    { startTime: '09:00', endTime: '12:00' },
                    { startTime: '12:00', endTime: '17:00' },
                ],
            },
            0,
        ],
    ])('warn the store %s, without blocking the save', (_, hours, days) => {
        const root = render(hours);
        expect(helpTexts(root).filter((text) => text === OVERLAP)).toHaveLength(days);
        expect(hasInvalidRanges(hours)).toBe(false);
    });
});
