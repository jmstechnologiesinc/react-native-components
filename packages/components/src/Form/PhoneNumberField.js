import React, { useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';

import { PhoneInput, PhoneNumber } from '@jmstechnologiesinc/react-native-phone-input';

import { isWeb } from '../accessibility';
import { localized } from '../Localization/Localization';
import CountryPicker from './CountryPicker';
import { FieldBlock, FieldSupportingText, errorsOf, useFormFieldRef } from './FormField';

// The input reports `dialCode + what was typed`, so a number typed or autofilled with its national prefix carries both
// ('+1' + '16175550101'). libphonenumber takes it for valid and the code reaches the phone, but Firebase Auth holds
// the E.164 number, and the server refuses the other spelling as a different one. A valid number is handed over in
// E.164, the prefix removed by the library (Italy's leading zero is part of the number); one still being typed, as it is.
export const e164Of = (number, iso2) => {
    if (!PhoneNumber.isValidNumber(number, iso2)) return number;
    const international = PhoneNumber.internationalNumber(number);
    return international ? international.dialCode + international.nationalNumber : number;
};

// daxir-qa #426: the input reports `dialCode + number`, so an erased number arrives as its country's dial code alone
// ('+1'). A dial code alone is no number: the form is told the field is empty, and an erased field is not an edit.
const numberOf = (displayValue, iso2) =>
    displayValue === `+${PhoneNumber.getCountryDataByCode(iso2)?.dialCode}` ? '' : e164Of(displayValue, iso2);

/** The phone number as one more field of a form's section, with its country list. It draws no section, as `FormField`:
 *  the host places it in the group it belongs to, at the space of that group's other fields (MD3, Text fields ›
 *  Guidelines: «Spacing between standard text fields should be consistent and balanced»). `Form.PhoneNumber` is the
 *  field in a section of its own, with the button that sends the code. `ref` is the package's input. */
const PhoneNumberField = ({
    mode,
    value,
    showPhoneVerificationCodeAgreement = true,
    // The number is shown, not asked: a code sent to the number the account already has (the app's step-up). The
    // field takes no typing and its flag opens no country list.
    readOnly = false,
    // C-25 as on the other forms: the server's field errors, `phoneNumber`'s in place of the helper text.
    errors,
    onChangeText,
    ref: hostRef,
}) => {
    const phoneRef = useRef();
    const actionSheetRef = useRef();
    useImperativeHandle(hostRef, () => phoneRef.current, []);
    // Refused, the number takes the focus in its place among the form's fields, as `FormField` (FormFieldRefsContext).
    const inputRef = useFormFieldRef('phoneNumber', phoneRef);

    const [countriesPickerData, setCountriesPickerData] = useState(null);

    useEffect(() => {
        setCountriesPickerData(phoneRef.current?.getPickerData());
    }, []);

    const selectCountry = (country) => {
        phoneRef.current.selectCountry(country.iso2);
        actionSheetRef.current.hide();
    };

    const helper = showPhoneVerificationCodeAgreement ? localized('phoneVerificationCodeAgreement') : undefined;
    const inError = errorsOf(errors, 'phoneNumber').length > 0;
    // What only the web reads, as `FormField`: the line under the field describes it, and in error it is invalid.
    const web = isWeb();
    const lineId = `phone-number-field-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;

    return (
        <FieldBlock>
            {/* In error it is MD3's text field in error, as `FormField`; its trailing place is the flag's, which opens
                the country list, so the error icon does not take it (owner, 2026-12-31). */}
            <PhoneInput
                ref={inputRef}
                accessibilityLabel={localized('phoneNumber')}
                {...(inError && { error: true })}
                {...(web && inError && { 'aria-invalid': true })}
                {...(web && (inError || helper) && { 'aria-describedby': lineId })}
                mode={mode}
                initialCountry="us"
                initialValue={value}
                disabled={readOnly}
                onChangePhoneNumber={(displayValue, iso2) => onChangeText?.(numberOf(displayValue, iso2))}
                // daxir-qa #167: choosing a country empties the field the package shows, and it says so through
                // `onSelectCountry` alone, not `onChangePhoneNumber`: the form is told the field is empty, or the code
                // would go to the number no longer on screen.
                onSelectCountry={() => onChangeText?.('')}
                onPressFlag={readOnly ? undefined : () => actionSheetRef.current.show()}
                flagAccessibilityLabel={localized('changeCountry')}
            />
            {/* The input's own helper text (owner, 2026-11-29): what typing the number agrees to. */}
            <FieldSupportingText
                field="phoneNumber"
                errors={errors}
                helper={helper}
                nativeID={web ? lineId : undefined}
            />
            <View id="recaptcha" />
            <CountryPicker ref={actionSheetRef} data={countriesPickerData} onSelect={selectCountry} />
        </FieldBlock>
    );
};

export default PhoneNumberField;
