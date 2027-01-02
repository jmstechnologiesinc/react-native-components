import React, { createContext, useCallback, useContext, useId, useLayoutEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { HelperText, TextInput } from 'react-native-paper';

import { isWeb } from '../accessibility';
import { localized } from '../Localization/Localization';
import { appTheme, useAppTheme } from '../Theme/appTheme';

// C-25 — how a form marks a field the server reports as changed
// (`highlightFields`) or wrong (`errors`). The names are the ones the form
// reports to `inputActionHandler`.

/** The inputs of a form by field (`{[field]: input}`, in the order they mounted, which is the form's from top to
 *  bottom), for its host to take the focus to the first field the server refused (MD3 Text fields › Error; messaging
 *  program C5, 2026-12-11). The host provides one object per form; every `FormField` under it registers itself. */
export const FormFieldRefsContext = createContext(null);

/** The ref that registers an input under its field while it is mounted, so the host can take the focus to it
 *  (FormFieldRefsContext); a ref the host gave the field still gets the input too. `FormField` uses it, and so does a
 *  form for an input that is not one (the store's address search).
 *
 *  A field leaves only as it unmounts, never when its ref lets go of the input: Paper's TextInput hands its ref a new
 *  handle on every render, and leaving there would send the field to the end, behind any input that does not. */
export const useFormFieldRef = (field, hostRef) => {
    const fieldRefs = useContext(FormFieldRefsContext);
    useLayoutEffect(() => {
        if (!fieldRefs || !field) return undefined;
        return () => {
            delete fieldRefs[field];
        };
    }, [fieldRefs, field]);
    return useCallback(
        (node) => {
            if (fieldRefs && field && node) fieldRefs[field] = node;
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

/** «Changed», as a line of its own, under what has no help (a row, a list, a photo only shown), at the group's edge.
 *  Where there is a help, «Changed» is said in that same line (`FieldSupportingText`), never in one more. */
export const ChangedHelperText = ({ visible }) => {
    const theme = useAppTheme();
    return visible ? (
        <HelperText variant="bodySmall" type="info" padding="none" style={{ color: theme.colors.primary }}>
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

/** One error line per server error of `field`, for what is not a text field (a group of options, a list), whose line is
 *  `FieldSupportingText`. The host resolves the text (`message`; `fieldErrorTextOf` otherwise). The form never
 *  validates anything by itself here (K-32).
 *
 *  A line is announced as it appears (`role="alert"`, WCAG 2.2 SC 4.1.3 Status Messages; the app's own error lines do
 *  the same: TNEmptyStateView). */
export const FieldErrorText = ({ field, errors }) =>
    errorsOf(errors, field).map((error, index) => (
        <HelperText
            key={`${error.code}.${index}`}
            variant="bodySmall"
            type="error"
            padding="none"
            visible={true}
            role="alert"
            testID={`error.${field}`}
        >
            {fieldErrorTextOf(error)}
        </HelperText>
    ));

/** The one error a text field shows: the server's first, else the host's own text (`error`). MD3, Text fields ›
 *  Guidelines › Error text: «If multiple errors are possible in the same field, error text should describe how to fix
 *  the most likely error». */
const shownErrorOf = ({ field, errors, error }) => {
    const [refused] = errorsOf(errors, field);
    if (refused) return fieldErrorTextOf(refused);
    return typeof error === 'string' && error ? error : null;
};

/** What the one line under a field says: its error alone, else «Changed» (`isChanged`), its helper (`text`), or both. */
const supportingLineOf = ({ field, errors, error, helper, highlighted }) => {
    const errorText = shownErrorOf({ field, errors, error });
    return { errorText, text: errorText ?? helper, isChanged: Boolean(highlighted) && !errorText && !error };
};

/** A text field and the line under it, when it has one (`FieldSupportingText`): one piece of its form's layout, which
 *  holds the space around itself, the 8 dp margin every field of Paper's own example has (react-native-paper,
 *  example/src/Examples/TextInputExample.tsx), above and below only, since a form's sides are its container's. No form
 *  adds its own. */
export const FieldBlock = ({ children, ref }) => (
    <View ref={ref} style={styles.block}>
        {children}
    </View>
);

/** The line under a text field: its helper or, in its place, its error, on Paper's own `HelperText`. It is there only
 *  while there is something to say, as in Paper's example, whose fields without a helper have no `HelperText`: a line
 *  kept empty under every field set the same distance with a text and without one, so either the text stood against the
 *  next field or the form was too open (owner, 2026-12-31). The space to the next field is its `FieldBlock`'s.
 *
 *  An error takes its helper's place, so it moves nothing while it fits in as many lines (MD3, Text fields ›
 *  Guidelines › Error text: «This maintains layout height without pushing content down»). Under a field with no helper
 *  its line does move what follows, a deviation the owner accepted that day: Paper's line (24 dp) does not fit in the
 *  space between two fields.
 *
 *  A highlighted field says «Changed» in this same line, before its helper: «Changed · <helper>» (owner, 2027-01-01).
 *  MD3 gives a field one supporting text, ideally one line, and says a field's status in it («Use supporting text to
 *  mark as read-only»; Text fields › Guidelines). The word goes with the `primary` outline because colour alone is not
 *  a marker (WCAG 1.4.1), and it is what remains on a disabled input, where Paper ignores a custom outline.
 *
 *  `FormField` draws it; a form draws it for an input that is not one (the phone's, the address search) and under any
 *  other control that has a help (a picker, a photo gallery, a switch), so every help of a form has one letter and one
 *  indent (owner, 2027-01-01). `nativeID`, on the web, ids it for the input's `aria-describedby` (WCAG 2.2 SC 1.3.1 and 3.3.1; daxir-qa #161). testIDs
 *  `helper.<field>`, `error.<field>`. `style` is the line's own (centred under a centred photo). */
export const FieldSupportingText = ({ field, errors, error, helper, highlighted = false, nativeID, style }) => {
    const theme = useAppTheme();
    const { errorText, text, isChanged } = supportingLineOf({ field, errors, error, helper, highlighted });
    if (!text && !isChanged) return null;
    const kind = errorText ? 'error' : 'helper';
    return (
        <HelperText
            // An error is a line of its own, so it is announced as it appears (WCAG 2.2 SC 4.1.3).
            key={kind}
            variant="bodySmall"
            type={errorText ? 'error' : 'info'}
            role={errorText ? 'alert' : undefined}
            nativeID={nativeID}
            testID={field ? `${kind}.${field}` : undefined}
            style={style}
        >
            {isChanged ? (
                <>
                    <Text style={{ color: theme.colors.primary }}>{localized('global.changed')}</Text>
                    {text ? ` · ${text}` : null}
                </>
            ) : (
                text
            )}
        </HelperText>
    );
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
                        variant="bodySmall"
                        type="error"
                        padding="none"
                        visible={true}
                        role="alert"
                        testID={`${testID}.${error.field || 'form'}`}
                    >
                        {label ? `${label}: ${text}` : text}
                    </HelperText>
                );
            })}
        </View>
    );
};

/** What makes a `TextInput.Icon`, which Paper always draws as a button, the drawing it is when the field already says or
 *  does the same: no tab stop, no button, nothing announced. `tabIndex` because react-native-web's Pressable sets one
 *  that wins over `focusable` (daxir-qa #419; `FormSelectField`). */
export const DECORATIVE_ICON = Object.freeze({
    focusable: false,
    tabIndex: -1,
    'aria-hidden': true,
    accessibilityRole: 'none',
});

// On the web a press would take the focus from the input, and the clear icon, there only while it has it, would be gone
// before the click reached it.
const keepInputFocus = (event) => event.preventDefault();

/** An input of a form that can be highlighted or carry server errors: the
 *  outline in `primary` and «Changed» in the line under it; the input's `error`
 *  state and the first error of `field` under it. `input` is the component to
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
 *  `helper` is the field's supporting text, already localized (owner,
 *  2026-12-31). What stands under a field is `FieldSupportingText`'s; the field
 *  and it are one `FieldBlock`, `blockRef`.
 *
 *  `error` is the host's own, no server's: `true` for the state alone, or its
 *  text, drawn as an error line of `field` (testID `error.<field>`).
 *
 *  In error it is MD3's text field in error (m3.material.io, Text fields ›
 *  Guidelines › Error text: «Don't add error text in addition to supporting
 *  text»): the error text replaces the supporting text («Changed» and the
 *  helper), and a Paper input with no trailing icon of its own gets
 *  the error icon there («an error icon is strongly recommended»; colour alone
 *  is not a marker, WCAG 1.4.1), named «Error» (Text fields › Accessibility ›
 *  Icons & buttons). Paper's `TextInput.Icon` is always a button, so it stays
 *  a tab stop.
 *
 *  `leadingIcon` names the kind of data the field takes (MD3, Text fields ›
 *  Guidelines › Icons & images, «Icon signifier»: a phone, an e-mail, a
 *  date). It repeats the label, so it is a drawing (`DECORATIVE_ICON`), and a
 *  `readOnly` field, which asks for nothing, draws none.
 *
 *  `clearable` offers MD3's clear icon («A clear icon button is part of the
 *  text field by default») while the field is being typed in and has text
 *  (Accessibility › Interaction & style: active, «cursor and cancel icon
 *  appearing»), in the trailing place no other icon takes. It reports an empty
 *  text, as erasing by hand does, and the input keeps the focus. It is no tab
 *  stop: the keyboard already erases. The host asks for it (owner, 2027-01-02:
 *  the app's forms, not the console's).
 *
 *  For assistive technology (WCAG 2.2 SC 4.1.2 Name, Role, Value; daxir-qa #227, #112): Paper draws the label as text
 *  beside the input, not tied to it, so the input is named by its `label` unless the host names it otherwise
 *  (`accessibilityLabel`), as the phone field is (PhoneNumberField). On the web its helper or its error describes
 *  it (`aria-describedby`, after any description of the host's own), and in error it is `aria-invalid`, which Paper's
 *  `error` does not say (WCAG technique ARIA21). */
const FormField = ({
    highlighted = false,
    readOnly = false,
    field,
    errors,
    error,
    helper,
    leadingIcon,
    clearable = false,
    input: Input = TextInput,
    ref: hostRef,
    blockRef,
    'aria-describedby': hostDescribedBy,
    ...props
}) => {
    const theme = useAppTheme();
    const inputRef = useFormFieldRef(field, hostRef);
    const [isFocused, setIsFocused] = useState(false);
    const { errorText, text, isChanged } = supportingLineOf({ field, errors, error, helper, highlighted });
    const inError = Boolean(error) || Boolean(errorText);
    const hasFreeTrailing = Input === TextInput && !props.right;
    const showsErrorIcon = inError && hasFreeTrailing;
    const isLocked = readOnly || props.disabled || props.editable === false;
    // A browser says no blur of an input disabled while it has the focus (a save on its way).
    if (isFocused && isLocked) setIsFocused(false);
    const showsClearIcon = clearable && isFocused && !isLocked && !inError && hasFreeTrailing && Boolean(props.value);
    // The id only the web reads (DecisionDialog's precedent: native renders as before).
    const web = isWeb();
    const lineId = `form-field-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
    const describedBy = web ? [hostDescribedBy, (text || isChanged) && lineId].filter(Boolean).join(' ') : '';
    return (
        <FieldBlock ref={blockRef}>
            <Input
                accessibilityLabel={typeof props.label === 'string' ? props.label : undefined}
                {...props}
                {...(describedBy && { 'aria-describedby': describedBy })}
                ref={inputRef}
                {...(readOnly && { editable: false, readOnly: true })}
                {...(inError && { error: true })}
                {...(web && inError && { 'aria-invalid': true })}
                {...(clearable && {
                    onFocus: (event) => {
                        setIsFocused(true);
                        props.onFocus?.(event);
                    },
                    onBlur: (event) => {
                        setIsFocused(false);
                        props.onBlur?.(event);
                    },
                })}
                {...(leadingIcon && !readOnly && { left: <TextInput.Icon icon={leadingIcon} {...DECORATIVE_ICON} /> })}
                {...(showsErrorIcon && {
                    right: (
                        <TextInput.Icon
                            icon="alert-circle-outline"
                            color={theme.colors.error}
                            accessibilityLabel={localized('global.error')}
                        />
                    ),
                })}
                {...(showsClearIcon && {
                    right: (
                        <TextInput.Icon
                            icon="close-circle-outline"
                            accessibilityLabel={localized('clearField')}
                            onPress={() => props.onChangeText?.('')}
                            focusable={false}
                            tabIndex={-1}
                            {...(web && { onMouseDown: keepInputFocus })}
                        />
                    ),
                })}
                {...(highlighted && {
                    outlineColor: theme.colors.primary,
                    activeOutlineColor: theme.colors.primary,
                })}
            />
            <FieldSupportingText
                field={field}
                errors={errors}
                error={error}
                helper={helper}
                highlighted={highlighted}
                nativeID={web ? lineId : undefined}
            />
        </FieldBlock>
    );
};

const styles = StyleSheet.create({
    block: {
        marginVertical: appTheme.spacing.x2,
    },
});

export default FormField;
