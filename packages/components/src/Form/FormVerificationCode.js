import React, { useState } from 'react';

import { Button, Portal, Dialog, HelperText, Text } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';
import { StyleSheet } from 'react-native';

import ScreenWrapper from '../ScreenWrapper';
import FormField from './FormField';

export const PHONE_NUMBER_VERIFICATION_CODE_LENGTH = 6;
export function isValidPhoneNumberVerificationCode(code) {
    return code?.length === PHONE_NUMBER_VERIFICATION_CODE_LENGTH;
}

/**
 * The dialog's body and actions. It lives inside the dialog, so the typed code leaves with the dialog (Paper's Modal
 * unmounts its content once hidden) and a dialog opened again starts empty.
 *
 * While the code is checked the dialog stays as it is, its field and its resend blocked, and the wait is the confirm
 * button's own (m3.material.io, Loading indicator › Placement: an action's wait is in the control that started it; one
 * indicator per wait), drawn only past MD3's instant wait (`useInstantWait`; Loading indicator › Usage: «Instant (under
 * 200ms) No indicator»). The sixth digit still confirms by itself, as before; the button confirms the same code.
 *
 * A resent code is its own wait (`isResendingCode`, owner 2026-12-07): it is drawn in the resend button, never in
 * Confirm, and while it lasts the field and both actions are blocked, as while the code is checked.
 */
const VerificationCodeBody = ({
    isLoading,
    isResendingCode,
    error,
    onResendCodePress,
    onDismiss,
    onConfirmCodePress,
}) => {
    const [code, setCode] = useState('');
    const isPastInstant = useInstantWait(isLoading);
    const isResendPastInstant = useInstantWait(isResendingCode);
    const isBusy = Boolean(isLoading || isResendingCode);
    const isComplete = isValidPhoneNumberVerificationCode(code);

    return (
        <>
            <Dialog.ScrollArea style={styles.container}>
                <Dialog.Content style={styles.content}>
                    <ScreenWrapper.Section>
                        <Text>{localized('enterTheVerificationCode')}</Text>
                    </ScreenWrapper.Section>
                    <ScreenWrapper.Section>
                        {/* The form's common field: a refused code puts it in MD3's error state, with its icon. */}
                        <FormField
                            error={Boolean(error)}
                            textContentType="oneTimeCode"
                            autocomplete="one-time-code"
                            keyboardType="numeric"
                            maxlength={PHONE_NUMBER_VERIFICATION_CODE_LENGTH}
                            disabled={isBusy}
                            onChangeText={(text) => {
                                setCode(text);
                                if (isValidPhoneNumberVerificationCode(text)) {
                                    onConfirmCodePress(text);
                                }
                            }}
                        />
                        {error ? (
                            <HelperText type="error" visible={true}>
                                {error}
                            </HelperText>
                        ) : null}
                    </ScreenWrapper.Section>

                    <Button
                        onPress={onResendCodePress}
                        loading={isResendPastInstant}
                        disabled={isBusy}
                        style={{ flexDirection: 'row' }}
                        testID="verification-code-resend"
                    >
                        {localized('resendCode')}
                    </Button>
                </Dialog.Content>
            </Dialog.ScrollArea>
            <Dialog.Actions>
                <Button onPress={onDismiss}>
                    {localized('cancel')}
                </Button>
                <Button
                    onPress={() => onConfirmCodePress(code)}
                    loading={isPastInstant}
                    disabled={isBusy || !isComplete}
                    testID="verification-code-confirm"
                >
                    {localized('confirmCode')}
                </Button>
            </Dialog.Actions>
        </>
    );
};

/**
 * @param {{isVisible: boolean, isLoading?: boolean, isResendingCode?: boolean, error?: string,
 *     onResendCodePress: () => void, onDismiss: () => void, onConfirmCodePress: (code: string) => void}} props
 *     `isLoading` is the code's check (Confirm's wait), `isResendingCode` a new code's send (the resend's wait)
 */
const FormVerificationCode = ({
    isVisible,
    isLoading,
    isResendingCode,
    error,
    onResendCodePress,
    onDismiss,
    onConfirmCodePress,
}) => {
    return (
        <Portal>
            <Dialog visible={isVisible} dismissable={false}>
                <Dialog.Title>{localized('verificationCodeModalTitle')}</Dialog.Title>
                <VerificationCodeBody
                    isLoading={isLoading}
                    isResendingCode={isResendingCode}
                    error={error}
                    onResendCodePress={onResendCodePress}
                    onDismiss={onDismiss}
                    onConfirmCodePress={onConfirmCodePress}
                />
            </Dialog>
        </Portal>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 0,
        // Nothing in it scrolls, so no divider (MD3 draws them only when content scrolls; Paper always does).
        borderTopWidth: 0,
        borderBottomWidth: 0,
    },
    // The scroll area already leaves 24 dp before the actions; the content's own 24 dp would make it 48 (MD3: 24).
    content: {
        paddingBottom: 0,
    },
});

export default FormVerificationCode;
