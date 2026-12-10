import React from 'react';

import { List } from 'react-native-paper';

import ListSubheader from './ListSubheader';

/**
 * A list group (owner 2026-12-04: one title for every list group): Paper's `List.Section` as Paper builds it, its
 * `title` the system's ListSubheader so it lines up with its rows. Every other prop is Paper's.
 *
 * @param {{title?: string, titleStyle?: any, children: React.ReactNode}} props Paper's List.Section props
 */
const ListSection = ({ title, titleStyle, children, ...props }) => (
    <List.Section {...props}>
        {title ? (
            <ListSubheader style={titleStyle} theme={props.theme}>
                {title}
            </ListSubheader>
        ) : null}
        {children}
    </List.Section>
);

export default ListSection;
