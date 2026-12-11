import React from 'react';
import { StyleSheet } from 'react-native';

import { Button, Card, Text } from 'react-native-paper';

import { Feed, useFeedColumns } from '../Layout';
import CardCoverImage from '../CardCoverImage/CardCoverImage';
import { useAppTheme } from '../Theme/appTheme';
import { coverSource } from './coverSource';
import { CARD_MEDIA_ASPECT_RATIO, useLandingLayout } from './landingLayout';
import { cardIcon } from './listLeading';

/**
 * A photograph's card with its action: cover; Paper's card header (Card.Title, as IconCards) with the role's icon in an
 * Avatar.Icon, the title at its card size and the subtitle, every line shown; the description under it;
 * filled button (owner, 2026-11-30); as Layout's MD3 feed, never more columns than cards, so the cards share the
 * page's whole row (owner, 2026-11-30). Each is a flat card at elevation 1 (owner, 2026-11-30): Paper's card without
 * a shadow (`contained`) on the landing's card surface (`cardColor`, MD3's surface container low); its picture in
 * m3.material.io's cards' 2:1 frame (`CARD_MEDIA_ASPECT_RATIO`).
 *
 * @param {{items: {key: string, title: string, subtitle: string, text: string, icon: string,
 *     cover: {path: string} | {uri: string, lqipUri?: string},
 *     action: {label: string, onPress: () => void, testID?: string}}[], testID?: string}} props
 */
const PromoCards = ({ items, testID }) => {
    const { spacing } = useAppTheme();
    const layout = useLandingLayout();
    const columns = { maxColumns: items.length };
    const { itemWidth } = useFeedColumns(0, columns);
    return (
        // The feed's own gap between cards (MD3: 8 dp at most, Feed).
        <Feed {...columns} testID={testID}>
            {items.map((item) => (
                <Card key={item.key} mode="contained" style={[styles.fill, { backgroundColor: layout.cardColor }]}>
                    <CardCoverImage source={coverSource(item.cover, itemWidth)} style={styles.cover} />
                    <Card.Title
                        title={item.title}
                        subtitle={item.subtitle}
                        titleVariant="titleLarge"
                        titleNumberOfLines={0}
                        subtitleNumberOfLines={0}
                        left={cardIcon(item.icon)}
                        // The card's 16 dp above its words and 8 under its title (ImageCards), however many lines.
                        style={{ paddingTop: spacing.x4, paddingBottom: spacing.x2 }}
                    />
                    <Card.Content>
                        <Text variant="bodyMedium">{item.text}</Text>
                    </Card.Content>
                    {/* MD3's card padding (16 dp) around the action, the inset of the card's title and text, so the
                        button lines up with them (Paper's actions keep 8). */}
                    <Card.Actions style={{ padding: spacing.x4 }}>
                        <Button mode="contained" onPress={item.action.onPress} testID={item.action.testID}>
                            {item.action.label}
                        </Button>
                    </Card.Actions>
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

export default PromoCards;
