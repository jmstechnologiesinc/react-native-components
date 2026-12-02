import React from 'react';

import { Banner, MD3LightTheme, Card, Text, TouchableRipple } from '@jmstechnologiesinc/react-native-paper';

import PhotoGallery from '../PhotoGallery/PhotoGallery';

const VendorView = ({
    title,
    onLayoutTitleOffsetY,
    photos,
    formattedAddress,
    formattedHitDistance,
    formattedErrors = [],
    onPressVendorOverview,
}) => {
    return (
        <>
            <Banner visible={Boolean(formattedErrors)} elevation={1} icon={'car-off'}>
                {formattedErrors}
            </Banner>

            {/* `photos` is the store's array of photos: its first one heads the store, in a store's 16:9 frame. */}
            <PhotoGallery photos={photos} showNav={false} kind="store" />

            <TouchableRipple
                onPress={onPressVendorOverview}
                onLayout={onLayoutTitleOffsetY ? (event) => onLayoutTitleOffsetY(event.nativeEvent.layout.y) : null}
                style={{ paddingBottom: MD3LightTheme.spacing.x2 }}
            >
                <>
                    <Card.Title
                        title={title}
                        subtitle={formattedHitDistance}
                        titleVariant="headlineSmall"
                        titleNumberOfLines={0}
                    />
                    <Card.Content>
                        <Text variant="bodyMedium">{formattedAddress}</Text>
                    </Card.Content>
                </>
            </TouchableRipple>
        </>
    );
};

VendorView.whyDidYouRender = false;

export default VendorView;
