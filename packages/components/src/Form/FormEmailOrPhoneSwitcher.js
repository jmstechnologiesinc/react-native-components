import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import AccountPrompt from './AccountPrompt';
import FormButton from './FormButton';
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
 *
 * Two groups, each a view of its own, so the host's gap falls between them and never inside one: what belongs together
 * is closer (m3.material.io, styles/spacing; owner, 2027-01-01). The first is this sign-in with the two ways out of it
 * for who cannot use it, the password's reset and the sign-up; the second, the other ways in.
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
            <View>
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
            </View>

            {children || isSwitcherEnable ? (
                <View>
                    <OrDivider />
                    {children}

                    {isSwitcherEnable ? (
                        <ScreenWrapper.Section>
                            <FormButton
                                mode="outlined"
                                icon={selectedLogin === LOGIN_OPTIONS.PHONE ? 'email-outline' : 'cellphone'}
                                onPress={() =>
                                    setSelectedLogin(
                                        selectedLogin === LOGIN_OPTIONS.PHONE
                                            ? LOGIN_OPTIONS.EMAIL
                                            : LOGIN_OPTIONS.PHONE
                                    )
                                }
                            >
                                {localized(
                                    selectedLogin === LOGIN_OPTIONS.PHONE ? 'continueEmail' : 'continuePhoneNumber'
                                )}
                            </FormButton>
                        </ScreenWrapper.Section>
                    ) : null}
                </View>
            ) : null}
        </>
    );
};

export default EmailOrPhoneSwitcher;
