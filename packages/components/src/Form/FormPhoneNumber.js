import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Button, HelperText } from 'react-native-paper';

import { PhoneInput } from '@jmstechnologiesinc/react-native-phone-input';

import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';
import FormVerificationCode from './FormVerificationCode';
import ScreenWrapper from '../ScreenWrapper';
import CountryPicker from './CountryPicker';

const FormPhoneNumber = ({
    mode,
    title,
    value,
    isVerificationCodeVisible,
    isVereficationCodeLoading,
    // A new code's send, from the code's dialog: its wait is the dialog's resend button (FormVerificationCode).
    isResendingCode,
    showSubmitButton = true,
    showPhoneNumberValidationError = true,
    showPhoneVerificationCodeAgreement = true,
    // The number is shown, not asked: a code sent to the number the account already has (the app's step-up). The
    // field takes no typing and its flag opens no country list.
    readOnly = false,
    isLoading,
    vereficationCodeError,
    onPhoneNumberLoginPress,
    onDismiss,
    onChangeText,
    onResendCodePress,
    onConfirmCodePress,
    onFailure,
}) => {
    const phoneRef = useRef();
    const actionSheetRef = useRef();

    const [countriesPickerData, setCountriesPickerData] = useState(null);
    // The button's wait is drawn only past MD3's instant wait (m3.material.io, Loading indicator › Usage: «Instant
    // (under 200ms) No indicator»); the button is disabled from its first frame.
    const isPastInstant = useInstantWait(isLoading);

    useEffect(() => {
        if (phoneRef?.current) {
            setCountriesPickerData(phoneRef.current.getPickerData());
        }
    }, [phoneRef]);

    const onFlagPress = () => {
        actionSheetRef.current.show();
    };

    const selectCountry = (country) => {
        phoneRef.current.selectCountry(country.iso2);
        actionSheetRef.current.hide();
    };

    const onPress = () => {
        if (phoneRef.current.isValidNumber()) {
            onPhoneNumberLoginPress(phoneRef.current.getValue());
        } else {
            onFailure({
                title: 'pleaseTryagain',
                description: 'pleaseValidPhoneNumber',
                buttonTitle: 'OK',
            });
        }
    };

    const resendVerificationCode = () => {
        onResendCodePress(phoneRef.current.getValue());
    };

    return (
        <>
            <ScreenWrapper.Section title={title}>
                {phoneRef ? (
                    <>
                        <PhoneInput
                            ref={phoneRef}
                            accessibilityLabel={localized('phoneNumber')}
                            mode={mode}
                            error={showPhoneNumberValidationError && !value}
                            initialCountry="us"
                            initialValue={value}
                            disabled={readOnly}
                            onChangePhoneNumber={onChangeText}
                            onPressFlag={readOnly ? undefined : onFlagPress}
                        />
                        {showPhoneNumberValidationError && !value ? (
                            <HelperText type="error" padding="none" visible={true}>
                                {localized('phoneNumberIsRequired')}
                            </HelperText>
                        ) : null}
                        {/* The input's own helper text (owner, 2026-11-29): what typing the number agrees to. */}
                        {showPhoneVerificationCodeAgreement ? (
                            <HelperText padding="none">{localized('phoneVerificationCodeAgreement')}</HelperText>
                        ) : null}
                        <View id="recaptcha" />
                    </>
                ) : null}
            </ScreenWrapper.Section>

            {showSubmitButton ? (
                <ScreenWrapper.Section>
                    <Button mode="contained" onPress={onPress} loading={isPastInstant} disabled={isLoading}>
                        {localized('logIn')}
                    </Button>
                </ScreenWrapper.Section>
            ) : null}

            <FormVerificationCode
                isVisible={isVerificationCodeVisible}
                isLoading={isVereficationCodeLoading}
                isResendingCode={isResendingCode}
                error={vereficationCodeError}
                onDismiss={onDismiss}
                onResendCodePress={resendVerificationCode}
                onConfirmCodePress={onConfirmCodePress}
            />

            <CountryPicker ref={actionSheetRef} data={countriesPickerData} onSelect={selectCountry} />
        </>
    );
};

export default FormPhoneNumber;
