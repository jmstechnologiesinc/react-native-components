import React, { useEffect, useState } from 'react';
import { Button } from 'react-native-paper';

import FormPhoneNumber from './FormPhoneNumber';
import EmailPassword from './FormEmailPassword';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';

export const LOGIN_OPTIONS = {
    PHONE: 'PHONE',
    EMAIL: 'EMAIL',
};

const EmailOrPhoneSwitcher = ({
    signUpTitle,
    email,
    password,
    vereficationCodeError,
    isVerificationCodeVisible,
    isVereficationCodeLoading,
    isResendingCode,
    isLoading,
    isSwitcherEnable = true,
    initialLoginOption = LOGIN_OPTIONS.PHONE,
    showResetPassword,
    showConfirmPasswordInput,
    isSignupEmphasized,
    onEmailPasswordLoginPress,
    onPhoneNumberLoginPress,
    onSignupPress,
    onForgotPasswordPress,
    onDismiss,
    onResendCodePress,
    onConfirmCodePress,
    inputActionHandler,
    onFailure,
}) => {
    const [selectedLogin, setSelectedLogin] = useState(initialLoginOption);

    useEffect(() => {
        setSelectedLogin(initialLoginOption);
    }, [initialLoginOption]);

    return (
        <>
            {selectedLogin === LOGIN_OPTIONS.PHONE ? (
                <FormPhoneNumber
                    isVerificationCodeVisible={isVerificationCodeVisible}
                    isVereficationCodeLoading={isVereficationCodeLoading}
                    isResendingCode={isResendingCode}
                    showPhoneNumberValidationError={false}
                    isLoading={isLoading}
                    vereficationCodeError={vereficationCodeError}
                    onPhoneNumberLoginPress={onPhoneNumberLoginPress}
                    onDismiss={onDismiss}
                    onResendCodePress={onResendCodePress}
                    onConfirmCodePress={onConfirmCodePress}
                    onFailure={onFailure}
                />
            ) : (
                <EmailPassword
                    loginTitle={localized('logIn')}
                    signUpTitle={signUpTitle}
                    isLoading={isLoading}
                    email={email}
                    password={password}
                    showLoginButton
                    showSignupButton
                    isSignupEmphasized={isSignupEmphasized}
                    showConfirmPasswordInput={showConfirmPasswordInput}
                    showResetPassword={showResetPassword}
                    onLoginPress={onEmailPasswordLoginPress}
                    onSignupPress={onSignupPress}
                    onPasswordReset={onForgotPasswordPress}
                    inputActionHandler={inputActionHandler}
                />
            )}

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
