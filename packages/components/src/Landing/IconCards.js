import React from 'react';
import { View } from 'react-native';

import { Card } from 'react-native-paper';

import { isWeb } from '../accessibility';
import { localized } from '../Localization/Localization';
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
 * `ordered` (owner 2026-12-19, daxir-qa #396): the points are steps, read aloud as StepList reads its own: a list, each
 * card one element read «Step n of m, title, text» (`global.stepOf`). They look the same.
 *
 * @param {{items: {key: string, title: string, text: string, icon: string}[], ordered?: boolean, testID?: string}}
 *     props testIDs `<testID>` and `<testID>-<key>`
 */
const IconCards = ({ items, ordered = false, testID }) => {
    const theme = useAppTheme();
    const { spacing } = theme;
    const layout = useLandingLayout();
    return (
        <View style={{ gap: spacing.x2 }} accessibilityRole={ordered ? 'list' : undefined} testID={testID}>
            {items.map((item, index) => {
                const card = (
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
                );
                // A step is one element for assistive technology, named as StepList names its rows; on the web it is
                // the list's item (native has no list item role).
                return ordered ? (
                    <View
                        key={item.key}
                        accessible
                        accessibilityLabel={[
                            localized('global.stepOf', { step: index + 1, count: items.length }),
                            item.title,
                            item.text,
                        ].join(', ')}
                        {...(isWeb() && { role: 'listitem' })}
                        testID={testID ? `${testID}-${item.key}-step` : undefined}
                    >
                        {card}
                    </View>
                ) : (
                    card
                );
            })}
        </View>
    );
};

export default IconCards;
