import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useFeedColumns } from '../Layout';
import AvatarItem from './AvatarItem';
import { useLandingLayout } from './landingLayout';

// The items in rows of `perRow`, the last row kept to the same cells so its item is as wide as the others.
const rowsOf = (items, perRow) =>
    Array.from({ length: Math.ceil(items.length / perRow) }, (_, row) => items.slice(row * perRow, (row + 1) * perRow));

/**
 * AvatarItem heading columns in a grid of at most `columns` (1 or 2) columns: as many as fit the grid's own width at
 * the feed's column minimum (Layout `useFeedColumns`), MD3's 24 dp spacer between them both ways. Each item fills its
 * cell and keeps the screen's own inset (as every Landing block), so the grid sits beside other blocks in a section or
 * a pane.
 *
 * @param {{items: {key: string, icon: string, title: string, text: string}[], columns?: 1 | 2, testID?: string}}
 *     props testIDs `<testID>` and `<testID>-<key>`
 */
const AvatarItems = ({ items, columns = 1, testID }) => {
    const layout = useLandingLayout();
    const fitting = useFeedColumns(0, { gap: layout.columnGap });
    const perRow = Math.min(columns, fitting.columns);
    return (
        <View onLayout={fitting.onLayout} style={{ gap: layout.columnGap }} testID={testID}>
            {rowsOf(items, perRow).map((row) => (
                <View key={row[0].key} style={[styles.row, { gap: layout.columnGap }]}>
                    {Array.from({ length: perRow }, (_, cell) => {
                        const item = row[cell];
                        return (
                            <View key={item?.key ?? `empty-${cell}`} style={styles.cell}>
                                {item ? (
                                    <AvatarItem
                                        icon={item.icon}
                                        title={item.title}
                                        text={item.text}
                                        testID={testID ? `${testID}-${item.key}` : undefined}
                                    />
                                ) : null}
                            </View>
                        );
                    })}
                </View>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
    },
    cell: {
        flex: 1,
    },
});

export default AvatarItems;
