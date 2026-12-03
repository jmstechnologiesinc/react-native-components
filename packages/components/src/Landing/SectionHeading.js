import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from 'react-native-paper';

import MutedText from '../MutedText/MutedText';
import { useAppTheme } from '../Theme/appTheme';
import { useLandingLayout } from './landingLayout';

/**
 * A section's heading (MD3 headline) and what it is about (ScreenWrapper.Section's supporting text: MutedText), 16 dp
 * apart (the gap of the heading's container; MD3 styles/spacing: gaps on the parent, nothing on its outer edges, so the
 * space around it is only the page's and the section's); the intro keeps a paragraph's width. On the leading edge, or
 * with `centred` both centred in their column, the intro's paragraph too.
 *
 * @param {{title: string, intro?: string, centred?: boolean}} props
 */
const SectionHeading = ({ title, intro, centred = false }) => {
    const { spacing } = useAppTheme();
    const layout = useLandingLayout();
    return (
        <View style={{ gap: spacing.x4 }}>
            <Text variant="headlineMedium" accessibilityRole="header" style={centred ? styles.centredText : null}>
                {title}
            </Text>
            {intro ? (
                <View style={[{ maxWidth: layout.textWidth }, centred ? styles.centredBlock : null]}>
                    <MutedText style={centred ? styles.centredText : null}>{intro}</MutedText>
                </View>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    centredText: {
        textAlign: 'center',
    },
    centredBlock: {
        alignSelf: 'center',
    },
});

export default SectionHeading;
