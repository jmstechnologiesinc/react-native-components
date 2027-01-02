import React, { useState } from 'react';
import { TextInput } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import { isWeb } from '../accessibility';

/**
 * The `autoComplete` of a masked field that is no credential (a tax id, a licence). A browser ignores `off` on a masked
 * field and fills a saved password in, and its e-mail in the field above; it fills nothing under `new-password`. A
 * phone respects `off`, and under `new-password` would offer to create a password.
 */
export const maskedAutoComplete = () => (isWeb() ? 'new-password' : 'off');

// The «show» toggle is an entry aid for whoever types the secret: a disabled
// input never offered it, and `readOnly` (optional; the partner console, through
// `FormField`) shows the secret read-only — `editable={false}` and `readOnly` on
// the input — and masked, with no toggle. `editable={false}` alone keeps the
// toggle, as it always had.
const SecretInputText = ({ label, value, onChangeText, disabled, readOnly = false, mode, ...rest }) => {
    const [isTextSecureEntry, setIsTextSecureEntry] = useState(true);
    const canReveal = !disabled && !readOnly;

    return (
        <TextInput
            label={label}
            value={value}
            onChangeText={onChangeText}
            disabled={disabled}
            mode={mode}
            secureTextEntry={isTextSecureEntry}
            // A secret is compared byte for byte and nobody normalizes it, so a
            // capital injected by the keyboard silently changes the value.
            autoCapitalize="none"
            autoCorrect={false}
            {...rest}
            {...(readOnly && { editable: false, readOnly: true })}
            right={
                canReveal ? (
                    <TextInput.Icon
                        icon={isTextSecureEntry ? 'eye-outline' : 'eye-off-outline'}
                        onPress={() => setIsTextSecureEntry(!isTextSecureEntry)}
                        // An icon-only button names its action (Material Web icon-button.md, aria-label).
                        accessibilityLabel={localized(isTextSecureEntry ? 'global.showSecret' : 'global.hideSecret', {
                            label,
                        })}
                    />
                ) : null
            }
        />
    );
};

export default SecretInputText;
