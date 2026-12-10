import React from 'react';

import { StyleSheet, View } from 'react-native';

import { Text } from 'react-native-paper';

import PhotoGalleryMainImage from '../PhotoGallery/PhotoGalleryMainImage';
import { useListContentStyle } from '../List/listInsets';
import { IMAGE_SIZE, imageKitGallerySource } from '../utils';
import { appTheme, useAppTheme } from '../Theme/appTheme';

const IMAGE = IMAGE_SIZE.detailHeaderImageCompact;

/**
 * A store's header over what is ordered from it: the cart, the order's review and the order (owner, 2026-12-04: «apply
 * the same vendor header as the cart … reuse the component»).
 *
 * The Material 3 Design Kit's mobile detail header («Examples/Detailed view-Mobile», Header; owner, 2026-12-04, «do it
 * according to figma»), at every window size (owner, 2026-12-04: «136 dp everywhere»): the 136 dp image (corner
 * Extra-large 28 dp) and, 24 dp beside it, only the store's name (headline small, on surface; owner, 2026-12-04: «solo
 * deja el nombre de la tienda junto a la imagen»).
 *
 * It sits with the store's items as their list group's first block, so it takes that group's spacing
 * (useListContentStyle: a list item's 8 dp above and below, the kit header's 8 dp, and the group title's side inset),
 * and its image lines up with the group's title and rows (owner, 2026-12-04: «it should use the spaces of the system»).
 *
 * The photo is square, cut around its subject and fetched at the size it is drawn at, with its blurred placeholder
 * until it loads; a store without one shows its name alone.
 *
 * @param {{title: string, photo?: object, testID?: string}} props `photo` the store's main photo (getMainPhoto)
 */
const StoreHeader = ({ title, photo, testID }) => {
    const theme = useAppTheme();
    const contentStyle = useListContentStyle();
    const photoSource = photo ? imageKitGallerySource(photo, IMAGE, 'store', 1) : undefined;

    return (
        <View style={[contentStyle, styles.header]} testID={testID}>
            {photoSource ? (
                <PhotoGalleryMainImage
                    uri={photoSource.uri}
                    lqipUri={photoSource.lqipUri}
                    imageKit={photoSource.imageKit}
                    style={styles.image}
                    accessibilityLabel={title}
                />
            ) : null}
            <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.onSurface }]}>
                {title}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    // The kit's header: a row aligned to the top, 24 dp between the image and the texts.
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: appTheme.spacing.x6 },
    image: { width: IMAGE, height: IMAGE, borderRadius: appTheme.roundness * 7, overflow: 'hidden' },
    title: { flex: 1, minWidth: 0 },
});

export default StoreHeader;
