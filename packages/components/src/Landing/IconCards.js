import React from 'react';
import { View } from 'react-native';

import { Card, Text } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';
import { SURFACE_TONES, surfaceToneColor } from '../tones';
import { cardIcon } from './listLeading';

/**
 * Points one under the other, each a flat card at elevation 2 (owner, 2026-11-30): Paper's card without a shadow
 * (`contained`) on MD3's surface container, the colour of elevation level 2 (tones.js). Its parts are Paper's own
 * composition at their default spaces: Card.Title with the point's icon in an Avatar.Icon in its leading slot, beside
 * the title in MD3's title large (every line shown), then Card.Content with the text in body large. 8 dp between the
 * cards, MD3's most (m3.material.io/components/cards/specs «Padding between cards: 8dp max»; owner 2026-12-02).
 *
 * @param {{items: {key: string, title: string, text: string, icon: string}[], testID?: string}} props testIDs
 *     `<testID>` and `<testID>-<key>`
 */
const IconCards = ({ items, testID }) => {
    const theme = useAppTheme();
    const { spacing } = theme;
    return (
        <View style={{ gap: spacing.x2 }} testID={testID}>
            {items.map((item) => (
                <Card
                    key={item.key}
                    mode="contained"
                    style={{ backgroundColor: surfaceToneColor(theme, SURFACE_TONES.surfaceContainer) }}
                    testID={testID ? `${testID}-${item.key}` : undefined}
                >
                    <Card.Title
                        title={item.title}
                        subtitle={item.text}

                        titleVariant="titleMedium"
                        titleNumberOfLines={0}
                        left={cardIcon(item.icon)}
                    />
                </Card>
            ))}
        </View>
    );
};

export default IconCards;
