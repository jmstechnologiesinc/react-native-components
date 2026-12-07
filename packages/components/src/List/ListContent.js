import React from 'react';

import { View } from 'react-native';

import { useListContentStyle } from './listInsets';

/**
 * A block of a list group that is not a row (segmented buttons under the group's title): the group's insets where it
 * is drawn (useListContentStyle), so it lines up and spaces as the group's title and rows do.
 */
const ListContent = ({ children, testID }) => {
    const style = useListContentStyle();
    return (
        <View style={style} testID={testID}>
            {children}
        </View>
    );
};

export default ListContent;
