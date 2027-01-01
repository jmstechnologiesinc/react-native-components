import React from 'react';

import { Button } from 'react-native-paper';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';

import EmailPasswordFields, { PasswordResetButton } from './EmailPasswordFields';

/** The e-mail and its password (`EmailPasswordFields`, which takes `fieldProps`) in a section of their own, with the
 *  button that signs in. */
const FormEmailPassword = ({
    loginTitle,
    isLoading = false,
    isPasswordButtonLoading = false,
    showResetPassword = false,
    showLoginButton = false,
    onLoginPress,
    onPasswordReset,
    ...fieldProps
}) => {
    // The button's wait is drawn only past MD3's instant wait (m3.material.io, Loading indicator › Usage: «Instant
    // (under 200ms) No indicator»); the button is disabled from its first frame.
    const isLoginPastInstant = useInstantWait(isLoading);
    return (
        <>
            <ScreenWrapper.Section>
                <EmailPasswordFields
                    {...fieldProps}
                    isPasswordButtonLoading={isPasswordButtonLoading}
                    showResetPassword={showResetPassword && !showLoginButton}
                    onPasswordReset={onPasswordReset}
                />
            </ScreenWrapper.Section>

            {showLoginButton ? (
                <ScreenWrapper.Section>
                    <Button mode="contained" loading={isLoginPastInstant} disabled={isLoading} onPress={onLoginPress}>
                        {localized(loginTitle)}
                    </Button>
                </ScreenWrapper.Section>
            ) : null}

            {/* Under the sign-in, as wide as it (owner, 2026-12-31). */}
            {showLoginButton && showResetPassword ? (
                <ScreenWrapper.Section>
                    <PasswordResetButton isLoading={isPasswordButtonLoading} onPress={onPasswordReset} />
                </ScreenWrapper.Section>
            ) : null}
        </>
    );
};

export default FormEmailPassword;
