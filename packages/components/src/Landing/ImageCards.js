import React from 'react';
import { StyleSheet } from 'react-native';

import { Card, Text } from 'react-native-paper';

import { Feed } from '../Layout';
import CardCoverImage from '../CardCoverImage/CardCoverImage';
import { CARD_MEDIA_ASPECT_RATIO, useLandingLayout } from './landingLayout';

/**
 * Informational image cards as Layout's MD3 feed; `compact` ones keep readable at two thirds of a fixed pane, so four
 * stand in a row on a desktop. Each card is Paper's card without a shadow on the landing's flat surface at elevation 1
 * (`cardColor`), the picture in its 2:1 frame (`CARD_MEDIA_ASPECT_RATIO`), then Paper's own parts at their default
 * spaces (owner, 2026-11-30: Paper's defaults, as the platform cards): Card.Title with the title in MD3's headline small
 * (every line shown), Card.Content with the text in body large.
 *
 * @param {{items: {key: string, title: string, text: string, cover?: {uri: string, lqipUri?: string}}[],
 *     compact?: boolean, testID?: string}} props
 */
const ImageCards = ({ items, compact, testID }) => {
    const layout = useLandingLayout();
    return (
        // The feed's own gap between cards (MD3: 8 dp at most, Feed).
        <Feed minWidth={compact ? (layout.fixedPane * 2) / 3 : undefined} testID={testID}>
            {items.map((item) => (
                // Each card fills its cell, so a row's cards end together (as SectionCard and VendorListItem size
                // theirs).
                <Card key={item.key} mode="contained" style={[styles.fill, { backgroundColor: layout.cardColor }]}>
                    {item.cover ? <CardCoverImage source={item.cover} style={styles.cover} /> : null}
                    <Card.Title title={item.title} titleVariant="headlineSmall" titleNumberOfLines={0} />
                    <Card.Content>
                        <Text variant="bodyLarge">{item.text}</Text>
                    </Card.Content>
                </Card>
            ))}
        </Feed>
    );
};

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
    cover: {
        aspectRatio: CARD_MEDIA_ASPECT_RATIO,
    },
});

export default ImageCards;
