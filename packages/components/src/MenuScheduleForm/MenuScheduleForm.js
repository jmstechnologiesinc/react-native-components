import React, { useState } from 'react';

import { Pressable, View } from 'react-native';

import { TextInput, IconButton, Button, Portal, HelperText, Switch } from 'react-native-paper';
import * as RNLocalize from 'react-native-localize';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import ListItem from '../List/ListItem';
import ListSubheader from '../List/ListSubheader';
import { localized } from '../Localization/Localization';
import { appTheme } from '../Theme/appTheme';

import TimeInputDialog from './TimeInputDialog';
import {
    ALL_DAY_WEEK,
    clockOf,
    DAYS_OF_WEEK,
    DEFAULT_WEEK,
    isOpenAllDay,
    isRangeInvalid,
    overlappingDays,
    rangesOf,
    withRangeAdded,
    withRangeRemoved,
    withRangeUpdated,
} from './utils';

// A time as its reader's clock shows it: «9:00 AM», or «09:00» where the device's clock is of 24 hours.
const formattedTime = (value, is24Hour) => {
    const { hour, minute, period } = clockOf(value, is24Hour);
    const time = `${hour}:${minute}`;
    return period ? `${time} ${localized(`timePeriod.${period}`)}` : time;
};

const TimeField = ({ label, value, error, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const is24Hour = RNLocalize.uses24HourClock();
    const time = formattedTime(value, is24Hour);

    return (
        <View style={{ flex: 1 }}>
            {/* The TextInput is not editable, it only shows the value: the touch is taken by the
                Pressable, which is the only thing that opens the dialog. */}
            <Pressable
                onPress={() => setIsOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={`${label}, ${time}`}
            >
                <View pointerEvents="none">
                    <TextInput
                        mode="outlined"
                        dense
                        error={error}
                        label={label}
                        value={time}
                        editable={false}
                        right={<TextInput.Icon icon="clock-outline" />}
                    />
                </View>
            </Pressable>

            {isOpen ? (
                <Portal>
                    <TimeInputDialog
                        title={label}
                        value={value}
                        is24Hour={is24Hour}
                        onDismiss={() => setIsOpen(false)}
                        onConfirm={(next) => {
                            onChange(next);
                            setIsOpen(false);
                        }}
                    />
                </Portal>
            ) : null}
        </View>
    );
};

// Editor of a menu's weekly schedule. The state lives above (the consuming screen); here we only
// paint and report changes with the whole updated map.
const MenuScheduleForm = ({ schedule, onChange }) => {
    // The hours the menu had before its switch opened it all day, to have them back when it is turned off again.
    const [earlierHours, setEarlierHours] = useState(DEFAULT_WEEK);
    const openAllDay = isOpenAllDay(schedule);
    const overlapping = overlappingDays(schedule);

    const onOpenAllDayChange = (next) => {
        if (next) setEarlierHours(schedule);
        onChange(next ? ALL_DAY_WEEK : earlierHours);
    };

    const renderRange = (day) => (range, index) => {
        const hasError = isRangeInvalid(schedule, day, index);

        return (
            <View key={`${day}-${index}`}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TimeField
                        label={localized('startTime')}
                        value={range.startTime}
                        error={hasError}
                        onChange={(value) => onChange(withRangeUpdated(schedule, day, index, 'startTime', value))}
                    />

                    <View style={{ width: appTheme.spacing.x2 }} />

                    <TimeField
                        label={localized('endTime')}
                        value={range.endTime}
                        error={hasError}
                        onChange={(value) => onChange(withRangeUpdated(schedule, day, index, 'endTime', value))}
                    />

                    <IconButton
                        icon={MATERIAL_ICONS.remove}
                        accessibilityLabel={localized('remove')}
                        onPress={() => onChange(withRangeRemoved(schedule, day, index))}
                    />
                </View>
                {hasError ? <HelperText type="error">{localized('menuHoursInvalid')}</HelperText> : null}
            </View>
        );
    };

    const renderDay = (day) => {
        const ranges = rangesOf(schedule, day);

        return (
            <View key={day} style={{ marginBottom: appTheme.spacing.x2 }}>
                <ListSubheader>{localized(day)}</ListSubheader>

                {ranges.length === 0 ? (
                    <HelperText style={{ marginTop: -appTheme.spacing.x2 }}>{localized('menuClosed')}</HelperText>
                ) : (
                    ranges.map(renderRange(day))
                )}
                {overlapping.includes(day) ? <HelperText>{localized('menuHoursOverlap')}</HelperText> : null}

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
                    <HelperText>{localized('menuHoursFormatHelp')}</HelperText>
                </>
            )}
        </View>
    );
};

export default MenuScheduleForm;
