import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Card, Icon, IconButton, Text } from 'react-native-paper';

import CardCoverImage from '../CardCoverImage/CardCoverImage';
import CardTouchable from '../CardTouchable/CardTouchable';
import { accessibilityProps } from '../accessibility';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { imageKitGallerySource } from '../utils';

/**
 * The product card of Google's Android Adaptive UI Samples, Shopping (Figma «Shopping / Product Cards», node 27:47181,
 * properties Padding, Size and Rating), read from the file's properties panel (2026-12-02), every colour a scheme role:
 * - the card: radius 16 (`roundness × 4`), no fill or outline; its parts 8 apart (`spacing.x2`); `padded` 12 on every
 *   side (`spacing.x3`), else 8 below only. Selected, it is filled `surfaceContainerHigh`, as the padded card the
 *   sample's list-detail grids select (397:53118);
 * - the photo: square (160 in the component, the column's width in the grids), corner 12 (Card.Cover's
 *   `roundness × 3`), a 1 dp `outlineVariant` border inside, `secondaryContainer` until it loads (every photo's:
 *   m3.material.io's thumbnails, owner 2026-12-04, over the sample's `inverseOnSurface`); the favourite's 24 dp
 *   icon 8 from the photo's top and trailing edges, in `outline`;
 * - the name `titleMedium`, the price `bodyLarge` (`size` L) or `bodyMedium` (S), both `onSurface`, nothing between
 *   them; the rating under them: five 16 dp stars and the count in `labelMedium`, both `onSurface`, 4 apart.
 *
 * Built on Paper's `Card` (contained, its fill the sample's) and `CardCoverImage` (its blurred placeholder while the
 * photo loads). A product without a photo keeps the photo's frame and colour, so a row of cards lines up. Paper's
 * `Card` draws no hover, focus, pressed or disabled state: the card's content is pressed through CardTouchable (Paper's
 * TouchableRipple, MD3's state layer, and the disabled opacity).
 *
 * @param {{title: string, photo?: string|object, photoWidth?: number, formattedPrice?: string, supportingText?: string,
 *     rating?: {value: number, count?: string}, favorite?: {selected: boolean, onPress: () => void},
 *     cartQuantity?: number, padded?: boolean, size?: 'L'|'S', selected?: boolean, disabled?: boolean, onPress?: () => void,
 *     testID?: string}} props `photo` the product's first photo (`{ path, kind, … }` or a path); `photoWidth` the
 *     photo's width in dp (the card's column less its padding), the width it is fetched at; `supportingText` a line
 *     under the price (out of stock, a quantity); `rating` and `favorite` only where a host has them: Daxir has no
 *     product ratings or favourites, so they are the sample's optional parts, not business features added here;
 *     `cartQuantity` the product's units in the cart, Paper's `Badge` on the photo's top leading corner 8 from its edges
 *     (the sample has no place for it, owner 2026-12-03), coloured as the list row's badge (List.MetaBadged)
 */
const ProductListCard = ({
    title,
    photo,
    photoWidth,
    formattedPrice,
    supportingText,
    rating,
    favorite,
    cartQuantity,
    padded = false,
    size = 'L',
    selected = false,
    disabled = false,
    onPress,
    testID = 'product-card',
}) => {
    const { colors, spacing, roundness } = useAppTheme();
    const card = {
        backgroundColor: selected ? colors.surfaceContainerHigh : 'transparent',
        borderRadius: roundness * 4,
    };
    const content = { gap: spacing.x2, ...(padded ? { padding: spacing.x3 } : { paddingBottom: spacing.x2 }) };
    const frame = { backgroundColor: colors.secondaryContainer, borderColor: colors.outlineVariant };

    return (
        <Card mode="contained" style={card}>
            <CardTouchable
                onPress={onPress}
                disabled={disabled}
                selected={selected}
                label={title}
                radius={card.borderRadius}
                contentStyle={content}
                testID={testID}
            >
                <View>
                    <CardCoverImage
                        source={
                            photo && photoWidth ? imageKitGallerySource(photo, photoWidth, 'product', 1) : undefined
                        }
                        style={[styles.photo, frame]}
                        testID={`${testID}-photo`}
                    />
                    {favorite ? (
                        <IconButton
                            icon={favorite.selected ? 'heart' : 'heart-outline'}
                            iconColor={colors.outline}
                            selected={favorite.selected}
                            onPress={favorite.onPress}
                            accessibilityLabel={localized('global.favorite')}
                            style={styles.favorite}
                            testID={`${testID}-favorite`}
                        />
                    ) : null}
                    {cartQuantity ? (
                        <Badge
                            style={[
                                styles.cartQuantity,
                                { top: spacing.x2, start: spacing.x2, backgroundColor: colors.onSurfaceVariant },
                            ]}
                            testID={`${testID}-cart-quantity`}
                        >
                            {cartQuantity}
                        </Badge>
                    ) : null}
                </View>
                <View>
                    <Text variant="titleMedium" style={{ color: colors.onSurface }}>
                        {title}
                    </Text>
                    {formattedPrice ? (
                        <Text variant={size === 'S' ? 'bodyMedium' : 'bodyLarge'} style={{ color: colors.onSurface }}>
                            {formattedPrice}
                        </Text>
                    ) : null}
                    {supportingText ? (
                        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                            {supportingText}
                        </Text>
                    ) : null}
                    {rating ? (
                        <ProductRating
                            {...rating}
                            color={colors.onSurface}
                            gap={spacing.x1}
                            testID={`${testID}-rating`}
                        />
                    ) : null}
                </View>
            </CardTouchable>
        </Card>
    );
};

const STARS = [1, 2, 3, 4, 5];

// The sample's star, in dp (Figma 27:47181 «star_filled», 16 × 16).
const STAR_SIZE = 16;

// Paper's MaterialCommunityIcons names for a full, a half and an empty star.
const starIcon = (value, star) => {
    if (value >= star) return 'star';
    if (value >= star - 0.5) return 'star-half-full';
    return 'star-outline';
};

/** The sample's rating row: five stars and the count, read as one sentence. */
const ProductRating = ({ value, count, color, gap, testID }) => (
    <View
        style={[styles.rating, { gap }]}
        testID={testID}
        {...accessibilityProps({
            role: 'text',
            label: localized('global.ratingOf', { rating: value, count: count ?? 0 }),
        })}
    >
        <View style={styles.stars}>
            {STARS.map((star) => (
                <Icon key={star} source={starIcon(value, star)} size={STAR_SIZE} color={color} />
            ))}
        </View>
        {count !== undefined ? (
            <Text variant="labelMedium" style={{ color }}>
                {count}
            </Text>
        ) : null}
    </View>
);

const styles = StyleSheet.create({
    // The sample's 1 dp border, inside the photo's frame.
    photo: {
        aspectRatio: 1,
        borderWidth: 1,
    },
    // Paper's 40 dp IconButton pads its 24 dp icon by 8, so at the photo's corner the icon stands 8 from both edges.
    cartQuantity: {
        position: 'absolute',
    },
    favorite: {
        position: 'absolute',
        top: 0,
        end: 0,
        margin: 0,
    },
    rating: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    stars: {
        flexDirection: 'row',
    },
});

export default ProductListCard;
