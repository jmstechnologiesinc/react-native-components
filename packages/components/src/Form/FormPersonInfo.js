import React from 'react';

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
                    onChangeText={(text) => inputActionHandler('lastName', text)}
                />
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
