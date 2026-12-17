import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Menu, Searchbar, TextInput } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import { matchesSearch } from '../matchesSearch';
import { useAppTheme } from '../Theme/appTheme';
import FormField from './FormField';

/**
 * A form field whose value is picked from the host's options (C-22): the outlined input the other fields use,
 * opening a Paper `Menu` (web-safe, so the console renders it on the web too). The options are the host's — the
 * catalogue, the package's vocabulary — and choosing one only reports it; nothing is validated here (K-32).
 *
 * `displayValue` is shown when `value` is not among the options (a stored make the current catalogue slice no
 * longer lists), so a vehicle is never shown blank for it.
 *
 * `readOnly` shows the picked label as a read-only field (`FormField`'s `readOnly`): no menu to open, no dropdown
 * icon, not a button, in the enabled colours. `disabled` keeps the greyed field that opens nothing.
 *
 * The picked option carries a trailing check. Paper's `Menu.Item` has no selected state, so this is a listed deviation
 * from the menus' «selected menu items» (m3.material.io, Menus › Specs).
 *
 * `filterable` (opt-in; daxir-qa #362, owner 2026-12-14) is for a long list (a catalogue's makes), where typing
 * narrows the options. The text is typed in Paper's `Searchbar` at the head of the menu, not in the anchor as in MD3's editable
 * exposed dropdown — a deviation the owner kept (2026-12-14): on the web Paper's Menu moves the focus to the first
 * focusable element inside it once it opens (so that Tab walks its items), which would take the keyboard away from
 * an editable anchor after the first key; here that same move puts the focus in the search, the phone's keyboard
 * opens with it, Tab walks the matches and Escape closes the menu (Paper), handing the focus back to the field.
 * Matching ignores accents and case (`matchesSearch`); the search starts empty each time the menu opens.
 *
 * @param {{label: string, value?: string, displayValue?: string, options: Array<{value: string, label: string}>,
 *     onSelect: (option: {value: string, label: string}) => void, disabled?: boolean, readOnly?: boolean,
 *     highlighted?: boolean, filterable?: boolean, field?: string,
 *     errors?: Array<{field: string, code: string, message?: string}>, testID?: string}} props option testIDs
 *     `<testID>.<value>`, the search `<testID>.search`; under `readOnly` `testID` is the input's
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
    filterable = false,
    field,
    errors,
    testID,
}) => {
    const theme = useAppTheme();
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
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
        setQuery('');
        setIsOpen(true);
    };
    const choose = (option) => {
        setIsOpen(false);
        onSelect(option);
    };
    const listed = filterable ? options.filter((option) => matchesSearch(option.label, query)) : options;

    return (
        <Menu
            visible={isOpen && !disabled}
            onDismiss={() => setIsOpen(false)}
            // A tap on a match while the phone's keyboard is up picks it, instead of only closing the keyboard.
            keyboardShouldPersistTaps={filterable ? 'handled' : undefined}
            anchor={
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
            }
        >
            {filterable ? (
                // Inset as the menu's items are and set off from them by the menu's own vertical padding: Paper's
                // MD3 values (react-native-paper 5.15 Menu/MenuItem.tsx `containerPadding` 12, Menu.tsx
                // `paddingVertical: 8`), as theme.spacing.x3 and x2.
                <View style={{ paddingHorizontal: theme.spacing.x3, paddingBottom: theme.spacing.x2 }}>
                    <Searchbar
                        placeholder={localized('search')}
                        accessibilityLabel={`${localized('search')}: ${label}`}
                        clearAccessibilityLabel={localized('clearField')}
                        value={query}
                        onChangeText={setQuery}
                        elevation={0}
                        autoFocus
                        autoCorrect={false}
                        testID={testID ? `${testID}.search` : undefined}
                    />
                </View>
            ) : null}
            {listed.map((option) => (
                <Menu.Item
                    key={option.value}
                    title={option.label}
                    trailingIcon={option.value === value ? 'check' : undefined}
                    onPress={() => choose(option)}
                    testID={testID ? `${testID}.${option.value}` : undefined}
                />
            ))}
            {filterable && !listed.length ? <Menu.Item title={localized('selectFieldNoMatches')} disabled /> : null}
        </Menu>
    );
};

export default FormSelectField;
