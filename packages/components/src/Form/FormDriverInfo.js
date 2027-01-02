import React, { useState } from 'react';

import { TextInput } from 'react-native-paper';

import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import { localized } from '../Localization/Localization';
import ScreenWrapper from '../ScreenWrapper';
import { calendarDateText } from './utils';
import SecretInputText, { maskedAutoComplete } from './SecretInputText';
import FormField, { isHighlighted } from './FormField';

// C-25 — `readOnly`, `highlightFields` and `errors` as on the other forms,
// keyed by the names this form reports to `inputActionHandler`:
// `licenseNumer`, `dateofBirth`, `ssn`. Without them it renders exactly as
// before (pinned by `__tests__/legacyRendering.test.js`).
//
// The background-check disclosure is not the form's: the sign-up screen shows it
// as a banner across the window (MD3 banners; owner, 2026-11-30), outside the
// form's column.
//
// `readOnly` shows every field read-only (`FormField`'s `readOnly`: not
// editable, not greyed out, the «changed» outline kept) and drops the date
// field's entry aids (placeholder, keypad, length), which describe typing. The secrets stay masked: a read-only
// input offers no «show» toggle. It also draws no heading: the reader's own card names the driver's data. `dateOfBirth`
// seeds the date field (it keeps its own state while typed into, as before).
//
// Additive, for a reader that must never see more than it is given (canon
// §9.14): `showSsn={false}` drops the SSN field altogether (the console never
// shows it, K-18), `showLicenseNumber={false}` the licence's (the sign-up does
// not ask it, daxir-qa #478; the console shows one only when there is one), and
// `secureLicenseNumber={false}` shows the licence value as
// it arrives — a server-masked `•••• 1234` whose last four a secure entry would
// hide again.
const FormDriverInfo = ({
    licenseNumer,
    ssn,
    dateOfBirth: initialDateOfBirth,
    inputActionHandler,
    readOnly = false,
    highlightFields,
    errors,
    showSsn = true,
    showLicenseNumber = true,
    secureLicenseNumber = true,
}) => {
    const [dateOfBirth, setDateOfBirth] = useState(initialDateOfBirth ?? '');
    const locked = readOnly ? { readOnly: true } : null;

    return (
        <ScreenWrapper.Section title={readOnly ? undefined : localized('driverInformation')}>
            {showLicenseNumber ? (
                <FormField
                    input={SecretInputText}
                    field="licenseNumer"
                    errors={errors}
                    highlighted={isHighlighted(highlightFields, 'licenseNumer')}
                    mode="outlined"
                    label={localized('driverLicenseNumber')}
                    // Masked but not a credential: a browser would fill a saved password in, under a label that never
                    // floats (Paper never sees an autofilled value).
                    autoComplete={maskedAutoComplete()}
                    value={licenseNumer}
                    onChangeText={(text) => inputActionHandler('licenseNumer', text)}
                    {...(secureLicenseNumber ? null : { secureTextEntry: false })}
                    {...locked}
                />
            ) : null}

            <FormField
                input={TextInput}
                field="dateofBirth"
                errors={errors}
                highlighted={isHighlighted(highlightFields, 'dateofBirth')}
                mode="outlined"
                // The format is the placeholder's alone, never repeated under the field (owner, 2027-01-01). The server
                // takes a four-digit year only (daxir-qa #366).
                label={localized('driverDateOfBirth')}
                {...(readOnly ? null : { placeholder: localized('driverDateFormat') })}
                value={readOnly && initialDateOfBirth !== undefined ? initialDateOfBirth : dateOfBirth}
                {...(readOnly ? null : { keyboardType: 'numeric', maxLength: 10 })}
                leadingIcon={MATERIAL_ICONS.calendar}
                clearable
                onChangeText={(text) => {
                    const date = calendarDateText(text);
                    setDateOfBirth(date);
                    inputActionHandler('dateofBirth', date);
                }}
                {...locked}
            />

            {showSsn ? (
                <FormField
                    input={SecretInputText}
                    field="ssn"
                    errors={errors}
                    highlighted={isHighlighted(highlightFields, 'ssn')}
                    mode="outlined"
                    label={localized('socialSecurityNumber')}
                    autoComplete={maskedAutoComplete()}
                    value={ssn}
                    onChangeText={(text) => inputActionHandler('ssn', text)}
                    {...locked}
                />
            ) : null}
        </ScreenWrapper.Section>
    );
};

export default FormDriverInfo;
