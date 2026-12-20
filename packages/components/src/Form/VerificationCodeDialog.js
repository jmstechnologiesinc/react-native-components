import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';

import { Button, Dialog, Portal, ProgressBar, Text } from 'react-native-paper';

import { MAX_DIALOG_WIDTH } from '../DecisionDialog/DecisionDialog';
import { PaneSurfaceProvider } from '../Layout/Pane';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { useInstantWait } from '../useInstantWait';
import FormField from './FormField';

const styles = StyleSheet.create({
    wideDialog: {
        alignSelf: 'center',
        width: MAX_DIALOG_WIDTH,
    },
    // The text button sits at the start edge; in a column it would stretch across the dialog.
    resend: {
        alignSelf: 'flex-start',
    },
});

export const PHONE_NUMBER_VERIFICATION_CODE_LENGTH = 6;
export function isValidPhoneNumberVerificationCode(code) {
    return code?.length === PHONE_NUMBER_VERIFICATION_CODE_LENGTH;
}

/** What the dialog waits for: nothing, the code it was given being checked, or a new code being sent. */
export const VERIFICATION_CODE_STATUS = Object.freeze({
    idle: 'idle',
    checking: 'checking',
    resending: 'resending',
});

/**
 * The code's field and what belongs to its wait. It lives inside the dialog, so the typed code leaves with the dialog
 * (Paper's Modal unmounts its content once hidden) and a dialog opened again starts empty.
 *
 * The sixth digit confirms by itself (one-time-code entry, as Firebase's own phone sign-in UI does), once per code:
 * the field is locked from the first frame of the check, and a ref guards the instant before React re-renders, so a
 * pasted code never goes out twice. A resent code, or the refusal of this one, empties the field: the digits no
 * longer stand for anything, and the next six go out as a new attempt.
 *
 * While the code is checked the field gives way to Paper's ProgressBar. Both wait MD3's instant wait (m3.material.io,
 * Loading indicator › Usage: «Instant (under 200ms) No indicator»): the field is never gone before the bar is drawn.
 */
const CodeField = ({ status, error, codeLength, codeLabel, onComplete, testID }) => {
    const [code, setCode] = useState('');
    const sent = useRef(false);
    const isIdle = status === VERIFICATION_CODE_STATUS.idle;
    const waiting = useInstantWait(status === VERIFICATION_CODE_STATUS.checking);

    useEffect(() => {
        if (isIdle) sent.current = false;
    }, [isIdle]);

    useEffect(() => {
        if (status === VERIFICATION_CODE_STATUS.resending || error) setCode('');
    }, [status, error]);

    const change = (text) => {
        const digits = text.replace(/\D/g, '').slice(0, codeLength);
        setCode(digits);
        if (digits.length === codeLength && isIdle && !sent.current) {
            sent.current = true;
            onComplete(digits);
        }
    };

    if (waiting) {
        return (
            <ProgressBar
                indeterminate
                accessibilityLabel={localized('verifyingCode')}
                testID={testID ? `${testID}-progress` : undefined}
            />
        );
    }

    return (
        <FormField
            mode="outlined"
            value={code}
            onChangeText={change}
            field="code"
            errors={error ? [{ field: 'code', message: error }] : []}
            disabled={!isIdle}
            keyboardType="numeric"
            inputMode="numeric"
            maxLength={codeLength}
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            // The dialog asks for this one thing: the focus goes into it as it opens (WAI-ARIA APG, Dialog (Modal):
            // «When a dialog opens, focus moves to an element inside the dialog»; WCAG 2.2 SC 2.4.3; daxir-qa #175).
            autoFocus
            accessibilityLabel={codeLabel ?? localized('enterTheVerificationCode')}
            testID={testID ? `${testID}-field` : undefined} />
    );
};

/**
 * The dialog that asks for the one-time code a phone was sent, the app's one for every flow (sign-in, sign-up, a
 * changed number, the step-up, the console's). It decides nothing (K-32): the host sends the code, checks it and says
 * what the dialog waits for (`status`) and what went wrong (`error`); the dialog tells it what the user did.
 *
 * It is Paper's own dialog, as its documentation composes it: `Portal` › `Dialog` › `Dialog.Title`,
 * `Dialog.Content` and `Dialog.Actions`, with no style of its own, so the spacing is Paper's. Its one action is
 * Cancel: the confirmation is the sixth digit. «Resend code» is a text button in the content, and while a new code is
 * sent the wait is in it, the control that started it (m3.material.io, Loading indicator › Placement), drawn past
 * MD3's instant wait.
 *
 * It keeps its last state while it animates out, so it never shows an idle face on its way off the screen.
 *
 * @param {object} props
 * @param {boolean} props.visible
 * @param {'idle'|'checking'|'resending'} [props.status] what the dialog waits for (VERIFICATION_CODE_STATUS)
 * @param {?string} [props.error] why the code was refused, in the user's words
 * @param {number} [props.codeLength] digits of the code
 * @param {string} [props.title] the dialog's headline, when its flow has its own words (the console's)
 * @param {string} [props.description] the supporting text, e.g. naming the phone the code went to
 * @param {string} [props.codeLabel] the field's accessible name
 * @param {boolean} [props.dismissable] whether a tap on the scrim or Esc closes it while it waits for nothing (the
 *     Cancel button always does); off by default: a code asked for on a phone is not lost to a stray tap
 * @param {string} [props.resendLabel] the resend button's text, when it says more than «Resend code» (a countdown)
 * @param {boolean} [props.resendDisabled] the host's reason to hold the resend back
 * @param {(code: string) => void} props.onComplete the code, as soon as it has all its digits
 * @param {() => void} props.onResend
 * @param {() => void} props.onDismiss
 */
const VerificationCodeDialog = ({
    visible,
    status = VERIFICATION_CODE_STATUS.idle,
    error = null,
    codeLength = PHONE_NUMBER_VERIFICATION_CODE_LENGTH,
    title,
    description,
    codeLabel,
    dismissable = false,
    resendLabel,
    resendDisabled = false,
    onComplete,
    onResend,
    onDismiss,
    testID = 'verification-code',
}) => {
    const current = { status, error, resendLabel, resendDisabled };
    const last = useRef(current);
    if (visible) last.current = current;
    const shown = visible ? current : last.current;
    const isIdle = shown.status === VERIFICATION_CODE_STATUS.idle;
    const isPastInstant = useInstantWait(shown.status === VERIFICATION_CODE_STATUS.resending);

    // The dialog keeps the width it had in the app's basic dialog: at most MAX_DIALOG_WIDTH, centred, on a wide window.
    const theme = useAppTheme();
    const { width: windowWidth } = useWindowDimensions();
    const isWide = windowWidth > MAX_DIALOG_WIDTH + 2 * theme.spacing.x12;

    // Its field stands on the dialog, not on the screen that opened it: Paper's MD3 dialog container is level 3, and an
    // outlined field fills with the theme's `background` unless the surface says otherwise (DecisionDialog does the same).
    return (
        <Portal>
            <PaneSurfaceProvider color={theme.colors.elevation.level3}>
            <Dialog
                visible={visible}
                dismissable={isIdle && dismissable}
                onDismiss={onDismiss}
                style={isWide ? styles.wideDialog : undefined}
                testID={testID}
            >
                <Dialog.Title testID={`${testID}-title`}>
                    {title ?? localized('verificationCodeModalTitle')}
                </Dialog.Title>
                <Dialog.Content>
                    <Text variant="bodyMedium">{description ?? localized('enterTheVerificationCode')}</Text>
                </Dialog.Content>
                <Dialog.Content>
                    <CodeField
                        status={shown.status}
                        error={shown.error}
                        codeLength={codeLength}
                        isPastInstant={isPastInstant}
                        resentDisabled={shown.resendDisabled}
                        resendLabel={shown.resendLabel}
                        codeLabel={codeLabel}
                        onComplete={onComplete}
                        testID={testID} />
                </Dialog.Content>
                <Dialog.Actions>
                     <Button
                        mode="text"
                        loading={isPastInstant}
                        disabled={resendDisabled || !isIdle}
                        onPress={() => onResend()}
                        style={styles.resend}
                        testID={`${testID}-resend`}>
                        {shown.resendLabel ?? localized('resendCodeAction')}
                    </Button>
                    <Button disabled={!isIdle} onPress={onDismiss} testID={`${testID}-cancel`}>
                        {localized('global.cancel')}
                    </Button>
                </Dialog.Actions>
            </Dialog>
            </PaneSurfaceProvider>
        </Portal>
    );
};

export default VerificationCodeDialog;
