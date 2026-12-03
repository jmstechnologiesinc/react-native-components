import React from 'react';

import { StyleSheet, View } from 'react-native';
import { Banner, IconButton, Text } from 'react-native-paper';

import PhotoGallery from '../PhotoGallery/PhotoGallery';
import { localized } from '../Localization/Localization';
import { appTheme, useAppTheme } from '../Theme/appTheme';
import { usePaneMetrics } from '../Layout/metrics';

/**
 * A product's preview (owner, 2026-12-02): the Figma Shopping / Product Preview Panel (file AjgHQJpi1dmb8MQUorCa4m,
 * nodes 279:19344–279:19364), in the app's theme. Its content keeps MD3's margin from the sides (the pane metrics':
 * 16 compact, 24 from medium up; owner, 2026-12-02: MD3 spacing); its gallery is a card of the
 * product's 4:3 shape (utils galleryAspectRatio: owner, 2026-12-02, the panel's 372 × 280 in Google's Android Adaptive
 * UI Samples; no MD3 or Android source sets a product photo's shape),
 * MD3's large corner (16), a 1 dp `outlineVariant` border on
 * `surfaceContainerHigh`, the photo cropped to it, and over it its actions 16 in from its edges, the close at the
 * trailing end (no fullscreen action: owner). The title and the price read in `headlineSmall` (owner: the store's
 * title size, not Figma's headlineMedium) 2 apart, the description
 * in `bodyLarge`, all `onSurface`. Between the parts, 16 (Figma's 18 is off MD3's 4 dp grid).
 *
 * `onClose` closes the preview (shown only when the host passes it: a preview beside the list, whose app bar is not
 * there to go back with). A product without photos draws no gallery; its close stands alone at the trailing end.
 */
const ProductView = ({
    title,
    photos,
    description,
    formattedPrice,
    isOutofStock,
    fulfillmentMethodErrorMessage,
    onClose,
}) => {
    const { colors, roundness, spacing } = useAppTheme();
    // MD3's margin (16 compact, 24 from medium up), as the pane's other content.
    const { margin } = usePaneMetrics();
    const message = [];

    if (isOutofStock) {
        message.push(localized('itemOutOfStock'));
    }

    if (fulfillmentMethodErrorMessage) {
        message.push(fulfillmentMethodErrorMessage);
    }

    const hasPhotos = photos?.length > 0;
    const close = onClose ? (
        <IconButton
            icon="close"
            accessibilityLabel={localized('global.close')}
            onPress={onClose}
            style={styles.action}
            testID="product-view-close"
        />
    ) : null;
    const actions = close ? (
        <View style={[styles.actions, hasPhotos && { padding: spacing.x4 }]}>{close}</View>
    ) : null;
    const text = { color: colors.onSurface };

    return (
        <>
            {message.length > 0 ? (
                <Banner visible={true} actions={[]} elevation={1} style={{ marginBottom: appTheme.spacing.x2 }}>
                    {message.join(', ')} {localized('global.tryAgainLater')}
                </Banner>
            ) : null}

            <View style={{ paddingHorizontal: margin, gap: spacing.x4 }}>
                {hasPhotos ? (
                    <PhotoGallery
                        photos={photos}
                        kind="product"
                        accessibilityLabel={title}
                        frameStyle={{
                            borderRadius: roundness * 4,
                            borderWidth: 1,
                            borderColor: colors.outlineVariant,
                            backgroundColor: colors.surfaceContainerHigh,
                        }}
                        actions={actions}
                        styles={styles.galleryInContent}
                    />
                ) : (
                    actions
                )}

                {/* Title and price small, the store's title size (owner, 2026-12-02). */}
                <View style={{ gap: spacing.x1 / 2 }}>
                    <Text variant="headlineSmall" accessibilityRole="header" style={text}>
                        {title}
                    </Text>
                    {formattedPrice ? (
                        <Text variant="headlineSmall" style={text}>
                            {formattedPrice}
                        </Text>
                    ) : null}
                </View>

                {description ? (
                    <Text variant="bodyLarge" style={text}>
                        {description}
                    </Text>
                ) : null}
            </View>
        </>
    );
};

const styles = StyleSheet.create({
    // Figma's image actions row: space-between, centered; the trailing close alone without the fullscreen.
    actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
    action: { margin: 0 },
    // The content's own 24 holds the gallery: none of the gallery container's own inset.
    galleryInContent: { paddingLeft: 0, paddingRight: 0, paddingTop: 0, paddingBottom: 0 },
});

export default ProductView;
