import React, { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { TextInput } from 'react-native-paper';

import FormField from './FormField';
import FormSearchPicker from './FormSearchPicker';

/**
 * A form field whose value is picked from the host's options (C-22): the outlined input the other fields use with
 * MD3's dropdown arrow, which opens MD3's focused search — a Paper `Searchbar` over the matches, full-screen on a
 * compact window and docked from medium up (`FormSearchPicker`, which lists its deviations). Every list opens the same
 * way, a short one (a color) and a long one (a catalogue's makes, the plate regions) alike. The options are the host's
 * — the catalogue, the package's vocabulary — and choosing one only reports it; nothing is validated here (K-32).
 *
 * `displayValue` is shown when `value` is not among the options (a stored make the current catalogue slice no
 * longer lists), so a vehicle is never shown blank for it.
 *
 * `readOnly` shows the picked label as a read-only field (`FormField`'s `readOnly`): nothing to open, no dropdown
 * icon, not a button, in the enabled colours. `disabled` keeps the greyed field that opens nothing.
 *
 * @param {{label: string, value?: string, displayValue?: string, options: Array<{value: string, label: string}>,
 *     onSelect: (option: {value: string, label: string}) => void, disabled?: boolean, readOnly?: boolean,
 *     highlighted?: boolean, field?: string, errors?: Array<{field: string, code: string, message?: string}>,
 *     testID?: string}} props option testIDs `<testID>.picker.<value>`, the search `<testID>.picker.search`; under
 *     `readOnly` `testID` is the input's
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
    const [isOpen, setIsOpen] = useState(false);
    const [anchor, setAnchor] = useState(null);
    const anchorRef = useRef(null);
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

    const open = () => {
        // The docked search opens where the field is, so its place in the window is read as it opens.
        anchorRef.current?.measureInWindow((x, y, width) => setAnchor({ x, y, width }));
        setIsOpen(true);
    };
    const close = () => setIsOpen(false);
    const choose = (option) => {
        close();
        onSelect(option);
    };

    return (
        <>
            <Pressable
                onPress={open}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ disabled, expanded: isOpen }}
                testID={testID}
            >
                {/* The input only draws the field; the press belongs to the whole row. */}
                <View pointerEvents="none">
                    <FormField
                        // The place the docked search opens over: the field's own, without the space around it.
                        blockRef={anchorRef}
                        mode="outlined"
                        field={field}
                        errors={errors}
                        highlighted={highlighted}
                        disabled={disabled}
                        editable={false}
                        label={label}
                        value={shown}
                        // Paper draws the icon as an IconButton, and on the web a click on it stopped there and
                        // opened nothing (daxir-qa #368): it opens what the field opens. The row is the one
                        // button keyboards and assistive technology reach (WAI-ARIA 1.2: a button's children are
                        // presentational), so the icon is no tab stop and is hidden from them. Nor is it a button
                        // itself: `TextInput.Icon` hands its props to Paper's IconButton, whose `accessibilityRole`
                        // («button») they override, so no button sits inside the row's (WHATWG HTML, the `button`
                        // element's content model: «no interactive content descendant», nor «descendant with the
                        // tabindex attribute specified»; daxir-qa #419). On the web `focusable` is not enough:
                        // react-native-web 0.21's Pressable always sets a `tabIndex` (0 unless disabled), and a set
                        // one wins over `focusable`, so `tabIndex={-1}` takes the icon out of the tab order.
                        right={
                            disabled ? undefined : (
                                <TextInput.Icon
                                    icon="menu-down"
                                    onPress={open}
                                    focusable={false}
                                    tabIndex={-1}
                                    aria-hidden
                                    accessibilityRole="none"
                                />
                            )
                        }
                    />
                </View>
            </Pressable>
            <FormSearchPicker
                visible={isOpen && !disabled}
                onDismiss={close}
                label={label}
                options={options}
                value={value}
                onSelect={choose}
                anchor={anchor}
                testID={testID ? `${testID}.picker` : undefined}
            />
        </>
    );
};

export default FormSelectField;
