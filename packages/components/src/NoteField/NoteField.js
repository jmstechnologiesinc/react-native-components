import React from 'react';

import { isWeb } from '../accessibility';
import FormField from '../Form/FormField';
import RequiredLabel from '../Form/RequiredLabel';

/**
 * An outlined text field (multi-line by default) with its helper or error line (MD3): the form's common field
 * (`FormField`), which draws the line and ties it to its input. `required` marks the label as Paper's own example does
 * (`RequiredLabel`) and, on the web, the input (`aria-required`); whether the value is acceptable is the host's (the
 * server's) to say: this only shows the `error` it is given.
 *
 * @param {{label: string, value: string, onChangeText: (text: string) => void, helper?: string,
 *     error?: string, required?: boolean, multiline?: boolean, numberOfLines?: number, disabled?: boolean,
 *     testID?: string}} props testIDs `<testID>` (the input), `helper.<testID>` and `error.<testID>` (its line);
 *     default `note-field`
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
}) => (
    <FormField
        mode="outlined"
        field={testID}
        error={error}
        helper={helper}
        label={required ? <RequiredLabel>{label}</RequiredLabel> : label}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        numberOfLines={numberOfLines ?? (multiline ? 3 : 1)}
        disabled={disabled}
        accessibilityLabel={label}
        {...(isWeb() && { 'aria-required': required })}
        testID={testID}
    />
);

export default NoteField;
