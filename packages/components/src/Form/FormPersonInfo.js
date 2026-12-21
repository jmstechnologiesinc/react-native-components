import React from 'react';
import { HelperText } from 'react-native-paper';

import { FIELD_MAX_LENGTH } from '@jmstechnologiesinc/commons';

import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';

import FormField, { isHighlighted } from './FormField';

const FormPersonInfo = ({
    firstName,
    lastName,
    phoneNumber,
    email,
    isDisabled,
    readOnly = false,
    highlightFields,
    // The server says what is missing (K-32; messaging program C5, 2026-12-11): the form no longer decides a name
    // is required by itself. Its errors come in `errors`, under their fields.
    errors,
    showPhoneInput = true,
    showEmailInput = true,
    // Supporting text under the last name (MD3 text field «supporting text»), e.g. why the names cannot change.
    lastNameHelperText,
    inputActionHandler,
}) => {
    // `readOnly` (the console) shows the values without letting them change; it is
    // not `isDisabled` (the app), which greys the fields out.
    const disabled = Boolean(isDisabled);

    return (
        <>
            <ScreenWrapper.Section title={localized('contactDetails')}>
                <FormField
                    mode="outlined"
                    field="firstName"
                    errors={errors}
                    highlighted={isHighlighted(highlightFields, 'firstName')}
                    disabled={disabled}
                    readOnly={readOnly}
                    label={localized('firstName')}
                    value={firstName}
                    autoCapitalize="words"
                    // A name stops at the length the server takes (commons FIELD_MAX_LENGTH, Stripe's documented
                    // maximum; daxir-qa #180) while it is typed; a stored one is shown whole, as FormDriverInfo's
                    // date of birth is.
                    {...(readOnly ? null : { maxLength: FIELD_MAX_LENGTH.FIRST_NAME })}
                    onChangeText={(text) => inputActionHandler('firstName', text)}
                />
            </ScreenWrapper.Section>
            <ScreenWrapper.Section>
                <FormField
                    mode="outlined"
                    field="lastName"
                    errors={errors}
                    highlighted={isHighlighted(highlightFields, 'lastName')}
                    disabled={disabled}
                    readOnly={readOnly}
                    label={localized('lastName')}
                    value={lastName}
                    autoCapitalize="words"
                    {...(readOnly ? null : { maxLength: FIELD_MAX_LENGTH.LAST_NAME })}
                    onChangeText={(text) => inputActionHandler('lastName', text)}
                />
                {lastNameHelperText ? (
                    <HelperText type="info" padding="none" testID="helper.lastName">
                        {lastNameHelperText}
                    </HelperText>
                ) : null}
            </ScreenWrapper.Section>

            {showEmailInput ? (
                <ScreenWrapper.Section>
                    <FormField
                        mode="outlined"
                        field="email"
                        errors={errors}
                        highlighted={isHighlighted(highlightFields, 'email')}
                        // The email has never followed `isDisabled`, and the app relies on
                        // that; only `readOnly` locks it.
                        readOnly={readOnly}
                        label={localized('email')}
                        value={email}
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                        textContentType="emailAddress"
                        onChangeText={(email) => inputActionHandler('email', email)}
                    />
                </ScreenWrapper.Section>
            ) : null}

            {showPhoneInput ? (
                <ScreenWrapper.Section>
                    <FormField
                        mode="outlined"
                        field="phoneNumber"
                        errors={errors}
                        highlighted={isHighlighted(highlightFields, 'phoneNumber')}
                        disabled={disabled}
                        readOnly={readOnly}
                        label={localized('phoneNumber')}
                        value={phoneNumber}
                        keyboardType="numeric"
                        onChangeText={(text) => inputActionHandler('phoneNumber', text)}
                    />
                </ScreenWrapper.Section>
            ) : null}
        </>
    );
};

export default FormPersonInfo;
