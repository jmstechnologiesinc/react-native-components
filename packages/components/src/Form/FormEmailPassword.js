import React, { useId, useState } from 'react';

import { Button, HelperText } from 'react-native-paper';
import { isWeb } from '../accessibility';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';

import FormField from './FormField';
import FormFields from './FormFields';
import PasswordField from './PasswordField';
import PasswordReset from './PasswordReset';

const FormEmailPassword = ({
    title,
    loginTitle,
    email,
    password,
    passwordConfirm,
    isLoading = false,
    isEmailDisabled = false,
    // A line under the email, already localized: the host's reason for it (why it cannot be changed, say).
    emailHelperText,
    isPasswordDisabled = false,
    isPasswordButtonLoading = false,
    showConfirmPasswordInput = true,
    showPasswordInput = true,
    showResetPassword = false,
    showLoginButton = false,
    mode,
    // C-25 as on the other forms: the server's field errors (`{field, code, message?}`), each under its input
    // (`email`, `password`, `passwordConfirm`); without them the inputs are drawn as before.
    errors,
    onLoginPress,
    onPasswordReset,
    inputActionHandler,
}) => {
    // The button's wait is drawn only past MD3's instant wait (m3.material.io, Loading indicator › Usage: «Instant
    // (under 200ms) No indicator»); the button is disabled from its first frame.
    const isLoginPastInstant = useInstantWait(isLoading);
    const emailHelperId = `email-helper-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
    return (
        <>
            <FormFields title={title}>
                <>
                    <FormField
                        field="email"
                        errors={errors}
                        mode={mode}
                        label={localized('email')}
                        value={email}
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                        textContentType="emailAddress"
                        // WCAG 2.2 SC 1.3.5 (Identify Input Purpose), through Paper's own `autoComplete` (owner 2026-12-15;
                        // daxir-qa #112): the WHATWG autofill tokens `email`, `current-password`, `new-password`.
                        autoComplete="email"
                        onChangeText={(email) => inputActionHandler('email', email)}
                        disabled={isEmailDisabled}
                        // Its line describes it on the web (WCAG 2.2 SC 1.3.1; FormField, NoteField).
                        {...(isWeb() && emailHelperText && { 'aria-describedby': emailHelperId })}
                    />
                    {emailHelperText ? (
                        <HelperText nativeID={isWeb() ? emailHelperId : undefined}>{emailHelperText}</HelperText>
                    ) : null}
                </>

                {showPasswordInput ? (
                    <PasswordField
                        field="password"
                        label={localized('password')}
                        // A password asked twice is a new one (sign-up, reset); asked once, the account's own.
                        isNew={showConfirmPasswordInput}
                        value={isPasswordDisabled ? '********' : password}
                        errors={errors}
                        mode={mode}
                        disabled={isPasswordDisabled}
                        onChangeText={(password) => inputActionHandler('password', password)}
                    />
                ) : null}

                {showConfirmPasswordInput && (
                    <PasswordField
                        field="passwordConfirm"
                        label={localized('confirmPassword')}
                        isNew
                        value={passwordConfirm}
                        errors={errors}
                        mode={mode}
                        disabled={isPasswordDisabled}
                        onChangeText={(passwordConfirm) => inputActionHandler('passwordConfirm', passwordConfirm)}
                    />
                )}
            </FormFields>

            {showLoginButton ? (
                <ScreenWrapper.Section>
                    <Button mode="contained" loading={isLoginPastInstant} disabled={isLoading} onPress={onLoginPress}>
                        {localized(loginTitle)}
                    </Button>
                </ScreenWrapper.Section>
            ) : null}

            {showResetPassword && (
                <PasswordReset
                    // Under the sign-in, as wide as it (owner, 2026-12-31).
                    expanded={showLoginButton}
                    isLoading={isPasswordButtonLoading}
                    onPress={onPasswordReset}
                />
            )}
        </>
    );
};

export default FormEmailPassword;
