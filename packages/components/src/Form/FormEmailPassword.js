import React, { useId, useState } from 'react';

import { Button, HelperText } from 'react-native-paper';
import { isWeb } from '../accessibility';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';

import FormField from './FormField';
import SecretInputText from './SecretInputText';

const FormEmailPassword = ({
    title,
    loginTitle,
    signUpTitle,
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
    showSignupButton = false,
    // The host's page is after sign-ups: its button takes MD3's highest emphasis (filled) and the sign-in's the next.
    isSignupEmphasized = false,
    mode,
    // C-25 as on the other forms: the server's field errors (`{field, code, message?}`), each under its input
    // (`email`, `password`, `passwordConfirm`); without them the inputs are drawn as before.
    errors,
    resetPasswordStyle,
    onLoginPress,
    onSignupPress,
    onPasswordReset,
    inputActionHandler,
}) => {
    // Each button's wait is drawn only past MD3's instant wait (m3.material.io, Loading indicator › Usage: «Instant
    // (under 200ms) No indicator»); the button is disabled from its first frame.
    const isLoginPastInstant = useInstantWait(isLoading);
    const isPasswordButtonPastInstant = useInstantWait(isPasswordButtonLoading);
    const emailHelperId = `email-helper-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
    return (
        <>
            <ScreenWrapper.Section title={title}>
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
            </ScreenWrapper.Section>

            {showPasswordInput ? (
                <ScreenWrapper.Section>
                    <FormField
                        input={SecretInputText}
                        field="password"
                        errors={errors}
                        mode={mode}
                        label={localized('password')}
                        value={isPasswordDisabled ? '********' : password}
                        // A password asked twice is a new one (sign-up, reset); asked once, the account's own.
                        autoComplete={showConfirmPasswordInput ? 'new-password' : 'current-password'}
                        onChangeText={(password) => inputActionHandler('password', password)}
                        disabled={isPasswordDisabled}
                    />
                </ScreenWrapper.Section>
            ) : null}

            {showConfirmPasswordInput && (
                <ScreenWrapper.Section>
                    <FormField
                        input={SecretInputText}
                        field="passwordConfirm"
                        errors={errors}
                        mode={mode}
                        label={localized('confirmPassword')}
                        value={passwordConfirm}
                        autoComplete="new-password"
                        onChangeText={(passwordConfirm) => inputActionHandler('passwordConfirm', passwordConfirm)}
                        disabled={isPasswordDisabled}
                    />
                </ScreenWrapper.Section>
            )}

            {showLoginButton ? (
                <ScreenWrapper.Section>
                    <Button
                        mode={isSignupEmphasized ? 'outlined' : 'contained'}
                        loading={isLoginPastInstant}
                        disabled={isLoading}
                        onPress={onLoginPress}
                    >
                        {localized(loginTitle)}
                    </Button>
                </ScreenWrapper.Section>
            ) : null}

            {showSignupButton ? (
                <ScreenWrapper.Section>
                    <Button mode={isSignupEmphasized ? 'contained' : 'outlined'} onPress={onSignupPress}>
                        {localized(signUpTitle)}
                    </Button>
                </ScreenWrapper.Section>
            ) : null}

            {showResetPassword && (
                <ScreenWrapper.Section>
                    <Button
                        mode="text"
                        disabled={isPasswordButtonLoading}
                        loading={isPasswordButtonPastInstant}
                        style={resetPasswordStyle}
                        onPress={onPasswordReset}
                    >
                        {localized('resetPassword')}
                    </Button>
                </ScreenWrapper.Section>
            )}
        </>
    );
};

export default FormEmailPassword;
