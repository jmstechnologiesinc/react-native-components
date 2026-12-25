import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Button, HelperText } from 'react-native-paper';

import { PhoneInput, PhoneNumber } from '@jmstechnologiesinc/react-native-phone-input';

import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';
import ScreenWrapper from '../ScreenWrapper';
import CountryPicker from './CountryPicker';

// The input reports `dialCode + what was typed`, so a number typed or autofilled with its national prefix carries both
// ('+1' + '16175550101'). libphonenumber takes it for valid and the code reaches the phone, but Firebase Auth holds
// the E.164 number, and the server refuses the other spelling as a different one. A valid number is handed over in
// E.164, the prefix removed by the library (Italy's leading zero is part of the number); one still being typed, as it is.
const e164Of = (number, iso2) => {
    if (!PhoneNumber.isValidNumber(number, iso2)) return number;
    const international = PhoneNumber.internationalNumber(number);
    return international ? international.dialCode + international.nationalNumber : number;
};

// daxir-qa #426: the input reports `dialCode + number`, so an erased number arrives as its country's dial code alone
// ('+1'). A dial code alone is no number: the form is told the field is empty, and an erased field is not an edit.
const numberOf = (displayValue, iso2) =>
    displayValue === `+${PhoneNumber.getCountryDataByCode(iso2)?.dialCode}` ? '' : e164Of(displayValue, iso2);

const FormPhoneNumber = ({
    mode,
    title,
    value,
    showSubmitButton = true,
    showPhoneVerificationCodeAgreement = true,
    // The number is shown, not asked: a code sent to the number the account already has (the app's step-up). The
    // field takes no typing and its flag opens no country list.
    readOnly = false,
    isLoading,
    onPhoneNumberLoginPress,
    onChangeText,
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
            onPhoneNumberLoginPress(e164Of(phoneRef.current.getValue(), phoneRef.current.getISOCode()));
        } else {
            onFailure({
                title: 'pleaseTryagain',
                description: 'pleaseValidPhoneNumber',
                buttonTitle: 'OK',
            });
        }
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
                            initialCountry="us"
                            initialValue={value}
                            disabled={readOnly}
                            onChangePhoneNumber={(displayValue, iso2) => onChangeText?.(numberOf(displayValue, iso2))}
                            // daxir-qa #167: choosing a country empties the field the package shows, and it says so
                            // through `onSelectCountry` alone, not `onChangePhoneNumber`: the form is told the field
                            // is empty, or the code would go to the number no longer on screen.
                            onSelectCountry={() => onChangeText?.('')}
                            onPressFlag={readOnly ? undefined : onFlagPress}
                        />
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
                        {/* What pressing it does: the sign-in ends in the code's dialog (owner, 2026-12-22). */}
                        {localized('sendCode')}
                    </Button>
                </ScreenWrapper.Section>
            ) : null}

            <CountryPicker ref={actionSheetRef} data={countriesPickerData} onSelect={selectCountry} />
        </>
    );
};

export default FormPhoneNumber;
