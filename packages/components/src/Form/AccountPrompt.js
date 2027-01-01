import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from 'react-native-paper';

import ScreenWrapper from '../ScreenWrapper';

import FormButton from './FormButton';

/**
 * The way from a sign-in to the sign-up and back, under the form's own action: the question and, beside it, its answer
 * as MD3's text button, the lowest emphasis, so the form keeps one filled button (m3.material.io, Buttons › Usage;
 * FirebaseUI places it here too; owner, 2026-12-22). Where both do not fit on one line, the button wraps under.
 *
 * @param {{question: string, actionLabel: string, onPress: () => void}} props texts already localized
 */
const AccountPrompt = ({ question, actionLabel, onPress }) => (
    <ScreenWrapper.Section>
        <View style={styles.row}>
            <Text variant="bodyMedium">{question}</Text>
            <FormButton onPress={onPress}>{actionLabel}</FormButton>
        </View>
    </ScreenWrapper.Section>
);

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default AccountPrompt;
