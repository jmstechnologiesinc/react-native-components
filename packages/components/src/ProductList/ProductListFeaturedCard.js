import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, Chip, Text } from 'react-native-paper';

import CardTouchable from '../CardTouchable/CardTouchable';
import { useAppTheme } from '../Theme/appTheme';

/**
 * The featured product card of Google's Android Adaptive UI Samples, Shopping (Figma «Featured Product Cards», node
 * 157:20871, property Size), read from the file's properties panel (2026-12-02), every colour a scheme role:
 * - the card: 269 × 201 (Small) and 379 × 284 (Large), 4:3 in both; corner 12, a 1 dp `outlineVariant` border,
 *   filled `inverseOnSurface`; padding 12 (Small) or 16 (Large), its parts 16 apart;
 * - the title `titleMedium` (Small) or `titleLarge` (Large), the price line `bodySmall` (Small) or `bodyMedium` at
 *   weight 500 (Large, «body/medium-emphasized»), 2 apart, `onSurface`;
 * - an outlined assist chip at the bottom.
 *
 * Paper's outlined `Card` (its corner 12) with the sample's fill and border role (Paper outlines a card in `outline`),
 * and Paper's outlined `Chip` at its defaults: the sample paints the chip's label `primary`, MD3's assist chip
 * label is `onSurface` (m3.material.io/components/chips/specs), so MD3's stands (listed deviation). The card keeps its
 * 4:3 shape at any width; its width is its column's. Pressed through CardTouchable (MD3's state layer, which Paper's
 * `Card` does not draw).
 *
 * @param {{title: string, supportingText?: string, actionLabel?: string, onAction?: () => void, onPress?: () => void,
 *     size?: 'small'|'large', testID?: string}} props `supportingText` the price line («From $12.00»)
 */
const ProductListFeaturedCard = ({ title, supportingText, actionLabel, onAction, onPress, size = 'small', testID }) => {
    const { colors, spacing, roundness } = useAppTheme();
    const large = size === 'large';
    const card = {
        aspectRatio: FEATURED_ASPECT_RATIO,
        backgroundColor: colors.inverseOnSurface,
        borderColor: colors.outlineVariant,
    };
    const content = {
        justifyContent: 'space-between',
        gap: spacing.x4,
        padding: large ? spacing.x4 : spacing.x3,
    };

    return (
        <Card mode="outlined" style={card} contentStyle={styles.fill}>
            <CardTouchable
                onPress={onPress}
                label={title}
                radius={roundness * 3}
                fill
                contentStyle={content}
                testID={testID}
            >
                <View style={large ? styles.largeInfo : null}>
                    <Text variant={large ? 'titleLarge' : 'titleMedium'} style={{ color: colors.onSurface }}>
                        {title}
                    </Text>
                    {supportingText ? (
                        <Text
                            variant={large ? 'bodyMedium' : 'bodySmall'}
                            style={[{ color: colors.onSurface }, large ? EMPHASIZED : null]}
                        >
                            {supportingText}
                        </Text>
                    ) : null}
                </View>
                {actionLabel ? (
                    <View style={styles.action}>
                        <Chip mode="outlined" onPress={onAction}>
                            {actionLabel}
                        </Chip>
                    </View>
                ) : null}
            </CardTouchable>
        </Card>
    );
};

// The sample's frames, 269 × 201 and 379 × 284, are both 4:3 to the nearest dp.
const FEATURED_ASPECT_RATIO = 4 / 3;

const styles = StyleSheet.create({
    // The card's content fills its fixed shape, so the whole card is pressed (CardTouchable `fill`).
    fill: {
        flex: 1,
    },
    // The sample's 2 dp between the large card's title and price (Figma 158:16794); no theme token is that small.
    largeInfo: {
        gap: 2,
    },
    // The chip keeps its own width at the card's leading edge.
    action: {
        alignItems: 'flex-start',
    },
});

// MD3's emphasized body type: the body style at weight 500 (the sample's «body/medium-emphasized»).
const EMPHASIZED = { fontWeight: '500' };

export default ProductListFeaturedCard;
