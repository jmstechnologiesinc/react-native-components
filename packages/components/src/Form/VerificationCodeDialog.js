import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from 'react-native-paper';

import DecisionDialog from '../DecisionDialog/DecisionDialog';
import LinearProgress from '../LinearProgress/LinearProgress';
import { localized } from '../Localization/Localization';
import { appTheme } from '../Theme/appTheme';
import { useInstantWait } from '../useInstantWait';
import FormField from './FormField';

const styles = StyleSheet.create({
    // A text button under the field, at its start edge, not stretched across the dialog. 16 dp from the field (or
    // from its error line): the 8 dp above and 8 dp below that ScreenWrapper.Section puts around each of two stacked
    // sections, the rhythm the dialog's field and button had before (the 4 dp grid).
    resend: {
        alignSelf: 'flex-start',
        marginTop: appTheme.spacing.x4,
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
 * pasted code never goes out twice. A resent code empties the field: the old one no longer applies.
 */
const CodeField = ({ status, error, codeLength, codeLabel, onComplete, testID }) => {
    const [code, setCode] = useState('');
    const sent = useRef(false);
    const isIdle = status === VERIFICATION_CODE_STATUS.idle;

    useEffect(() => {
        if (isIdle) sent.current = false;
    }, [isIdle]);

    // A new code, or the refusal of this one, empties the field: the digits no longer stand for anything, and the
    // next six go out as a new attempt.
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

    const checking = status === VERIFICATION_CODE_STATUS.checking;
    // The field gives way when the bar is drawn, not before: under MD3's instant wait there is no indicator, and a
    // field gone with nothing in its place would be a blank flash. Both timers start on the same render.
    const waiting = useInstantWait(checking);

    return (
        <View>
            {/* While the code is checked the field gives way to the wait. The typed digits stay in `code`, this
                component's state. The error is the form's own error line under the field (FormField ›
                FieldErrorText): it takes room only while there is one. */}
            {waiting ? null : (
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
                    accessibilityLabel={codeLabel ?? localized('enterTheVerificationCode')}
                    testID={testID ? `${testID}-field` : undefined}
                />
            )}
            {/* The wait (m3.material.io, Progress indicators › Placement: «in the middle of a container»): a linear
                indicator where the field was. It and the field's removal wait the same instant wait (LinearProgress;
                `waiting`), so the field is never gone before the bar is drawn. */}
            {checking ? (
                <LinearProgress
                    indeterminate
                    visible
                    accessibilityLabel={localized('verifyingCode')}
                    testID={testID ? `${testID}-progress` : undefined}
                />
            ) : null}
        </View>
    );
};

/**
 * «Resend code»: a text button under the field (Firebase's phone sign-in UI offers it there). It is no action of the
 * dialog: the dialog's one action is Cancel, and the confirmation is the sixth digit. While a new code is sent the
 * wait is in this button, the control that started it (m3.material.io, Loading indicator › Placement), drawn past
 * MD3's instant wait; while the code is checked it is locked.
 */
const ResendAction = ({ status, label, disabled, onPress, testID }) => {
    const resending = status === VERIFICATION_CODE_STATUS.resending;
    const isPastInstant = useInstantWait(resending);
    return (
        <Button
            mode="text"
            loading={isPastInstant}
            disabled={disabled || status !== VERIFICATION_CODE_STATUS.idle}
            onPress={() => onPress()}
            style={styles.resend}
            testID={testID ? `${testID}-resend` : undefined}
        >
            {label ?? localized('resendCodeAction')}
        </Button>
    );
};

/**
 * The dialog that asks for the one-time code a phone was sent, the app's one for every flow (sign-in, sign-up, a
 * changed number, the step-up, the console's). It decides nothing (K-32): the host sends the code, checks it and says
 * what the dialog waits for (`status`) and what went wrong (`error`); the dialog tells it what the user did.
 *
 * It is MD3's basic dialog (`DecisionDialog`) with one action, Cancel: the confirmation is the sixth digit, so the
 * dialog has no confirming action (a deviation from «two actions: one confirming, one dismissing», chosen by the
 * owner 2026-12-16). «Resend code» is a text button in its body (`ResendAction`).
 *
 * While the code is checked everything is locked and a linear indicator waits where the field was; while a new code
 * is sent the wait is in the resend button, the control that started it. The dialog keeps its last state while it
 * animates out, so it never shows an idle face on its way off the screen.
 *
 * @param {object} props
 * @param {boolean} props.visible
 * @param {'idle'|'checking'|'resending'} [props.status] what the dialog waits for (VERIFICATION_CODE_STATUS)
 * @param {?string} [props.error] why the code was refused, in the user's words
 * @param {number} [props.codeLength] digits of the code
 * @param {string} [props.title] the dialog's headline, when its flow has its own words (the console's)
 * @param {string} [props.description] the supporting text, e.g. naming the phone the code went to
 * @param {string} [props.codeLabel] the field's accessible name
 * @param {boolean} [props.dismissable] whether Esc closes it while it waits for nothing (the buttons always do);
 *     off by default: a code asked for on a phone is not lost to a stray tap on the scrim
 * @param {string} [props.resendLabel] the resend action's text, when it says more than «Resend code» (a countdown)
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

    return (
        <DecisionDialog
            visible={visible}
            title={title ?? localized('verificationCodeModalTitle')}
            description={description ?? localized('enterTheVerificationCode')}
            dismissLabel={localized('global.cancel')}
            busy={shown.status !== VERIFICATION_CODE_STATUS.idle}
            dismissable={dismissable}
            onDismiss={onDismiss}
            testID={testID}
        >
            <CodeField
                status={shown.status}
                error={shown.error}
                codeLength={codeLength}
                codeLabel={codeLabel}
                onComplete={onComplete}
                testID={testID}
            />
            <ResendAction
                status={shown.status}
                label={shown.resendLabel}
                disabled={shown.resendDisabled}
                onPress={onResend}
                testID={testID}
            />
        </DecisionDialog>
    );
};

export default VerificationCodeDialog;
