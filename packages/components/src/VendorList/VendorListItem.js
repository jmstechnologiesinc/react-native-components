import React from 'react';
import { StyleSheet } from 'react-native';

import { Card } from 'react-native-paper';

import { interpunct, getMainPhoto } from '@jmstechnologiesinc/commons';
import { imageKitGallerySource } from '../utils';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import CardCoverImage from '../CardCoverImage/CardCoverImage';
import { CARD_MEDIA_ASPECT_RATIO } from '../Landing/landingLayout';

/**
 * One vendor's card in the feed (VendorList), as wide as its cell: `photoWidth` is the width its photo is fetched at
 * (without it the cover keeps its shape and surface, and nothing is fetched); `style` is the list's layout for it (its
 * side margins in a single column).
 *
 * The same card as staging's landing image cards (owner, 2026-12-02; Landing/ImageCards in RNC 0.9.6): Paper's card
 * without a shadow (`contained`) on the elevation-1 surface, the photo in a 2:1 frame, the name in MD3's headline small
 * (every line shown) and its subhead under it, Paper's own parts at their default spaces.
 */
const VendorListItem = ({ item, photoWidth, style, onPress }) => {
    const theme = useAppTheme();
    // The card shows the store's first photo; passing the whole array built one broken URL from two or more photos.
    // The cover of a store with no photo is the card's own surface.
    const mainPhoto = getMainPhoto(item.photos);
    // No margin of its own: the feed spaces its cards (VendorList, the feed's gap).
    const cardTheme = { backgroundColor: theme.colors.elevation.level1 };

    return (
        <Card mode="contained" style={[cardTheme, style]} onPress={() => onPress(item)}>
            <CardCoverImage
                source={
                    photoWidth
                        ? imageKitGallerySource(mainPhoto, photoWidth, 'store', CARD_MEDIA_ASPECT_RATIO)
                        : undefined
                }
                style={styles.cover}
            />
            {/* MD3 card anatomy (m3 cards guidelines): the name is the headline, how it serves and how far is the
                subhead («a tagged location»), right under it in Paper's own header (Card.Title `subtitle`, its default
                spaces and variant). No supporting text: the industries are the list's chips above (owner, 2026-12-04). */}
            <Card.Title
                title={item.title}
                titleVariant="headlineSmall"
                titleNumberOfLines={0}
                subtitle={interpunct([localized(item.formattedFulfillmentMethod), item.formattedHitDistance])}
            />
        </Card>
    );
};

const styles = StyleSheet.create({
    cover: {
        aspectRatio: CARD_MEDIA_ASPECT_RATIO,
    },
});

export default VendorListItem;
