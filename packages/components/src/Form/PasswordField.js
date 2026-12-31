import React from 'react';

import FormField from './FormField';
import SecretInputText from './SecretInputText';

/**
 * A form's password: the account's, or a new one asked for with `isNew`. The browser and the password manager are told
 * which (WCAG 2.2 SC 1.3.5, Paper's own `autoComplete`; daxir-qa #112), so one is filled in and the other is offered to
 * be created. The rest is `FormField`'s: `field`, `label`, `value`, `errors`, `mode`, `disabled`, `onChangeText`.
 */
const PasswordField = ({ isNew = false, ...fieldProps }) => (
    <FormField input={SecretInputText} autoComplete={isNew ? 'new-password' : 'current-password'} {...fieldProps} />
);

export default PasswordField;
