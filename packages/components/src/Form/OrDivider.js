import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Divider } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import MutedText from '../MutedText/MutedText';
import ScreenWrapper from '../ScreenWrapper';
import { useAppTheme } from '../Theme/appTheme';

/**
 * «or» between a sign-in's form and the other ways in: MD3's divider, which separates groups of content, on both sides
 * of the word (FirebaseUI's own divider; owner, 2026-12-22).
 */
const OrDivider = () => {
    const { spacing } = useAppTheme();
    return (
        <ScreenWrapper.Section>
            <View style={[styles.row, { gap: spacing.x4 }]}>
                <Divider style={styles.line} />
                <MutedText>{localized('or')}</MutedText>
                <Divider style={styles.line} />
            </View>
        </ScreenWrapper.Section>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    line: {
        flex: 1,
    },
});

export default OrDivider;
