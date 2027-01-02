import React from 'react';

import { localized } from '../Localization/Localization';
import FormField from '../Form/FormField';
import ScreenWrapper from '../ScreenWrapper';

const StripeFormAccountBank = ({
    accountHolder,
    bankAccountNumber,
    reenterAccountNumber,
    routingNumber,
    inputActionHandler,
    // The host's errors (`{ field, code, message }`, as the package's forms take them), each under its input. The
    // form validates nothing by itself.
    errors,
}) => (
    <ScreenWrapper.Section>
        <FormField
            mode="outlined"
            field="accountHolder"
            errors={errors}
            label={localized('accountHolder')}
            value={accountHolder}
            autoCapitalize="words"
            clearable
            onChangeText={(text) => inputActionHandler('accountHolder', text)}
        />
        <FormField
            mode="outlined"
            field="routingNumber"
            errors={errors}
            label={localized('routingNumber')}
            value={routingNumber}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="number-pad"
            clearable
            onChangeText={(text) => inputActionHandler('routingNumber', text)}
        />
        <FormField
            mode="outlined"
            field="bankAccountNumber"
            errors={errors}
            label={localized('bankAccountNumber')}
            value={bankAccountNumber}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="number-pad"
            clearable
            onChangeText={(text) => inputActionHandler('bankAccountNumber', text)}
        />
        <FormField
            mode="outlined"
            field="reenterAccountNumber"
            errors={errors}
            label={localized('re-enterAccountNumber')}
            value={reenterAccountNumber}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="number-pad"
            clearable
            onChangeText={(text) => inputActionHandler('reenterAccountNumber', text)}
        />
    </ScreenWrapper.Section>
);

export default StripeFormAccountBank;
