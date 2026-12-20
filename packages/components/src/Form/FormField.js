import React, { createContext, useCallback, useContext, useId } from 'react';
import { View } from 'react-native';

import { HelperText, TextInput } from 'react-native-paper';

import { isWeb } from '../accessibility';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';

// C-25 — how a form marks a field the server reports as changed
// (`highlightFields`) or wrong (`errors`). The names are the ones the form
// reports to `inputActionHandler`.

/** The inputs of a form by field (`{[field]: input}`, in the order they mounted, which is the form's from top to
 *  bottom), for its host to take the focus to the first field the server refused (MD3 Text fields › Error; messaging
 *  program C5, 2026-12-11). The host provides one object per form; every `FormField` under it registers itself. */
export const FormFieldRefsContext = createContext(null);

/** The ref that registers an input under its field while it is mounted, so the host can take the focus to it
 *  (FormFieldRefsContext); a ref the host gave the field still gets the input too. `FormField` uses it, and so does a
 *  form for an input that is not one (the store's address search). */
export const useFormFieldRef = (field, hostRef) => {
    const fieldRefs = useContext(FormFieldRefsContext);
    return useCallback(
        (node) => {
            if (fieldRefs && field) {
                if (node) fieldRefs[field] = node;
                else delete fieldRefs[field];
            }
            if (typeof hostRef === 'function') hostRef(node);
            else if (hostRef) hostRef.current = node;
        },
        [fieldRefs, field, hostRef]
    );
};

export const isHighlighted = (highlightFields, field) =>
    Array.isArray(highlightFields) && highlightFields.includes(field);

/** The server errors (`{ field, code, message? }`) that belong to one field. */
export const errorsOf = (errors, field) =>
    Array.isArray(errors) && field ? errors.filter((error) => error && error.field === field) : [];

/** «Changed», under a highlighted field. A read-only field is not disabled
 *  (`FormField`'s `readOnly`), so it keeps the `primary` outline; this line
 *  still goes with it because colour alone is not a marker (WCAG 1.4.1), and it
 *  is what remains on a disabled input, where Paper ignores a custom outline.
 *  It is never greyed out. */
export const ChangedHelperText = ({ visible }) => {
    const theme = useAppTheme();
    return visible ? (
        <HelperText type="info" padding="none" style={{ color: theme.colors.primary }}>
            {localized('global.changed')}
        </HelperText>
    ) : null;
};

/** The text of a field error for the user: the host's (`message`), else the catalogue's text for its code
 *  (`errors.reason.<code>`, the app's field codes), else the catalogue's general «isn't valid». Never the raw code
 *  (messaging program C6: a code means nothing to the user). */
export const fieldErrorTextOf = (error) => {
    if (error.message) return error.message;
    const key = error.code ? `errors.reason.${error.code}` : null;
    const text = key ? localized(key) : null;
    return text && text !== key ? text : localized('auth/invalid-argument');
};

/** The ids of a field's error lines on the web (`<nativeID>-<index>`), the ones its input is described by. */
const errorLineIdsOf = (nativeID, errors, field) =>
    nativeID ? errorsOf(errors, field).map((error, index) => `${nativeID}-${index}`) : [];

/** One error line per server error of `field`. The host resolves the text
 *  (`message`; `fieldErrorTextOf` otherwise). The form never validates anything by itself here (K-32).
 *
 *  A line is announced as it appears (`role="alert"`, WCAG 2.2 SC 4.1.3 Status Messages; the app's own error lines do
 *  the same: TNEmptyStateView, AutoCompleteInput). Given a `nativeID` (FormField's, on the web), each line gets
 *  `<nativeID>-<index>` for its input's `aria-describedby` (WCAG 2.2 SC 1.3.1 and 3.3.1; daxir-qa #161). */
export const FieldErrorText = ({ field, errors, nativeID }) => {
    const ids = errorLineIdsOf(nativeID, errors, field);
    return errorsOf(errors, field).map((error, index) => (
        <HelperText
            key={`${error.code}.${index}`}
            type="error"
            padding="none"
            visible={true}
            role="alert"
            nativeID={ids[index]}
            testID={`error.${field}`}
        >
            {fieldErrorTextOf(error)}
        </HelperText>
    ));
};

/** Every server error of a list, one error line each (`fieldErrorTextOf`): the errors a form does not render (a field it has no input for, a
 *  form-level code), or a whole list shown outside a form. `exclude` leaves out
 *  the fields whose errors already sit under their inputs; `fieldLabel(field)`
 *  prefixes a line with the field's name («Plate: mismatch»). Renders nothing
 *  when no error remains. testIDs: `<testID>`, `<testID>.<field>` (`form` for
 *  an error without a field); default `field-errors`. */
export const FieldErrorList = ({ errors, exclude, fieldLabel, testID = 'field-errors' }) => {
    const excluded = Array.isArray(exclude) ? exclude : [];
    const shown = Array.isArray(errors) ? errors.filter((error) => error && !excluded.includes(error.field)) : [];
    if (!shown.length) {
        return null;
    }
    return (
        <View testID={testID}>
            {shown.map((error, index) => {
                const text = fieldErrorTextOf(error);
                const label = error.field && fieldLabel ? fieldLabel(error.field) : null;
                return (
                    <HelperText
                        key={`${error.field}.${error.code}.${index}`}
                        type="error"
                        padding="none"
                        visible={true}
                        testID={`${testID}.${error.field || 'form'}`}
                    >
                        {label ? `${label}: ${text}` : text}
                    </HelperText>
                );
            })}
        </View>
    );
};

/** An input of a form that can be highlighted or carry server errors: the
 *  outline in `primary` and the «Changed» line under it; the input's `error`
 *  state and one error line per error of `field`. `input` is the component to
 *  render (a Paper `TextInput` unless told otherwise).
 *
 *  `readOnly` shows the value without letting it change: the input gets
 *  `editable={false}`, which Paper draws in its enabled colours, never focuses
 *  and outlines as asked, and `readOnly`, the platform's own prop, which Paper
 *  hands to the native input (React Native and react-native-web render a
 *  `readonly` input: focusable and selectable, announced as read-only) and a
 *  custom `input` such as `SecretInputText` reads. It is not `disabled`,
 *  which says the control is unavailable and greys it out; a field can be
 *  both, and then it is disabled.
 *
 *  In error it is MD3's text field in error (m3.material.io, Text fields ›
 *  Guidelines › Error): the error text replaces the supporting text (the
 *  «Changed» line), and a Paper input with no trailing icon of its own gets
 *  the error icon there («an error icon is strongly recommended»; colour alone
 *  is not a marker, WCAG 1.4.1).
 *
 *  For assistive technology (WCAG 2.2 SC 4.1.2 Name, Role, Value; daxir-qa #227, #112): Paper draws the label as text
 *  beside the input, not tied to it, so the input is named by its `label` unless the host names it otherwise
 *  (`accessibilityLabel`), as the phone field is (FormPhoneNumber). On the web its error lines describe it
 *  (`aria-describedby`, after any description of the host's own: a helper line it draws, NoteField). */
const FormField = ({
    highlighted = false,
    readOnly = false,
    field,
    errors,
    error,
    input: Input = TextInput,
    ref: hostRef,
    'aria-describedby': hostDescribedBy,
    ...props
}) => {
    const theme = useAppTheme();
    const inputRef = useFormFieldRef(field, hostRef);
    const hasServerError = errorsOf(errors, field).length > 0;
    const inError = Boolean(error) || hasServerError;
    const showsErrorIcon = inError && Input === TextInput && !props.right;
    // The ids only the web reads (DecisionDialog's precedent: native renders as before).
    const web = isWeb();
    const errorLinesId = `form-field-${useId().replace(/[^A-Za-z0-9_-]/g, '')}-error`;
    const describedBy = web
        ? [hostDescribedBy, ...errorLineIdsOf(errorLinesId, errors, field)].filter(Boolean).join(' ')
        : '';
    return (
        <>
            <Input
                accessibilityLabel={typeof props.label === 'string' ? props.label : undefined}
                {...props}
                {...(describedBy && { 'aria-describedby': describedBy })}
                ref={inputRef}
                {...(readOnly && { editable: false, readOnly: true })}
                {...(inError && { error: true })}
                {...(showsErrorIcon && {
                    right: <TextInput.Icon icon="alert-circle" color={theme.colors.error} />,
                })}
                {...(highlighted && {
                    outlineColor: theme.colors.primary,
                    activeOutlineColor: theme.colors.primary,
                })}
            />
            <ChangedHelperText visible={highlighted && !inError} />
            <FieldErrorText field={field} errors={errors} nativeID={web ? errorLinesId : undefined} />
        </>
    );
};

export default FormField;
