import React from 'react';
import { View } from 'react-native';

import { localized } from '../Localization/Localization';
import OptionPickerActionSheet from '../OptionPicker/OptionPickerActionSheet';
import FormField, { ChangedHelperText, FieldErrorText } from './FormField';

// The picker speaks `{id, title}`; the host's options are `{value, label}`.
const pickerOptionOf = ({ value, label }, testID) => ({
    id: value,
    title: label,
    testID: testID ? `${testID}.${value}` : undefined,
});

/**
 * A form field whose value is picked from the host's options (C-22): the vendor sign-up's picker
 * (`OptionPickerActionSheet`, the app's one basic dialog: m3.material.io, Dialogs › Guidelines, «quick selection»)
 * set to one choice. The picked option shows as the chip under the field's title, Pick opens the dialog's list of
 * radio rows, and Pick there keeps the choice. The options are the host's — the catalogue, the package's
 * vocabulary — and choosing one only reports it; nothing is validated here (K-32). The chip has no remove: a form's
 * required value is replaced, not emptied.
 *
 * `displayValue` is shown when `value` is not among the options (a stored make the current catalogue slice no
 * longer lists), so a vehicle is never shown blank for it.
 *
 * `readOnly` shows the picked label as a read-only field (`FormField`'s `readOnly`): nothing to open, not a button,
 * in the enabled colours. `disabled` keeps the picker's own disabled state, which opens nothing.
 *
 * @param {{label: string, value?: string, displayValue?: string, options: Array<{value: string, label: string}>,
 *     onSelect: (option: {value: string, label: string}) => void, disabled?: boolean, readOnly?: boolean,
 *     highlighted?: boolean, field?: string, errors?: Array<{field: string, code: string, message?: string}>,
 *     testID?: string}} props the field is wrapped in a view named `testID`; option rows are `<testID>.<value>`;
 *     under `readOnly` `testID` is the input's
 */
const FormSelectField = ({
    label,
    value,
    displayValue,
    options,
    onSelect,
    disabled = false,
    readOnly = false,
    highlighted = false,
    field,
    errors,
    testID,
}) => {
    const selected = options.find((option) => option.value === value);
    const shown = selected?.label ?? displayValue ?? '';

    if (readOnly) {
        return (
            <FormField
                mode="outlined"
                field={field}
                errors={errors}
                highlighted={highlighted}
                disabled={disabled}
                readOnly
                label={label}
                value={shown}
                testID={testID}
            />
        );
    }

    return (
        <View testID={testID}>
            <OptionPickerActionSheet
                isDisabled={disabled}
                multiple={false}
                isChipRemoveable={false}
                chipListTitle={label}
                addButtonTitle={localized('pick')}
                preSelectedOptions={shown ? [{ id: value, title: shown }] : []}
                options={options.map((option) => pickerOptionOf(option, testID))}
                onPress={([picked]) => picked && onSelect({ value: picked.id, label: picked.title })}
            />
            <ChangedHelperText visible={highlighted} />
            <FieldErrorText field={field} errors={errors} />
        </View>
    );
};

export default FormSelectField;
