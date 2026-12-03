import React from 'react';
import { View } from 'react-native';

import { List } from 'react-native-paper';

import { useListInsets, withLeadingInset } from '../List/listInsets';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { listAvatar } from './listLeading';

/**
 * Steps in order, one under the other, read aloud as a list: Paper's List.Item rows (the title, its supporting text,
 * every line shown), each led by its icon in MD3's list avatar and read aloud as «Step n of m, title, text»
 * (`global.stepOf`).
 *
 * @param {{items: {key: string, title: string, description: string, icon: string}[], testID?: string}} props testIDs
 *     `<testID>` and `<testID>-<key>`
 */
const StepList = ({ items, testID }) => {
    const theme = useAppTheme();
    const insets = useListInsets();
    return (
        <View accessibilityRole="list" testID={testID}>
            {items.map((item, index) => (
                <List.Item
                    key={item.key}
                    title={item.title}
                    description={item.description}
                    titleNumberOfLines={0}
                    descriptionNumberOfLines={0}
                    left={withLeadingInset(listAvatar(item.icon, theme), insets.leading)}
                    style={insets.item}
                    accessibilityLabel={[
                        localized('global.stepOf', { step: index + 1, count: items.length }),
                        item.title,
                        item.description,
                    ].join(', ')}
                    testID={testID ? `${testID}-${item.key}` : undefined}
                />
            ))}
        </View>
    );
};

export default StepList;
