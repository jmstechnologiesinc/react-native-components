import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Surface, Text } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';
import { SURFACE_TONES, surfaceToneColor } from '../tones';
import { useLandingLayout } from './landingLayout';

/**
 * A landing page's closing invitation: Paper's Surface (no elevation) on an MD3 surface container role (`tone`,
 * tones.js: the surface container by default; the high one for more emphasis), with MD3's large shape and 24 dp inside
 * (MD3's padding for a large container, as a dialog's), the words in the theme's `onSurface` (MD3's pair for any surface
 * container) and the one filled action. The words and the action share a wrapping row: the words grow from a fixed
 * pane's width (Layout's `fixedPane`), so the action stands beside them where both fit and wraps under them otherwise;
 * the room decides, never the window. The space around it is the page's (LandingPage).
 *
 * @param {{title: string, text: string, action: {label: string, onPress: () => void, testID?: string},
 *     tone?: string}} props
 */
const ClosingInvitation = ({ title, text, action, tone = SURFACE_TONES.surfaceContainer }) => {
    const theme = useAppTheme();
    const { spacing } = theme;
    const layout = useLandingLayout();
    return (
        <Surface
            elevation={0}
            style={[
                styles.row,
                {
                    gap: spacing.x6,
                    padding: spacing.x6,
                    backgroundColor: surfaceToneColor(theme, tone),
                    borderRadius: layout.mediaRadius,
                },
            ]}
        >
            <View style={[styles.words, { flexBasis: layout.fixedPane, gap: spacing.x4 }]}>
                <Text variant="headlineLarge" accessibilityRole="header">
                    {title}
                </Text>
                <Text variant="bodyLarge">{text}</Text>
            </View>
            <View style={styles.actions}>
                <Button mode="contained" onPress={action.onPress} testID={action.testID}>
                    {action.label}
                </Button>
            </View>
        </Surface>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
    },
    words: {
        flexGrow: 1,
        flexShrink: 1,
        minWidth: 0,
    },
    actions: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
});

export default ClosingInvitation;
