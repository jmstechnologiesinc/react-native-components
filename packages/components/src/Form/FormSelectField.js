import React, { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Menu, TextInput } from 'react-native-paper';

import FormField from './FormField';
import FormSearchPicker from './FormSearchPicker';

/**
 * A form field whose value is picked from the host's options (C-22): the outlined input the other fields use with
 * MD3's dropdown arrow, which opens what `variant` names. The options are the host's — the catalogue, the package's
 * vocabulary — and choosing one only reports it; nothing is validated here (K-32).
 *
 * `variant="menu"` (default) is for a short list: a Paper `Menu` (web-safe, so the console renders it on the web too)
 * anchored to the field, m3.material.io Menus › Usage: «text field dropdown menus», «select menus». The picked option
 * carries a trailing check; Paper's `Menu.Item` has no selected state, so this is a listed deviation from the
 * menus' «selected menu items».
 *
 * `variant="search"` is for a list of many (a catalogue's makes, the plate regions): MD3's focused search, a Paper
 * `Searchbar` over the matches, full-screen on a compact window and docked from medium up (`FormSearchPicker`, which
 * lists its own deviations). The host chooses it by the kind of field, not by how many options it holds.
 *
 * `displayValue` is shown when `value` is not among the options (a stored make the current catalogue slice no
 * longer lists), so a vehicle is never shown blank for it.
 *
 * `readOnly` shows the picked label as a read-only field (`FormField`'s `readOnly`): nothing to open, no dropdown
 * icon, not a button, in the enabled colours. `disabled` keeps the greyed field that opens nothing.
 *
 * @param {{label: string, value?: string, displayValue?: string, options: Array<{value: string, label: string}>,
 *     onSelect: (option: {value: string, label: string}) => void, disabled?: boolean, readOnly?: boolean,
 *     highlighted?: boolean, variant?: 'menu' | 'search', field?: string,
 *     errors?: Array<{field: string, code: string, message?: string}>, testID?: string}} props option testIDs
 *     `<testID>.<value>`, or `<testID>.picker.<value>` and the search `<testID>.picker.search` under
 *     `variant="search"`; under `readOnly` `testID` is the input's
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
    variant = 'menu',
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

    const isSearch = variant === 'search';
    const open = () => {
        // The docked search opens where the field is, so its place in the window is read as it opens.
        if (isSearch) anchorRef.current?.measureInWindow((x, y, width) => setAnchor({ x, y, width }));
        setIsOpen(true);
    };
    const close = () => setIsOpen(false);
    const choose = (option) => {
        close();
        onSelect(option);
    };

    const trigger = (
        <Pressable
            ref={anchorRef}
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
                    // presentational), so the icon is no tab stop and is hidden from them.
                    right={
                        disabled ? undefined : (
                            <TextInput.Icon icon="menu-down" onPress={open} focusable={false} aria-hidden />
                        )
                    }
                />
            </View>
        </Pressable>
    );

    if (isSearch) {
        return (
            <>
                {trigger}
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
    }

    return (
        <Menu visible={isOpen && !disabled} onDismiss={close} anchor={trigger}>
            {options.map((option) => (
                <Menu.Item
                    key={option.value}
                    title={option.label}
                    trailingIcon={option.value === value ? 'check' : undefined}
                    onPress={() => choose(option)}
                    testID={testID ? `${testID}.${option.value}` : undefined}
                />
            ))}
        </Menu>
    );
};

export default FormSelectField;
