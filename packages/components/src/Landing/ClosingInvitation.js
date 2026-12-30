import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Surface, Text } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';
import { SURFACE_TONES, surfaceToneColor } from '../tones';
import { useInstantWait } from '../useInstantWait';
import { useLandingLayout } from './landingLayout';

/**
 * A landing page's closing invitation: Paper's Surface (no elevation) on an MD3 surface container role (`tone`,
 * tones.js: the surface container by default; the high one for more emphasis), with MD3's large shape and 24 dp inside
 * (MD3's padding for a large container, as a dialog's), the words in the theme's `onSurface` (MD3's pair for any surface
 * container) and the one filled action. The words and the action are centred in one column (owner, 2026-12-16), the
 * words a paragraph wide at most (Layout's `textWidth`). The space around it is the page's (LandingPage).
 *
 * The action's `loading` is its request on its way, as a StatusBanner's action's: Paper's wait inside the button, which
 * is disabled from its first frame, drawn only past MD3's instant wait (`useInstantWait`).
 *
 * @param {{title: string, text: string, action: {label: string, onPress: () => void, loading?: boolean,
 *     disabled?: boolean, testID?: string}, tone?: string}} props
 */
const ClosingInvitation = ({ title, text, action, tone = SURFACE_TONES.surfaceContainer }) => {
    const theme = useAppTheme();
    const { spacing } = theme;
    const layout = useLandingLayout();
    const isPastInstant = useInstantWait(action.loading);
    return (
        <Surface
            elevation={0}
            style={[
                styles.column,
                {
                    gap: spacing.x6,
                    padding: spacing.x6,
                    backgroundColor: surfaceToneColor(theme, tone),
                    borderRadius: layout.mediaRadius,
                },
            ]}
        >
            <View style={[styles.words, { maxWidth: layout.textWidth, gap: spacing.x4 }]}>
                <Text variant="headlineLarge" accessibilityRole="header" style={styles.centredText}>
                    {title}
                </Text>
                <Text variant="bodyLarge" style={styles.centredText}>
                    {text}
                </Text>
            </View>
            <Button
                mode="contained"
                loading={isPastInstant}
                disabled={action.disabled || action.loading}
                onPress={action.onPress}
                testID={action.testID}
            >
                {action.label}
            </Button>
        </Surface>
    );
};

const styles = StyleSheet.create({
    column: {
        alignItems: 'center',
    },
    words: {
        alignItems: 'center',
        maxWidth: '100%',
    },
    centredText: {
        textAlign: 'center',
    },
});

export default ClosingInvitation;
