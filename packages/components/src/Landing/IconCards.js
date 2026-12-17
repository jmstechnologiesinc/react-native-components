import React from 'react';
import { View } from 'react-native';

import { Card } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';
import { useLandingLayout } from './landingLayout';
import { cardIcon } from './listLeading';

/**
 * Points one under the other, each a flat card on the landing's card surface (`cardColor`, elevation 1), the same as
 * ImageCards' and PromoCards' (owner, 2026-12-16): Paper's card without a shadow (`contained`). Each is Paper's
 * Card.Title: the point's icon in an Avatar.Icon in its leading slot, beside the title in MD3's title medium and the
 * text as its subtitle, every line of both shown, with MD3's 16 dp card padding above and below (Card.Title has none).
 * 8 dp between the cards, MD3's most (m3.material.io/components/cards/specs «Padding between cards: 8dp max»; owner
 * 2026-12-02).
 *
 * @param {{items: {key: string, title: string, text: string, icon: string}[], testID?: string}} props testIDs
 *     `<testID>` and `<testID>-<key>`
 */
const IconCards = ({ items, testID }) => {
    const theme = useAppTheme();
    const { spacing } = theme;
    const layout = useLandingLayout();
    return (
        <View style={{ gap: spacing.x2 }} testID={testID}>
            {items.map((item) => (
                <Card
                    key={item.key}
                    mode="contained"
                    style={{ backgroundColor: layout.cardColor }}
                    testID={testID ? `${testID}-${item.key}` : undefined}
                >
                    <Card.Title
                        title={item.title}
                        subtitle={item.text}
                        titleVariant="titleMedium"
                        titleNumberOfLines={0}
                        subtitleNumberOfLines={0}
                        left={cardIcon(item.icon)}
                        style={{ paddingVertical: spacing.x4 }}
                    />
                </Card>
            ))}
        </View>
    );
};

export default IconCards;
