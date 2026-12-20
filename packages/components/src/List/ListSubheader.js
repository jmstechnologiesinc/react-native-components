import React from 'react';

import { List } from 'react-native-paper';

import { useListInsets } from './listInsets';

/**
 * A list group's title: Paper's `List.Subheader` (MD3's list subheader), starting where its rows' content does
 * (listInsets.js `subheader`). A caller's `style` applies over the rule.
 *
 * It is the group's heading for assistive technology too (WCAG 2.2 SC 1.3.1; daxir-qa #119), so a screen reader can
 * move from group to group, as the system's other titles are (PaneHeader, SectionHeading).
 *
 * @param {{style?: any, children: React.ReactNode}} props Paper's List.Subheader props
 */
const ListSubheader = ({ style, ...props }) => {
    const insets = useListInsets();
    return <List.Subheader accessibilityRole="header" style={[insets.subheader, style]} {...props} />;
};

export default ListSubheader;
