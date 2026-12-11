import React from 'react';
import { View } from 'react-native';

import { Feed } from '../Layout';
import ListItem from '../List/ListItem';
import { multilineItemStyles } from '../List/listItemSize';
import { useAppTheme } from '../Theme/appTheme';
import { useLandingLayout } from './landingLayout';
import { listIcon } from './listLeading';

/**
 * The system's list items with their icon (the title, its supporting text, every line shown): one under the other
 * (`columns: 1`), or in Layout's feed columns where they fit, with no space between the rows (MD3's list). Steps in order are StepList's.
 *
 * @param {{items: {key: string, title: string, description: string, icon: string}[], columns?: number,
 *     testID?: string}} props testIDs `<testID>`; as a feed `<testID>-item-<n>`
 */
const IconList = ({ items, columns, testID }) => {
    const theme = useAppTheme();
    const layout = useLandingLayout();
    const rows = items.map((item) => (
        <ListItem
            key={item.key}
            title={item.title}
            description={item.description}
            titleNumberOfLines={0}
            descriptionNumberOfLines={0}
            left={listIcon(item.icon)}
            {...multilineItemStyles(theme)}
        />
    ));
    return columns === 1 ? (
        <View testID={testID}>{rows}</View>
    ) : (
        <Feed gap={layout.gutter} rowGap={0} testID={testID}>
            {rows}
        </Feed>
    );
};

export default IconList;
