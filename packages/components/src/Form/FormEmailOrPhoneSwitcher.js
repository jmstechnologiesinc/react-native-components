import React, { useEffect, useState } from 'react';
import { Button } from 'react-native-paper';

import AccountPrompt from './AccountPrompt';
import FormPhoneNumber from './FormPhoneNumber';
import EmailPassword from './FormEmailPassword';
import OrDivider from './OrDivider';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';

export const LOGIN_OPTIONS = {
    PHONE: 'PHONE',
    EMAIL: 'EMAIL',
};

/**
 * A sign-in: the phone's form or the e-mail's, the way to the sign-up under it and, past «or», the other ways in: the
 * host's (`children`, the providers' buttons), then the other form. The order is FirebaseUI's, owner 2026-12-22; one
 * filled button, the form's own. Its fields are outlined, as the sign-up's (owner, 2026-12-31).
 */
const EmailOrPhoneSwitcher = ({
    signUpTitle,
    email,
    password,
    isLoading,
    isSwitcherEnable = true,
    initialLoginOption = LOGIN_OPTIONS.PHONE,
    showResetPassword,
    showConfirmPasswordInput,
    onEmailPasswordLoginPress,
    onPhoneNumberLoginPress,
    onSignupPress,
    onForgotPasswordPress,
    inputActionHandler,
    onFailure,
    children,
}) => {
    const [selectedLogin, setSelectedLogin] = useState(initialLoginOption);

    useEffect(() => {
        setSelectedLogin(initialLoginOption);
    }, [initialLoginOption]);

    return (
        <>
            {selectedLogin === LOGIN_OPTIONS.PHONE ? (
                <FormPhoneNumber
                    mode="outlined"
                    isLoading={isLoading}
                    onPhoneNumberLoginPress={onPhoneNumberLoginPress}
                    onFailure={onFailure}
                />
            ) : (
                <EmailPassword
                    mode="outlined"
                    loginTitle={localized('logIn')}
                    isLoading={isLoading}
                    email={email}
                    password={password}
                    showLoginButton
                    showConfirmPasswordInput={showConfirmPasswordInput}
                    showResetPassword={showResetPassword}
                    onLoginPress={onEmailPasswordLoginPress}
                    onPasswordReset={onForgotPasswordPress}
                    inputActionHandler={inputActionHandler}
                />
            )}

            <AccountPrompt
                question={localized('noAccountQuestion')}
                actionLabel={localized(signUpTitle)}
                onPress={onSignupPress}
            />

            {children || isSwitcherEnable ? <OrDivider /> : null}
            {children}

            {isSwitcherEnable ? (
                <ScreenWrapper.Section>
                    <Button
                        mode="outlined"
                        icon={selectedLogin === LOGIN_OPTIONS.PHONE ? 'email-outline' : 'cellphone'}
                        onPress={() =>
                            setSelectedLogin(
                                selectedLogin === LOGIN_OPTIONS.PHONE ? LOGIN_OPTIONS.EMAIL : LOGIN_OPTIONS.PHONE
                            )
                        }
                    >
                        {localized(selectedLogin === LOGIN_OPTIONS.PHONE ? 'continueEmail' : 'continuePhoneNumber')}
                    </Button>
                </ScreenWrapper.Section>
            ) : null}
        </>
    );
};

export default EmailOrPhoneSwitcher;
