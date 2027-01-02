import React from 'react';

import { StyleSheet } from 'react-native';

import FormField from '../Form/FormField';
import { localized } from '../Localization/Localization';
import ScreenWrapper from '../ScreenWrapper';

/**
 * The driver's instructions for a delivery address. `isDisabled` greys the fields out while the app saves them (as
 * Form.BusinessInfo and Form.VehicleInfo), so nothing typed meanwhile is taken for saved.
 */
const DriverInstructionForm = ({ state, onChange, isDisabled = false }) => (
    <ScreenWrapper.Container>
        <ScreenWrapper.Section>
            <FormField
                mode="outlined"
                label={localized('floor#')}
                value={state.floorNumber}
                autoCapitalize="characters"
                autoCorrect={false}
                disabled={isDisabled}
                clearable
                onChangeText={(text) => onChange('floorNumber', text)}
            />

            <FormField
                mode="outlined"
                label={localized('buildingBusinessName')}
                value={state.buildingName}
                autoCapitalize="words"
                disabled={isDisabled}
                clearable
                onChangeText={(text) => onChange('buildingName', text)}
            />

            <FormField
                mode="outlined"
                style={[styles.textArea]}
                label={localized('note')}
                multiline
                value={state.note}
                disabled={isDisabled}
                onChangeText={(text) => onChange('note', text)}
            />
        </ScreenWrapper.Section>
    </ScreenWrapper.Container>
);

const styles = StyleSheet.create({
    textArea: {
        height: 80,
    },
});

export default DriverInstructionForm;
