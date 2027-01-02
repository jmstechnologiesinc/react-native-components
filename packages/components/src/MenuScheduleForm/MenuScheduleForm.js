import React, { useState } from 'react';

import { Pressable, View } from 'react-native';

import { TextInput, IconButton, Button, Switch } from 'react-native-paper';
import { en, es, registerTranslation, TimePickerModal } from 'react-native-paper-dates';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import { DECORATIVE_ICON, FieldBlock, FieldSupportingText } from '../Form/FormField';
import ListItem from '../List/ListItem';
import ListSubheader from '../List/ListSubheader';
import { currentLocale, localized } from '../Localization/Localization';
import { appTheme } from '../Theme/appTheme';

import uses24HourClock from './uses24HourClock';
import {
    ALL_DAY_WEEK,
    clockOf,
    DAYS_OF_WEEK,
    isOpenAllDay,
    overlappingDays,
    RANGE_PROBLEM,
    rangeProblem,
    rangesOf,
    timeOf,
    withRangeAdded,
    withRangeRemoved,
    withRangeUpdated,
} from './utils';

// The time picker is react-native-paper-dates' TimePickerModal, the one Paper's documentation recommends (Paper has
// none): MD3's dial with its keyboard input a toggle away (m3.material.io › Time pickers). It reads its few words from
// translations registered by language; the words a reader meets in it — hour, minute — are this catalogue's, so the
// text audit keeps one source for them. A recorded deviation (owner, 2026-12-14): its 12-hour switch reads «AM/PM»
// and its dial/keyboard toggle is announced «toggle keyboard» in every language, both fixed in the package (0.24.2,
// AmPmSwitcher.tsx and TimePickerModal.tsx), which is not patched here: untranslatable until the package reads them
// from its translations.
const withCatalogClockWords = (translations) => () => ({
    ...translations,
    hour: localized('timeHour'),
    minute: localized('timeMinute'),
});
registerTranslation('en', withCatalogClockWords(en));
registerTranslation('es', withCatalogClockWords(es));

// Why the server would refuse a range, as its hours say it.
const RANGE_PROBLEM_TEXT = {
    [RANGE_PROBLEM.format]: 'menuHoursInvalid',
    [RANGE_PROBLEM.sameTime]: 'menuHoursSameTime',
};

// A time as its reader's clock shows it: «9:00 AM», or «09:00» where the device's clock is of 24 hours.
const formattedTime = (value, is24Hour) => {
    const { hour, minute, period } = clockOf(value, is24Hour);
    const time = `${hour}:${minute}`;
    return period ? `${time} ${localized(`timePeriod.${period}`)}` : time;
};

// The picker starts from the time the field holds, in its own 24-hour parts; a time that is none (an invalid stored
// one) leaves it on the picker's own default, the current time.
const pickerTimeOf = (value) => {
    const { hour, minute } = clockOf(value, true);
    const hours = Number(hour);
    const minutes = Number(minute);

    return Number.isFinite(hours) && Number.isFinite(minutes) ? { hours, minutes } : {};
};

const TimeField = ({ label, value, error, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const is24Hour = uses24HourClock();
    const time = formattedTime(value, is24Hour);
    const accessibilityLabel = `${label}, ${time}`;
    const open = () => setIsOpen(true);

    return (
        <View style={{ flex: 1 }}>
            {/* The TextInput is not editable, it only shows the value: the touch is taken by the Pressable. */}
            <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
                <View pointerEvents="none">
                    <TextInput
                        mode="outlined"
                        dense
                        error={error}
                        label={label}
                        value={time}
                        editable={false}
                        // Paper draws the icon as an IconButton, and on the web a click on it stopped there and
                        // opened nothing (daxir-qa #368): it opens what the field opens. It is the field's own
                        // button that keyboards and assistive technology reach, not a second control inside it
                        // (WAI-ARIA 1.2: a button's children are presentational), so the icon is no tab stop and
                        // is hidden from them.
                        right={<TextInput.Icon icon="clock-outline" onPress={open} {...DECORATIVE_ICON} />}
                    />
                </View>
            </Pressable>

            {/* Mounted while it is open, so it starts each time from the time it is given. */}
            {isOpen ? (
                <TimePickerModal
                    visible
                    label={label}
                    {...pickerTimeOf(value)}
                    use24HourClock={is24Hour}
                    locale={currentLocale()}
                    cancelLabel={localized('cancel')}
                    confirmLabel={localized('ok')}
                    onDismiss={() => setIsOpen(false)}
                    onConfirm={({ hours, minutes }) => {
                        onChange(timeOf({ hour: String(hours), minute: String(minutes) }, true));
                        setIsOpen(false);
                    }}
                />
            ) : null}
        </View>
    );
};

// Editor of a menu's weekly schedule. The state lives above (the consuming screen); here we only
// paint and report changes with the whole updated map.
const MenuScheduleForm = ({ schedule, onChange }) => {
    // The hours the menu had before its switch opened it all day, to have them back when it is turned off again: none
    // for a menu that always was, which its store then sets.
    const [earlierHours, setEarlierHours] = useState({});
    const openAllDay = isOpenAllDay(schedule);
    const overlapping = overlappingDays(schedule);

    const onOpenAllDayChange = (next) => {
        if (next) setEarlierHours(schedule);
        onChange(next ? ALL_DAY_WEEK : earlierHours);
    };

    const renderRange = (day) => (range, index) => {
        const problem = rangeProblem(schedule, day, index);

        return (
            // The range's two times are one field of the form, with one line under them: what is wrong is the range's.
            <FieldBlock key={`${day}-${index}`}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TimeField
                        label={localized('startTime')}
                        value={range.startTime}
                        error={Boolean(problem)}
                        onChange={(value) => onChange(withRangeUpdated(schedule, day, index, 'startTime', value))}
                    />

                    <View style={{ width: appTheme.spacing.x2 }} />

                    <TimeField
                        label={localized('endTime')}
                        value={range.endTime}
                        error={Boolean(problem)}
                        onChange={(value) => onChange(withRangeUpdated(schedule, day, index, 'endTime', value))}
                    />

                    <IconButton
                        icon={MATERIAL_ICONS.remove}
                        accessibilityLabel={localized('remove')}
                        onPress={() => onChange(withRangeRemoved(schedule, day, index))}
                    />
                </View>
                <FieldSupportingText error={problem ? localized(RANGE_PROBLEM_TEXT[problem]) : null} />
            </FieldBlock>
        );
    };

    const renderDay = (day) => {
        const ranges = rangesOf(schedule, day);

        return (
            <View key={day} style={{ marginBottom: appTheme.spacing.x2 }}>
                <ListSubheader>{localized(day)}</ListSubheader>

                {ranges.length === 0 ? (
                    <FieldSupportingText helper={localized('menuClosed')} />
                ) : (
                    ranges.map(renderRange(day))
                )}
                {overlapping.includes(day) ? <FieldSupportingText helper={localized('menuHoursOverlap')} /> : null}

                <Button
                    icon={MATERIAL_ICONS.add}
                    onPress={() => onChange(withRangeAdded(schedule, day))}
                    style={{ alignSelf: 'flex-start' }}
                >
                    {localized('menuAddHours')}
                </Button>
            </View>
        );
    };

    return (
        <View>
            <ListItem
                title={localized('menuOpenAllDay')}
                right={() => (
                    <Switch value={openAllDay} onValueChange={onOpenAllDayChange} testID="menu-open-all-day" />
                )}
            />
            {openAllDay ? null : (
                <>
                    {DAYS_OF_WEEK.map(renderDay)}
                    <FieldSupportingText helper={localized('menuHoursFormatHelp')} />
                </>
            )}
        </View>
    );
};

export default MenuScheduleForm;
