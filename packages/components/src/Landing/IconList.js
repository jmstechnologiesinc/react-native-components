import React from 'react';
import { View } from 'react-native';

import { List } from '@jmstechnologiesinc/react-native-paper';

import { Feed } from '../Layout';
import { useListInsets, withLeadingInset } from '../List/listInsets';
import { useLandingLayout } from './landingLayout';
import { listIcon } from './listLeading';

/**
 * Paper's rows with their icon (the title, its supporting text, every line shown): one under the other (`columns: 1`),
 * or as Layout's MD3 feed where they fit. Steps in order are StepList's.
 *
 * @param {{items: {key: string, title: string, description: string, icon: string}[], columns?: number,
 *     testID?: string}} props testIDs `<testID>`; as a feed `<testID>-item-<n>`
 */
const IconList = ({ items, columns, testID }) => {
    const layout = useLandingLayout();
    const insets = useListInsets();
    const rows = items.map((item) => (
        <List.Item
            key={item.key}
            title={item.title}
            description={item.description}
            titleNumberOfLines={0}
            descriptionNumberOfLines={0}
            left={withLeadingInset(listIcon(item.icon), insets.leading)}
            style={insets.item}
        />
    ));
    return columns === 1 ? (
        <View testID={testID}>{rows}</View>
    ) : (
        <Feed gap={layout.gutter} testID={testID}>
            {rows}
        </Feed>
    );
};

export default IconList;
