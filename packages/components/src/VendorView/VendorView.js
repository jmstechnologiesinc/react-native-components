import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip, Text, TouchableRipple } from 'react-native-paper';

import { usePaneContext } from '../Layout/PaneContext';
import { localized } from '../Localization/Localization';
import PhotoGallery from '../PhotoGallery/PhotoGallery';
import ScreenWrapper from '../ScreenWrapper';
import StatusBanner from '../StatusBanner/StatusBanner';
import { useAppTheme } from '../Theme/appTheme';

/**
 * The store's header (owner, 2026-12-04): the M3 Design Kit's «Examples/Reviews» hero photo, its words under it, on
 * the pane in its own colors (owner, 2026-12-04: «texto debajo de la foto», so they read on every photo with no scrim
 * over it). Beside the window's margin (a pane that is not the whole screen) the photo takes MD3's extra-large corner
 * (28, the kit's web hero); as the whole screen it spans it edge to edge, square (the kit's mobile hero). Under it the
 * name, at the product's size, headlineSmall (owner, 2026-12-02 and 2026-12-04: not the kit's Display Medium), and the
 * address, the kit's bodySmall, then its hours now (`formattedHours`), supporting text as well (owner D4, 2026-12-11:
 * the hours chip of 2026-12-04 became text, MD3 chips being interactive). Over the photo the store's chips: an assist
 * chip, an action, its call (`onPressCall`), and before it, when the host tells it, when an order placed now arrives or
 * is ready (`formattedArrival`, plan 2026-12-08 item 36).
 *
 * `onLayoutTitleOffsetY` receives the name's distance from the view's top, so the host puts the name in its app bar
 * once the content scrolls past it (owner, 2026-12-04: the bar shows only its way back until then).
 *
 * @param {{notices?: Array<{key: string, message: string, actions?: Array<{label: string, onPress: () => void}>}>}}
 *     props `notices` the store's, each worded by the host, with what the customer can do about it
 */
const VendorView = ({
    title,
    onLayoutTitleOffsetY,
    photos,
    formattedAddress,
    formattedFulfillmentDetails,
    fulfillmentDetailsLoading = false,
    notices = [],
    onPressVendorOverview,
    formattedHours,
    formattedArrival,
    onPressCall,
}) => {
    const theme = useAppTheme();
    const { colors, spacing } = theme;
    const { fullBleed } = usePaneContext();
    const hasPhoto = photos?.filter(Boolean).length > 0;
    // Over the photo at its bottom start (the kit's header insets: 24 on the web's rounded hero, 16 on the mobile's
    // full-bleed one; owner 2026-12-04: «el chip encima de la foto»); their own container keeps them legible on any
    // photo. Not highlighted (owner, 2026-12-04: the tonal elevated ones were too bright): MD3's flat chip, Paper's
    // outlined mode on its surface color, no shadow.
    const chips = [
        // When an order placed now arrives or is ready («Llega hacia las 7:35 PM»), worded by the host; read as text.
        formattedArrival ? (
            <Chip
                key="arrival"
                mode="outlined"
                icon="timer-outline"
                accessibilityRole="text"
                testID="vendor-view-arrival"
            >
                {formattedArrival}
            </Chip>
        ) : null,
        onPressCall ? (
            <Chip key="call" mode="outlined" icon="phone" onPress={onPressCall} testID="vendor-view-call">
                {localized('global.call')}
            </Chip>
        ) : null,
    ].filter(Boolean);
    const chipInset = fullBleed ? spacing.x4 : spacing.x6;
    // A row that wraps on a narrow window, MD3's 8 between chips.
    const chipRow = (style) => <View style={[styles.chips, { gap: spacing.x2 }, style]}>{chips}</View>;

    return (
        <>
            {/* The photo is the pane's main media and heads the store on every window, as in the kit, so on a phone it
                reaches the screen's top under the bar (owner, 2026-12-04): the pane's whole width. */}
            {hasPhoto ? (
                <View style={[styles.hero, !fullBleed && { borderRadius: theme.roundness * 7 }]}>
                    <PhotoGallery
                        photos={photos}
                        showNav={false}
                        kind="store"
                        // The store's main photo, the largest in view as it opens: loaded at once and first (owner,
                        // 2026-12-04; web.dev «Optimize LCP»).
                        priority
                        accessibilityLabel={title}
                        frameStyle={styles.square}
                        styles={styles.fullBleed}
                    />
                    {chips.length > 0
                        ? chipRow([styles.overPhoto, { left: chipInset, right: chipInset, bottom: chipInset }])
                        : null}
                </View>
            ) : null}

            {/* The words on the margin ruler of the pane's other components (the banner, the filters). */}
            <TouchableRipple
                onPress={onPressVendorOverview}
                onLayout={onLayoutTitleOffsetY ? (event) => onLayoutTitleOffsetY(event.nativeEvent.layout.y) : null}
            >
                <ScreenWrapper.Section withPaddingHorizontal style={{ gap: spacing.x2 }}>
                    <View>
                        <Text variant="headlineSmall" accessibilityRole="header" style={{ color: colors.onSurface }}>
                            {title}
                        </Text>
                        {formattedAddress ? (
                            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                                {formattedAddress}
                            </Text>
                        ) : null}
                        {/* Its hours now («Abierto hasta las 10:00 PM», «Cerrado hoy · Abre el viernes…»), worded by the
                            server: the header's supporting text, as the store list's card shows them, not a chip (MD3
                            chips are interactive elements; messaging program A2, owner D4 2026-12-11). */}
                        {formattedHours ? (
                            <Text
                                variant="bodySmall"
                                style={{ color: colors.onSurfaceVariant }}
                                testID="vendor-view-hours"
                            >
                                {formattedHours}
                            </Text>
                        ) : null}
                        {/* How long and at what fee for the way of getting the order picked, worded by the host: the
                            header's subtitle as the address (the kit's Reviews header: title, subtitle, chips), not
                            under the way's button (MD3 segmented buttons: a segment holds its label text alone) nor
                            a chip (MD3 chips: interactive elements). Owner, 2026-12-09. While the host reads them
                            (`fulfillmentDetailsLoading`) the line keeps its place, empty and silent, so what is under
                            the header does not move when they arrive (owner, 2026-12-09). */}
                        {formattedFulfillmentDetails ? (
                            <Text
                                variant="bodySmall"
                                style={{ color: colors.onSurfaceVariant }}
                                testID="vendor-view-fulfillment-details"
                            >
                                {formattedFulfillmentDetails}
                            </Text>
                        ) : fulfillmentDetailsLoading ? (
                            <View
                                style={{ height: theme.fonts.bodySmall.lineHeight }}
                                aria-hidden
                                accessibilityElementsHidden
                                importantForAccessibility="no-hide-descendants"
                                testID="vendor-view-fulfillment-details-pending"
                            />
                        ) : null}
                    </View>
                    {chips.length > 0 && !hasPhoto ? chipRow() : null}
                </ScreenWrapper.Section>
            </TouchableRipple>

            {/* What keeps the store from taking an order, or limits it: MD3's card (StatusBanner), under the store's
                words (owner, 2026-12-04; it stood first since 2026-12-02), one card per notice with its own actions,
                never joined into one sentence (report 2026-12-10, piece 3 B3). A component keeps the margin ruler while
                the photo, media, takes the pane's full width (m3 layout, grids: «Rulers allow components and media to
                use different margin widths»; owner, 2026-12-02). */}
            {notices.map(({ key, message, actions }) => (
                <ScreenWrapper.Section key={key} withPaddingHorizontal>
                    <StatusBanner
                        tone={null}
                        icon="car-off"
                        message={message}
                        actions={actions}
                        testID={`vendor-view-notice-${key}`}
                    />
                </ScreenWrapper.Section>
            ))}
        </>
    );
};

const styles = StyleSheet.create({
    hero: { overflow: 'hidden' },
    overPhoto: { position: 'absolute' },
    // The chips at their own widths, from the words' start.
    chips: { flexDirection: 'row', flexWrap: 'wrap' },
    fullBleed: { paddingLeft: 0, paddingRight: 0, paddingTop: 0, paddingBottom: 0 },
    square: { borderRadius: 0 },
});

VendorView.whyDidYouRender = false;

export default VendorView;
