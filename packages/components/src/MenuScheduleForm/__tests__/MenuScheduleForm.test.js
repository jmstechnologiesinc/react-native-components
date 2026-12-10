// A menu's weekly hours editor (owner 2026-12-10): 24 hours by a switch, MD3's time input in the reader's own clock, and
// a warning for hours that overlap, which does not block the save.
let mockUses24HourClock = false;
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: () => ({ languageTag: 'en', isRTL: false }),
    uses24HourClock: () => mockUses24HourClock,
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button, HelperText, Provider, Switch, TextInput, TouchableRipple } from 'react-native-paper';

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
    const type = (root, part, text) =>
        act(() =>
            root
                .findAllByType(TextInput)
                .find((node) => node.props.testID === `time-input-${part}`)
                .props.onChangeText(text)
        );
    const choose = (root, period) =>
        act(() =>
            root
                .findAllByType(TouchableRipple)
                .filter((node) => node.props.accessibilityRole === 'radio')
                [period === 'AM' ? 0 : 1].props.onPress()
        );
    const button = (root, label) => root.findAllByType(Button).find((node) => node.props.children === label);

    it.each([
        ['of 12 hours', false, ['9:00 AM', '5:30 PM']],
        ['of 24 hours', true, ['09:00', '17:30']],
    ])("is shown on the reader's clock, %s", (_, is24Hour, times) => {
        mockUses24HourClock = is24Hour;
        expect(shownTimes(render(MONDAY))).toEqual(times);
    });

    it('is written in the dialog, and kept once accepted', () => {
        const root = render(MONDAY);
        open(root, 'End, 5:30 PM');
        type(root, 'hour', '10');
        type(root, 'minute', '05');
        expect(schedule).toEqual(MONDAY);

        act(() => button(root, 'OK').props.onPress());

        expect(schedule.monday).toEqual([{ startTime: '09:00', endTime: '22:05' }]);
        expect(shownTimes(root)).toEqual(['9:00 AM', '10:05 PM']);
        expect(button(root, 'OK')).toBeUndefined();
    });

    it('changes between morning and afternoon', () => {
        const root = render(MONDAY);
        open(root, 'Start, 9:00 AM');
        choose(root, 'PM');
        act(() => button(root, 'OK').props.onPress());
        expect(schedule.monday[0].startTime).toBe('21:00');
    });

    it('is not accepted while it is no time, and cancelling keeps the one it had', () => {
        const root = render(MONDAY);
        open(root, 'End, 5:30 PM');
        type(root, 'hour', '13');
        expect(button(root, 'OK').props.disabled).toBe(true);

        act(() => button(root, 'Cancel').props.onPress());
        expect(schedule).toEqual(MONDAY);
    });

    it('has no morning or afternoon to choose on a clock of 24 hours', () => {
        mockUses24HourClock = true;
        const root = render(MONDAY);
        open(root, 'End, 17:30');
        expect(root.findAll((node) => node.props.accessibilityRole === 'radio')).toEqual([]);
        type(root, 'hour', '23');
        act(() => button(root, 'OK').props.onPress());
        expect(schedule.monday[0].endTime).toBe('23:30');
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
