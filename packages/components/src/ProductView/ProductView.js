import React, { useRef } from 'react';

import { StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import PhotoGallery from '../PhotoGallery/PhotoGallery';
import { localized } from '../Localization/Localization';
import StatusBanner from '../StatusBanner/StatusBanner';
import { useAppTheme } from '../Theme/appTheme';
import { STATUS_TONES, TONE_ICONS } from '../tones';
import { useSideInset } from '../Layout/LayoutContext';

/**
 * A product's preview (owner, 2026-12-02): the Figma Shopping / Product Preview Panel (file AjgHQJpi1dmb8MQUorCa4m,
 * nodes 279:19344–279:19364), in the app's theme. Its content keeps the system's side inset (`useSideInset`: the
 * window's margin as a whole screen, the pane's own 16 in a pane with a color of its own; owner, 2026-12-04, as the
 * pane's other content); its gallery is a card of the
 * product's 3:2 shape (utils galleryAspectRatio: owner, 2026-12-04, its menu card's shape, so the photo shows uncut;
 * no MD3 or Android source sets a product photo's shape),
 * MD3's large corner (16), a 1 dp `outlineVariant` border, the photo cropped to it, and over it its actions 16 in from its edges, the close at the
 * trailing end (no fullscreen action: owner). The title and the price read in `headlineSmall` (owner: the store's
 * title size, not Figma's headlineMedium) 2 apart, the description
 * in `bodyLarge`, all `onSurface`. Between the parts, 16 (Figma's 18 is off MD3's 4 dp grid).
 *
 * `refusal` is why the server will not sell it now («Available from 6:00 PM»), worded by the server; it heads the
 * product's one banner (messaging program C4: one banner per pane, the most important first). `refusalActions` are
 * what the person can do about it («Change address» when the store does not deliver there; daxir-qa #363), as
 * StatusBanner's `actions`, drawn only with a refusal.
 *
 * `stockText` is how many are left («Only 3 left»), worded by the server from the store's count (`availability.
 * stockText`) where the store shows its stock (daxir-qa #359): the reason the quantity stops where it does. It is the
 * banner's last line, and is not a reason to try again later; without it nothing is said.
 *
 * `onClose` closes the preview (shown only when the host passes it: a preview beside the list, whose app bar is not
 * there to go back with). A product without photos draws no gallery; its close stands alone at the trailing end.
 *
 * `onLayoutTitleOffsetY` receives the title's distance from the view's top, as VendorView reports its own: the host
 * puts the title in its app bar once the content scrolls past it (owner, 2026-12-04).
 */
const ProductView = ({
    title,
    photos,
    description,
    formattedPrice,
    isOutofStock,
    fulfillmentMethodErrorMessage,
    refusal,
    refusalActions,
    stockText,
    onClose,
    onLayoutTitleOffsetY,
}) => {
    const { colors, roundness, spacing } = useAppTheme();
    // The system's one side inset, as the pane's other content (a ScreenWrapper container's, a Body's).
    const margin = useSideInset();
    // A layout's position is its parent's: the title's sits in the content, which sits under the banner, if any.
    const offsets = useRef({ content: 0, title: undefined });
    const reportTitleOffsetY = () => {
        const { content, title: titleY } = offsets.current;
        if (titleY !== undefined) onLayoutTitleOffsetY(content + titleY);
    };
    const onLayoutContent = onLayoutTitleOffsetY
        ? (event) => {
              offsets.current.content = event.nativeEvent.layout.y;
              reportTitleOffsetY();
          }
        : undefined;
    const onLayoutTitle = onLayoutTitleOffsetY
        ? (event) => {
              offsets.current.title = event.nativeEvent.layout.y;
              reportTitleOffsetY();
          }
        : undefined;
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
            <View style={{ paddingHorizontal: margin, gap: spacing.x4 }} onLayout={onLayoutContent}>
                {/* The product's one standing message, the app's one banner piece (StatusBanner, MD3's card) in the
                    content's margins, as the screen's menu-closed message (messaging program C4, fault 7). */}
                {/* One banner for the pane (C4): why the server will not sell it now first (`refusal`, as it words
                    it), then what else keeps it from the cart, then how many are left. */}
                {refusal || message.length > 0 || stockText ? (
                    <StatusBanner
                        tone={null}
                        icon={TONE_ICONS[STATUS_TONES.neutral]}
                        message={[
                            refusal,
                            message.length > 0 ? `${message.join(', ')} ${localized('global.tryAgainLater')}` : null,
                            stockText,
                        ]
                            .filter(Boolean)
                            .join('\n')}
                        actions={refusal && refusalActions ? refusalActions : undefined}
                        testID="product-view-unavailable"
                    />
                ) : null}
                {hasPhotos ? (
                    <PhotoGallery
                        photos={photos}
                        kind="product"
                        accessibilityLabel={title}
                        frameStyle={{
                            borderRadius: roundness * 4,
                            borderWidth: 1,
                            borderColor: colors.outlineVariant,
                        }}
                        actions={actions}
                        styles={styles.galleryInContent}
                    />
                ) : (
                    actions
                )}

                {/* Title and price small, the store's title size (owner, 2026-12-02). */}
                <View style={{ gap: spacing.x1 / 2 }} onLayout={onLayoutTitle}>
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
