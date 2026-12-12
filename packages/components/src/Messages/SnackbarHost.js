import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Snackbar } from 'react-native-paper';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useWindowSize } from '../Layout/useWindowSize';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';

import { SNACKBAR_OBSTACLE, useMessagesControls, useMessagesState, visibleSnackbarOf } from './MessageCenter';
import { snackbarFrame } from './snackbarFrame';

/**
 * The one spot every snackbar is drawn at (owner D9, 2026-12-11): the message center's visible snackbar, Paper's own
 * `Snackbar` as Paper draws it (its margin, inverse surface, text action and close icon), placed by `snackbarFrame`.
 * The app mounts it once, above every screen, where its dialog is mounted.
 *
 * How long it stays is MD3's (m3.material.io, Snackbar › Behavior): «Snackbars with actions should remain on the screen
 * until the user takes an action on the snackbar, or dismisses it» (Paper's infinite duration, with its close icon to
 * dismiss it); one without an action leaves by itself, after Paper's medium duration (7 s, within MD3's «4–10
 * seconds»), and needs no close icon («A dismiss action is unnecessary, as snackbar disappear on their own»).
 */
const SnackbarHost = () => {
    const state = useMessagesState();
    const { dismissSnackbar } = useMessagesControls();
    const theme = useAppTheme();
    const window = useWindowSize();
    const insets = useSafeAreaInsets();
    const snackbar = visibleSnackbarOf(state);
    const obstacles = Object.values(state.obstacles);
    if (!snackbar || obstacles.some((obstacle) => obstacle.kind === SNACKBAR_OBSTACLE.MODAL)) return null;

    const frame = snackbarFrame({
        window,
        obstacles,
        insets,
        // Paper's own snackbar margin (Snackbar.tsx `margin: 8`), MDC's `m3_snackbar_margin` 8dp.
        margin: theme.spacing.x2,
    });
    const stays = Boolean(snackbar.action);
    const dismiss = () => dismissSnackbar(snackbar.id);

    return (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            <SafeAreaInsetsContext.Provider value={{ ...insets, ...frame.insets }}>
                <Snackbar
                    // Its own instance per message: Paper starts the dismiss timer when a snackbar is shown.
                    key={snackbar.id}
                    visible
                    duration={stays ? Number.POSITIVE_INFINITY : Snackbar.DURATION_MEDIUM}
                    onDismiss={dismiss}
                    action={stays ? { label: snackbar.action.label, onPress: snackbar.action.onPress } : undefined}
                    onIconPress={stays ? dismiss : undefined}
                    iconAccessibilityLabel={localized('global.close')}
                    wrapperStyle={[styles.wrapper, { left: frame.left, width: frame.width, bottom: frame.bottom }]}
                    style={{ width: frame.snackbarWidth }}
                    testID="snackbar"
                >
                    {snackbar.message}
                </Snackbar>
            </SafeAreaInsetsContext.Provider>
        </View>
    );
};

const styles = StyleSheet.create({
    // Centred in the content beside the navigation (owner D2).
    wrapper: {
        alignItems: 'center',
    },
});

export default SnackbarHost;
