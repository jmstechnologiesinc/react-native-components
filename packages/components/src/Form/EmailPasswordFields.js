import React from 'react';
import { StyleSheet } from 'react-native';

import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';

import FormButton from './FormButton';
import FormField from './FormField';
import SecretInputText from './SecretInputText';

/** The button that asks for the password's reset. Its wait is drawn only past MD3's instant wait (m3.material.io,
 *  Loading indicator › Usage: «Instant (under 200ms) No indicator»); it is disabled from its first frame. */
export const PasswordResetButton = ({ isLoading = false, style, onPress }) => {
    const isPastInstant = useInstantWait(isLoading);
    return (
        <FormButton style={style} disabled={isLoading} loading={isPastInstant} onPress={onPress}>
            {localized('resetPassword')}
        </FormButton>
    );
};

/** The e-mail and its password as more fields of a form's section. It draws no section, as `PhoneNumberField`: the
 *  host places them in the group they belong to. `Form.EmailPassword` is these fields in a section of their own, with
 *  the button that signs in. */
const EmailPasswordFields = ({
    email,
    password,
    passwordConfirm,
    isEmailDisabled = false,
    // A line under the email, already localized: the host's reason for it (why it cannot be changed, say).
    emailHelperText,
    // The email's icon signifier (`FormField`'s `leadingIcon`), for a host that shows contact data (the app's profile).
    // None by default: MD3's own sign-in and sign-up forms draw none (owner, 2027-01-02).
    emailLeadingIcon,
    isPasswordDisabled = false,
    isPasswordButtonLoading = false,
    showConfirmPasswordInput = true,
    showPasswordInput = true,
    showResetPassword = false,
    mode,
    // C-25 as on the other forms: the server's field errors (`{field, code, message?}`), each under its input
    // (`email`, `password`, `passwordConfirm`); without them the inputs are drawn as before.
    errors,
    onPasswordReset,
    inputActionHandler,
}) => (
    <>
        <FormField
            field="email"
            errors={errors}
            mode={mode}
            label={localized('email')}
            value={email}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            // WCAG 2.2 SC 1.3.5 (Identify Input Purpose), through Paper's own `autoComplete` (owner 2026-12-15;
            // daxir-qa #112): the WHATWG autofill tokens `email`, `current-password`, `new-password`.
            autoComplete="email"
            leadingIcon={emailLeadingIcon}
            clearable
            onChangeText={(email) => inputActionHandler('email', email)}
            disabled={isEmailDisabled}
            helper={emailHelperText}
        />

        {showPasswordInput ? (
            <FormField
                input={SecretInputText}
                field="password"
                errors={errors}
                mode={mode}
                label={localized('password')}
                value={isPasswordDisabled ? '********' : password}
                // A password asked twice is a new one (sign-up, reset); asked once, the account's own.
                autoComplete={showConfirmPasswordInput ? 'new-password' : 'current-password'}
                onChangeText={(password) => inputActionHandler('password', password)}
                disabled={isPasswordDisabled}
            />
        ) : null}

        {showConfirmPasswordInput ? (
            <FormField
                input={SecretInputText}
                field="passwordConfirm"
                errors={errors}
                mode={mode}
                label={localized('confirmPassword')}
                value={passwordConfirm}
                autoComplete="new-password"
                onChangeText={(passwordConfirm) => inputActionHandler('passwordConfirm', passwordConfirm)}
                disabled={isPasswordDisabled}
            />
        ) : null}

        {/* The password's own action: in its section, at the start of the line and the field's own margin (owner,
            2026-12-31). */}
        {showResetPassword ? (
            <PasswordResetButton isLoading={isPasswordButtonLoading} style={styles.start} onPress={onPasswordReset} />
        ) : null}
    </>
);

const styles = StyleSheet.create({
    start: {
        alignSelf: 'flex-start',
    },
});

export default EmailPasswordFields;
