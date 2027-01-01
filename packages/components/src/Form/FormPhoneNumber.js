import React, { useRef } from 'react';

import { Button } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';
import ScreenWrapper from '../ScreenWrapper';
import PhoneNumberField, { e164Of } from './PhoneNumberField';

/** The phone number (`PhoneNumberField`, which takes `fieldProps`) in a section of its own, under its `title`, with the
 *  button that sends the code. */
const FormPhoneNumber = ({
    title,
    showSubmitButton = true,
    isLoading,
    onPhoneNumberLoginPress,
    onFailure,
    ...fieldProps
}) => {
    const phoneRef = useRef();
    // The button's wait is drawn only past MD3's instant wait (m3.material.io, Loading indicator › Usage: «Instant
    // (under 200ms) No indicator»); the button is disabled from its first frame.
    const isPastInstant = useInstantWait(isLoading);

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
                <PhoneNumberField ref={phoneRef} {...fieldProps} />
            </ScreenWrapper.Section>

            {showSubmitButton ? (
                <ScreenWrapper.Section>
                    <Button mode="contained" onPress={onPress} loading={isPastInstant} disabled={isLoading}>
                        {/* What pressing it does: the sign-in ends in the code's dialog (owner, 2026-12-22). */}
                        {localized('sendCode')}
                    </Button>
                </ScreenWrapper.Section>
            ) : null}
        </>
    );
};

export default FormPhoneNumber;
