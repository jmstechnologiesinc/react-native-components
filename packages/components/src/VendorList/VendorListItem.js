import React from 'react';

import { Card, Text, MD3LightTheme } from '@jmstechnologiesinc/react-native-paper';

import { VENDOR_INDUSTRIES_MAPPING } from '@jmstechnologiesinc/vendor';
import { interpunct, getMainPhoto } from '@jmstechnologiesinc/commons';
import { imageKitCard, imageKitCardLqip } from '../utils';
import { localized } from '../Localization/Localization';

/**
 * One vendor's card in the feed (VendorList): `width` is its column's, which ImageKit sizes the photo to; `style` is
 * the list's layout for it (its side margins in a single column).
 */
const VendorListItem = ({ item, width, style, onPress }) => {
    // The card shows the store's first photo; passing the whole array built one broken URL from two or more photos.
    const mainPhoto = getMainPhoto(item.photos);

    return (
        <Card style={[{ marginVertical: MD3LightTheme.spacing.x1, width }, style]} onPress={() => onPress(item)}>
            <Card.Cover
                source={{
                    lqipUri: imageKitCardLqip(mainPhoto, width),
                    uri: imageKitCard(mainPhoto, width),
                }}
            />

            <Card.Title
                title={item.title}
                subtitle={interpunct([localized(item.formattedFulfillmentMethod), item.formattedHitDistance])}
                titleVariant="headlineSmall"
                subtitleVariant="bodyLarge"
            />
            {item.industries?.length > 0 ? (
                <Card.Content>
                    <Text variant="bodyMedium">
                        {interpunct(
                            item?.industries.map((industry) => localized(VENDOR_INDUSTRIES_MAPPING[industry].title))
                        )}
                    </Text>
                </Card.Content>
            ) : null}
        </Card>
    );
};

export default VendorListItem;
