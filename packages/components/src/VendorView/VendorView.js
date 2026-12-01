import React from 'react';

import { Banner, Card, Text, TouchableRipple } from 'react-native-paper';

import PhotoGallery from '../PhotoGallery/PhotoGallery';
import { appTheme } from '../Theme/appTheme';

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

            <PhotoGallery photos={[photos]} showNav={false} imagekitCropMode="c-maintain_ratio" />

            <TouchableRipple
                onPress={onPressVendorOverview}
                onLayout={onLayoutTitleOffsetY ? (event) => onLayoutTitleOffsetY(event.nativeEvent.layout.y) : null}
                style={{ paddingBottom: appTheme.spacing.x2 }}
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
