import React from 'react';
import { StyleSheet, View } from 'react-native';

import { DataTable } from 'react-native-paper';

import { isWeb } from '../accessibility';
import { useAppTheme } from '../Theme/appTheme';
import { EMPTY_VALUE } from '../valueText';

export const isBlank = (value) => value === undefined || value === null || value === '';

/**
 * ARIA table semantics for the web, where react-native-web renders the table as nested `div`s (`table`, `row`,
 * `columnheader`, `cell`). Paper's DataTable parts pass these standard props to their view; native keeps its own
 * accessibility tree.
 *
 * @param {object} props
 */
export const webTableProps = (props) => (isWeb() ? props : {});

/**
 * A column's box: its `flex`, and — for a numeric column that another column follows — a trailing inset of
 * `spacing.x4`. Paper sets no space between cells, so a right-aligned number (and its title) would otherwise touch the
 * left-aligned text of the next column (MD3 data tables keep a gutter between columns).
 */
const columnStyle = (column, isLast, spacing) => [
    column.flex ? { flex: column.flex } : null,
    column.numeric && !isLast ? { paddingEnd: spacing.x4 } : null,
];

/**
 * The header row of a data table: one `DataTable.Title` per column; a sortable one is a button named
 * `sortLabel(title)` and says its direction (`aria-sort`). Titles are set in MD3's `titleSmall` (the M3 table's
 * header type; Paper's own title is a 12dp label).
 *
 * @param {{columns: import('./DataTableView').DataColumn[], sort?: ?import('./DataTableView').DataSort,
 *     onSort: (key: string) => void, sortLabel: (title: string) => string, style?: any, testID: string}} props
 */
export const TableHeader = ({ columns, sort, onSort, sortLabel, style, testID }) => {
    const { spacing, fonts } = useAppTheme();
    return (
        <DataTable.Header style={style} {...webTableProps({ role: 'row' })}>
            {columns.map((column, index) => {
                const sorted = sort?.key === column.key ? sort.direction : undefined;
                // The column's header box carries the header semantics (and its sort); Paper's title inside is the
                // button that sorts it.
                return (
                    <View
                        key={column.key}
                        style={[styles.titleCell, ...columnStyle(column, index === columns.length - 1, spacing)]}
                        {...webTableProps({
                            role: 'columnheader',
                            ...(column.sortable ? { 'aria-sort': sorted ?? 'none' } : {}),
                        })}
                    >
                        <DataTable.Title
                            numeric={column.numeric}
                            sortDirection={column.sortable ? sorted : undefined}
                            onPress={column.sortable ? () => onSort(column.key) : undefined}
                            style={styles.fill}
                            textStyle={fonts.titleSmall}
                            accessibilityRole={column.sortable ? 'button' : undefined}
                            accessibilityLabel={column.sortable ? sortLabel(column.title) : undefined}
                            testID={`${testID}-title-${column.key}`}
                        >
                            {column.title}
                        </DataTable.Title>
                    </View>
                );
            })}
        </DataTable.Header>
    );
};

/**
 * One cell: text goes through Paper's `DataTable.Cell`, which sets it in one line; an element (a chip, a
 * link) goes in a `View` laid out like Paper's cell — Paper's cell wraps its children in a `Text`, and a
 * view inside a text breaks the layout on the web (Paper's own note: use a View for anything but text).
 * The element sits in a box of its own, centred on the row like Paper's text: the chip family sets
 * `alignSelf: flex-start` (so a chip never stretches down a column), which, as a direct child of the
 * cell's row, would pin it to the top of the 48dp row instead.
 */
const Cell = ({ column, content, isLast }) => {
    const { spacing, fonts } = useAppTheme();
    const style = columnStyle(column, isLast, spacing);
    if (React.isValidElement(content)) {
        return (
            <View
                {...webTableProps({ role: 'cell' })}
                style={[styles.cell, column.numeric && styles.numeric, ...style]}
            >
                <View style={styles.element}>{content}</View>
            </View>
        );
    }
    return (
        // MD3's `bodyMedium`, the M3 table's row type (Paper's cell text has no type-scale role).
        <DataTable.Cell
            numeric={column.numeric}
            style={style}
            textStyle={fonts.bodyMedium}
            {...webTableProps({ role: 'cell' })}
        >
            {isBlank(content) ? EMPTY_VALUE : content}
        </DataTable.Cell>
    );
};

/**
 * One row of a data table: a cell per column (`render(row)`, else `row[key]`; a blank one shows an em dash),
 * pressable with `onPress`, painted `secondaryContainer` and `aria-selected` when `selected`.
 *
 * @param {{columns: import('./DataTableView').DataColumn[], row: object, selected?: boolean,
 *     onPress?: () => void, accessibilityLabel?: string, testID: string}} props
 */
export const TableRow = ({ columns, row, selected = false, onPress, accessibilityLabel, testID }) => {
    const { colors } = useAppTheme();
    return (
        <DataTable.Row
            onPress={onPress}
            style={selected ? { backgroundColor: colors.secondaryContainer } : undefined}
            aria-selected={selected}
            aria-label={accessibilityLabel}
            testID={testID}
            {...webTableProps({ role: 'row' })}
        >
            {columns.map((column, index) => (
                <Cell
                    key={column.key}
                    column={column}
                    content={column.render ? column.render(row) : row[column.key]}
                    isLast={index === columns.length - 1}
                />
            ))}
        </DataTable.Row>
    );
};

// Paper's cell geometry (`DataTableCell`): a flexible row, centred vertically; a numeric one ends at the trailing edge.
const styles = StyleSheet.create({
    cell: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    numeric: {
        justifyContent: 'flex-end',
    },
    // A box the size of its element (never the cell's width), so a numeric cell still ends at the trailing edge.
    element: {
        flexShrink: 1,
    },
    // A column's header box takes the column's share, as Paper's title does (`flex: 1` unless the column sets one);
    // the title fills it.
    titleCell: {
        flex: 1,
    },
    fill: {
        flex: 1,
    },
});
