import React from 'react';

import { View, StyleSheet, Image } from 'react-native';

import { Button, HelperText } from 'react-native-paper';
import { Text } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';

/**
 * An empty or single-message page: its title, its description and an optional action, centred. `emptyStateConfig`:
 * `{title, description, buttonName?, buttonIcon?, onPress?, buttonDisabled?, error?}`. `buttonDisabled` disables the
 * action (one on its way, which `isLoading` shows); `error` says what the action met, under it.
 */
const TNEmptyStateView = ({
    buttonMode = 'contained',
    titleVariant = 'headlineMedium',
    bodyVariant = 'bodyMedium',
    image,
    emptyStateConfig,
    style,
    textStyle,
    isLoading,
}) => (
    <View style={[styles.container, style]}>
        {image && <Image style={styles.image} source={image} />}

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
                uppercase
                icon={emptyStateConfig.buttonIcon}
                loading={isLoading}
                disabled={emptyStateConfig.buttonDisabled}
                onPress={emptyStateConfig.onPress}
            >
                {emptyStateConfig.buttonName}
            </Button>
        )}

        {/* What the action met (a refusal): Paper's error helper text, announced at once (`alert`). */}
        {emptyStateConfig.error ? (
            <HelperText type="error" visible role="alert">
                {emptyStateConfig.error}
            </HelperText>
        ) : null}
    </View>
);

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
