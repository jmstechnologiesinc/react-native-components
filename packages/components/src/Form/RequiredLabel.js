import React from 'react';
import { Text } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';

/** The label of a field that must be filled, as Paper's own example marks it (react-native-paper, example ›
 *  TextInputExample › «Inputs with helpers»): an asterisk in the error color, then the label. The host also names the
 *  input in words (`accessibilityLabel`), since the label is no longer a plain text. */
const RequiredLabel = ({ children }) => {
    const theme = useAppTheme();
    return (
        <Text>
            <Text style={{ color: theme.colors.error }}>*</Text> {children}
        </Text>
    );
};

export default RequiredLabel;
