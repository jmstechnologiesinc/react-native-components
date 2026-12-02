import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { Card, TouchableRipple } from 'react-native-paper';
import { MATERIAL_ICONS, getMainPhoto } from '@jmstechnologiesinc/commons';

import { listAvatar } from '../Landing/listLeading';
import * as JMSList from '../List/List';
import PhotoGallery from '../PhotoGallery/PhotoGallery';
import ScreenWrapper from '../ScreenWrapper';
import StatusBanner from '../StatusBanner/StatusBanner';
import { appTheme, useAppTheme } from '../Theme/appTheme';
import { ASPECT_RATIO } from '../utils';


const VendorView = ({
    title,
    onLayoutTitleOffsetY,
    photos,
    formattedAddress,
    formattedHitDistance,
    formattedErrors = [],
    onPressVendorOverview,
}) => {
    const theme = useAppTheme();
    // The location as the list item's leading avatar (owner, 2026-12-02): the library's MD3 list avatar (listLeading).
    const renderAddressAvatar = useMemo(() => listAvatar(MATERIAL_ICONS.location, theme), [theme]);
    return (
        <>
            {/* What keeps the store from taking an order: MD3's card (StatusBanner), first. A component keeps the margin
                ruler while the photo, media, takes the pane's full width (m3 layout, grids: «Rulers allow components
                and media to use different margin widths»; owner, 2026-12-02). */}
            {formattedErrors?.length > 0 ? (
                <ScreenWrapper.Section withPaddingHorizontal>
                    <StatusBanner tone={null} icon="car-off" message={formattedErrors} />
                </ScreenWrapper.Section>
            ) : null}

            {/* The store's photo is its pane's main media (m3 supporting pane example): the pane's whole width, no
                corners of its own, the content following under it (owner, 2026-12-02). Its main photo alone, as on
                its card (VendorListItem). */}
            <PhotoGallery
                photos={[getMainPhoto(photos)]}
                showNav={false}
                aspectRatio={ASPECT_RATIO.store}
                accessibilityLabel={title}
                frameStyle={styles.fullBleedFrame}
                styles={styles.fullBleed}
            />

            <TouchableRipple
                onPress={onPressVendorOverview}
                onLayout={onLayoutTitleOffsetY ? (event) => onLayoutTitleOffsetY(event.nativeEvent.layout.y) : null}
                style={{ paddingBottom: appTheme.spacing.x2 }}
            >
                <>
                    <Card.Title
                        title={title}
                        // The store's title at the product's size (owner, 2026-12-02: small, the same for both).
                        titleVariant="headlineSmall"
                        titleNumberOfLines={0}
                    />
                    {/* One MD3 two-line list item (owner, 2026-12-02): its leading location icon, the address as the
                        headline, the distance as its supporting text (ListTokens: onSurface, onSurfaceVariant). */}
                    {formattedAddress ? (
                        <JMSList.Item
                            title={formattedAddress}
                            titleNumberOfLines={0}
                            description={formattedHitDistance}
                            left={renderAddressAvatar}
                        />
                    ) : null}
                </>
            </TouchableRipple>
        </>
    );
};

const styles = StyleSheet.create({
    fullBleed: { paddingLeft: 0, paddingRight: 0, paddingTop: 0, paddingBottom: 0 },
    fullBleedFrame: { borderRadius: 0 },
});

VendorView.whyDidYouRender = false;

export default VendorView;
