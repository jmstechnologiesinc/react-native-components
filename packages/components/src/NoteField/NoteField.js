import React, { useId } from 'react';
import { View } from 'react-native';

import { HelperText } from 'react-native-paper';

import { isWeb } from '../accessibility';
import FormField from '../Form/FormField';

/**
 * An outlined text field (multi-line by default) with its helper or error line (MD3): a Paper `TextInput
 * mode="outlined"` and a `HelperText`. `required` marks the label (`<label> *`) and, on the web, the input
 * (`aria-required`); whether the value is acceptable is the host's (the server's) to say: this only shows
 * the `error` it is given.
 *
 * The helper or error line belongs to its input (WCAG 2.2 SC 1.3.1 and 3.3.1; daxir-qa #143, #279): on the web the
 * input is described by it (`aria-describedby`, the line's id), and an error is announced as it appears
 * (`role="alert"`, SC 4.1.3, as FormField's own error lines are).
 *
 * @param {{label: string, value: string, onChangeText: (text: string) => void, helper?: string,
 *     error?: string, required?: boolean, multiline?: boolean, numberOfLines?: number, disabled?: boolean,
 *     testID?: string}} props testIDs `<testID>` (the input), `<testID>-helper`; default `note-field`
 */
const NoteField = ({
    label,
    value,
    onChangeText,
    helper,
    error,
    required = false,
    multiline = true,
    numberOfLines,
    disabled = false,
    testID = 'note-field',
}) => {
    const web = isWeb();
    const helperId = `note-field-${useId().replace(/[^A-Za-z0-9_-]/g, '')}-helper`;
    const describes = web && Boolean(error || helper);
    return (
        <View>
            {/* The form's common field: in error it gets MD3's error state and the error icon (messaging program C5). */}
            <FormField
                mode="outlined"
                label={required ? `${label} *` : label}
                value={value}
                onChangeText={onChangeText}
                multiline={multiline}
                numberOfLines={numberOfLines ?? (multiline ? 3 : 1)}
                error={Boolean(error)}
                disabled={disabled}
                accessibilityLabel={label}
                {...(web && { 'aria-required': required })}
                {...(describes && { 'aria-describedby': helperId })}
                testID={testID}
            />
            <HelperText
                type={error ? 'error' : 'info'}
                visible={Boolean(error || helper)}
                nativeID={describes ? helperId : undefined}
                role={error ? 'alert' : undefined}
                testID={`${testID}-helper`}
            >
                {error || helper}
            </HelperText>
        </View>
    );
};

export default NoteField;
