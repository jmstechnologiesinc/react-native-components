import React from 'react';

import { List } from 'react-native-paper';

import ContainerAvatar from '../ContainerAvatar/ContainerAvatar';
import { IMAGE_SIZE } from '../utils';

// A List.Item's or Card.Title's leading element by Paper's own mechanism (its `left` render prop, the position Paper
// gives it).

/**
 * Card.Title's leading element as Paper documents it (`left={(props) => <Avatar.Icon {...props} icon="…" />}`), at
 * the size Card.Title hands it, in MD3's avatar colours (ContainerAvatar).
 */
export const cardIcon = (icon) => {
    const CardIcon = (props) => <ContainerAvatar {...props} icon={icon} />;
    return CardIcon;
};

/** The glyph alone, no container (as the app's RoleLandingSections). */
export const listIcon = (icon) => {
    const ListIcon = (props) => <List.Icon {...props} icon={icon} />;
    return ListIcon;
};

/**
 * MD3's list avatar: 40 dp (IMAGE_SIZE.listAvatar) with its 24 dp icon (Paper's Avatar.Icon draws its icon at 60 % of
 * its size), in MD3's avatar colours (ContainerAvatar).
 */
export const listAvatar = (icon) => {
    const ListAvatar = (props) => <ContainerAvatar icon={icon} size={IMAGE_SIZE.listAvatar} style={props.style} />;
    return ListAvatar;
};
