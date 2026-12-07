import React from 'react';

import { List } from 'react-native-paper';

import { useListInsets } from './listInsets';

/**
 * A list group's title: Paper's `List.Subheader` (MD3's list subheader), starting where its rows' content does
 * (listInsets.js `subheader`). A caller's `style` applies over the rule.
 *
 * @param {{style?: any, children: React.ReactNode}} props Paper's List.Subheader props
 */
const ListSubheader = ({ style, ...props }) => {
    const insets = useListInsets();
    return <List.Subheader style={[insets.subheader, style]} {...props} />;
};

export default ListSubheader;
