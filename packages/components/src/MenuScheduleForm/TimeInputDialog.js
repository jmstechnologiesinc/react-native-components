import React, { useRef, useState } from 'react';

import { StyleSheet, View } from 'react-native';

import { Button, Dialog, Text, TextInput, TouchableRipple } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';

import { clockOf, isClockHour, isClockMinute, PERIOD, timeOf } from './utils';

// MD3's time input picker (m3.material.io/components/time-pickers/specs › Time input; the values of Compose's
// TimeInputTokens): fields of 96 × 72, their digits in display medium, a separator of 24 between them, the period
// selector 52 × 72 and 12 after them. The dialog holds them between MD3's 24 at its sides.
const FIELD_WIDTH = 96;
const FIELD_HEIGHT = 72;
const SEPARATOR_WIDTH = 24;
const PERIOD_WIDTH = 52;

const ClockField = ({ label, value, error, onChangeText, ...rest }) => {
    const theme = useAppTheme();
    const [isFocused, setIsFocused] = useState(false);

    return (
        <View>
            <TextInput
                {...rest}
                mode="outlined"
                accessibilityLabel={label}
                value={value}
                error={error}
                onChangeText={(text) => onChangeText(text.replace(/\D/g, ''))}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                keyboardType="number-pad"
                maxLength={2}
                selectTextOnFocus
                outlineColor="transparent"
                textColor={isFocused ? theme.colors.onPrimaryContainer : theme.colors.onSurface}
                outlineStyle={{ borderRadius: theme.roundness * 2 }}
                style={[
                    styles.field,
                    {
                        backgroundColor: isFocused
                            ? theme.colors.primaryContainer
                            : theme.colors.surfaceContainerHighest,
                        fontSize: theme.fonts.displayMedium.fontSize,
                        lineHeight: theme.fonts.displayMedium.lineHeight,
                    },
                ]}
            />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: theme.spacing.x2 }}>
                {label}
            </Text>
        </View>
    );
};

const PeriodSelector = ({ value, onChange }) => {
    const theme = useAppTheme();
    const border = { borderColor: theme.colors.outline };

    return (
        <View
            accessibilityRole="radiogroup"
            style={[styles.period, border, { borderRadius: theme.roundness * 2, marginLeft: theme.spacing.x3 }]}
        >
            {[PERIOD.am, PERIOD.pm].map((period, index) => {
                const isSelected = period === value;

                return (
                    <TouchableRipple
                        key={period}
                        onPress={() => onChange(period)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: isSelected }}
                        style={[
                            styles.periodOption,
                            index > 0 && [styles.periodDivider, border],
                            isSelected && { backgroundColor: theme.colors.tertiaryContainer },
                        ]}
                    >
                        <Text
                            variant="titleMedium"
                            style={{
                                color: isSelected ? theme.colors.onTertiaryContainer : theme.colors.onSurfaceVariant,
                            }}
                        >
                            {localized(`timePeriod.${period}`)}
                        </Text>
                    </TouchableRipple>
                );
            })}
        </View>
    );
};

/**
 * MD3's time input picker, on Paper's dialog and fields (Paper has no time picker). Mounted while it is open: it
 * starts each time from the time it is given.
 *
 * @param {{title: string, value: string, is24Hour: boolean, onDismiss: () => void,
 *     onConfirm: (value: string) => void}} props `value` "HH:MM"
 */
const TimeInputDialog = ({ title, value, is24Hour, onDismiss, onConfirm }) => {
    const theme = useAppTheme();
    const minuteField = useRef(null);
    const [clock, setClock] = useState(() => clockOf(value, is24Hour));

    const change = (part) => (next) => setClock((current) => ({ ...current, [part]: next }));
    const time = timeOf(clock, is24Hour);

    return (
        <Dialog
            visible
            onDismiss={onDismiss}
            style={[styles.dialog, { marginHorizontal: theme.spacing.x4 }]}
            testID="time-input"
        >
            <Dialog.Title style={[theme.fonts.labelMedium, { color: theme.colors.onSurfaceVariant }]}>
                {title}
            </Dialog.Title>
            <Dialog.Content>
                <View style={styles.clock}>
                    <ClockField
                        label={localized('timeHour')}
                        value={clock.hour}
                        error={!isClockHour(clock.hour, is24Hour)}
                        onChangeText={(hour) => {
                            change('hour')(hour);
                            if (hour.length === 2) minuteField.current?.focus();
                        }}
                        autoFocus
                        testID="time-input-hour"
                    />
                    <Text variant="displayLarge" style={styles.separator}>
                        :
                    </Text>
                    <ClockField
                        ref={minuteField}
                        label={localized('timeMinute')}
                        value={clock.minute}
                        error={!isClockMinute(clock.minute)}
                        onChangeText={change('minute')}
                        testID="time-input-minute"
                    />
                    {is24Hour ? null : <PeriodSelector value={clock.period} onChange={change('period')} />}
                </View>
            </Dialog.Content>
            <Dialog.Actions>
                <Button onPress={onDismiss}>{localized('cancel')}</Button>
                <Button disabled={!time} onPress={() => onConfirm(time)}>
                    {localized('done')}
                </Button>
            </Dialog.Actions>
        </Dialog>
    );
};

const styles = StyleSheet.create({
    dialog: { alignSelf: 'center' },
    clock: { flexDirection: 'row', alignItems: 'flex-start' },
    field: { width: FIELD_WIDTH, height: FIELD_HEIGHT, textAlign: 'center' },
    separator: { width: SEPARATOR_WIDTH, textAlign: 'center' },
    period: { width: PERIOD_WIDTH, height: FIELD_HEIGHT, borderWidth: 1, overflow: 'hidden' },
    periodOption: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    periodDivider: { borderTopWidth: 1 },
});

export default TimeInputDialog;
