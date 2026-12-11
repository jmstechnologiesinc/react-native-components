import React from 'react';
import { StyleSheet } from 'react-native';

import { Card, Text } from 'react-native-paper';

import { Feed, useFeedColumns } from '../Layout';
import CardCoverImage from '../CardCoverImage/CardCoverImage';
import { useAppTheme } from '../Theme/appTheme';
import { coverSource } from './coverSource';
import { CARD_MEDIA_ASPECT_RATIO, useLandingLayout } from './landingLayout';

/**
 * Informational image cards as Layout's MD3 feed, never more columns than cards (as PromoCards), so they share the
 * page's whole row, nor more than `maxColumns`; `compact` ones keep readable at two thirds of a fixed pane, so four
 * stand in a row on a desktop. Each card is Paper's card without a shadow on the landing's flat surface at elevation 1
 * (`cardColor`), the picture in its 2:1 frame (`CARD_MEDIA_ASPECT_RATIO`), then Paper's Card.Content with the title in
 * MD3's headline small (every line shown) and the text in body large, composed as Material's own media card (owner,
 * 2026-12-10; material-components-android docs/components/Card.md): 16 dp around its words, 8 dp under the title.
 * Card.Title has a fixed height and no space above and below, so its title sat 9 dp under the picture.
 *
 * @param {{items: {key: string, title: string, text: string,
 *     cover?: {path: string} | {uri: string, lqipUri?: string}}[], compact?: boolean, maxColumns?: number, testID?: string}} props
 */
const ImageCards = ({ items, compact, maxColumns = items.length, testID }) => {
    const { spacing } = useAppTheme();
    const layout = useLandingLayout();
    const columns = { minWidth: compact ? (layout.fixedPane * 2) / 3 : undefined, maxColumns };
    const { itemWidth } = useFeedColumns(0, columns);
    return (
        // The feed's own gap between cards (MD3: 8 dp at most, Feed).
        <Feed {...columns} testID={testID}>
            {items.map((item) => (
                // Each card fills its cell, so a row's cards end together (as SectionCard and VendorListItem size
                // theirs).
                <Card key={item.key} mode="contained" style={[styles.fill, { backgroundColor: layout.cardColor }]}>
                    {item.cover ? (
                        <CardCoverImage source={coverSource(item.cover, itemWidth)} style={styles.cover} />
                    ) : null}
                    <Card.Content style={{ paddingVertical: spacing.x4, gap: spacing.x2 }}>
                        <Text variant="headlineSmall">{item.title}</Text>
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
