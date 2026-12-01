import React from 'react';

import { StyleSheet } from 'react-native';

import { TextInput } from 'react-native-paper';
import { localized } from '../Localization/Localization';
import ScreenWrapper from '../ScreenWrapper';

const DriverInstructionForm = ({ state, onChange }) => (
    <ScreenWrapper.Container>
        <ScreenWrapper.Section>
            <TextInput
                mode="outlined"
                label={localized('floor#')}
                value={state.floorNumber}
                autoCapitalize="characters"
                autoCorrect={false}
                onChangeText={(text) => onChange('floorNumber', text)}
            />
        </ScreenWrapper.Section>
        <ScreenWrapper.Section>
            <TextInput
                mode="outlined"
                label={localized('buildingBusinessName')}
                value={state.buildingName}
                autoCapitalize="words"
                onChangeText={(text) => onChange('buildingName', text)}
            />
        </ScreenWrapper.Section>
        <ScreenWrapper.Section>
            <TextInput
                mode="outlined"
                style={[styles.textArea]}
                label={localized('note')}
                multiline
                value={state.note}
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
