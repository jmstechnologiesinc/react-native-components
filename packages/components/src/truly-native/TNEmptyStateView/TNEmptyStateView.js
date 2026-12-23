import React from 'react';

import { View, StyleSheet, Image } from 'react-native';

import { Button, HelperText, Icon } from 'react-native-paper';
import { Text } from 'react-native-paper';

import { appTheme, useAppTheme } from '../../Theme/appTheme';
import { useInstantWait } from '../../useInstantWait';

// An empty state's icon: MD3's largest optical size for Material Symbols (m3.material.io/styles/icons/applying-icons,
// «Optical sizes»: 20, 24, 40 and 48 dp; «Use larger size 40dp–48dp symbols when primary actions need to be
// highlighted»). MD3 has no empty-state guidance of its own; M2's 208 dp was an illustration's size, not an icon's
// (owner, 2026-12-05).
const ICON_SIZE = 48;

/**
 * An empty or single-message page: its title, its description and an optional action, centred. `emptyStateConfig`:
 * `{title, description, buttonName?, buttonIcon?, onPress?, buttonDisabled?, error?}`. `buttonDisabled` disables the
 * action (one on its way, which `isLoading` shows); `error` says what the action met, under it.
 *
 * The action is an outlined button on every empty state, as EmptyState and ErrorState draw it: one role, one look
 * (owner, 2026-12-14; MD3 has no empty-state guidance, so the library's own choice holds everywhere).
 *
 * `icon` (a Material icon name), at MD3's largest icon size (ICON_SIZE), in `onSurfaceVariant`, above the title and
 * description (owner, 2026-12-05; on 2026-12-04 it stood alone), 16 apart as they are. It is decorative: the title says
 * what the empty page is.
 */
const TNEmptyStateView = ({
    buttonMode = 'outlined',
    titleVariant = 'headlineMedium',
    bodyVariant = 'bodyMedium',
    image,
    icon,
    emptyStateConfig,
    style,
    textStyle,
    isLoading,
    children,
}) => {
    const { colors } = useAppTheme();
    // The action's wait is drawn only past MD3's instant wait (m3.material.io, Loading indicator › Usage: «Instant
    // (under 200ms) No indicator»); the wait blocks the button from its first frame, as `buttonDisabled` does.
    const isPastInstant = useInstantWait(isLoading);
    return (
        <View style={[styles.container, style]}>
            {image && <Image style={styles.image} source={image} />}

            {icon ? (
                // Decorative: the title under it says what the empty page is.
                <View
                    style={{ marginBottom: appTheme.spacing.x4 }}
                    importantForAccessibility="no-hide-descendants"
                    aria-hidden
                    testID="empty-state-icon"
                >
                    <Icon source={icon} size={ICON_SIZE} color={colors.onSurfaceVariant} />
                </View>
            ) : null}

            <Text variant={titleVariant} style={[{ textAlign: 'center' }, textStyle]}>
                {emptyStateConfig.title}
            </Text>

            <Text variant={bodyVariant} style={[{ textAlign: 'center', marginTop: appTheme.spacing.x4 }, textStyle]}>
                {emptyStateConfig.description}
            </Text>

            {emptyStateConfig.buttonName && (
                <Button
                    mode={buttonMode}
                    style={{ marginTop: appTheme.spacing.x12 }}
                    icon={emptyStateConfig.buttonIcon}
                    loading={isPastInstant}
                    disabled={emptyStateConfig.buttonDisabled || Boolean(isLoading)}
                    onPress={emptyStateConfig.onPress}
                >
                    {emptyStateConfig.buttonName}
                </Button>
            )}

            {/* The host's own button, in the action's place (EmptyState's `children`). */}
            {children ? <View style={{ marginTop: appTheme.spacing.x12 }}>{children}</View> : null}

            {/* What the action met (a refusal): Paper's error helper text, announced at once (`alert`). */}
            {emptyStateConfig.error ? (
                <HelperText type="error" visible role="alert">
                    {emptyStateConfig.error}
                </HelperText>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        width: 100,
        height: 100,
        marginBottom: appTheme.spacing.x12,
    },
});

export default TNEmptyStateView;
