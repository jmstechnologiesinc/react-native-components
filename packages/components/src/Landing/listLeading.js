import React from 'react';

import { Avatar, List } from '@jmstechnologiesinc/react-native-paper';

// A List.Item's or Card.Title's leading element by Paper's own mechanism (its `left` render prop, the position Paper
// gives it).

/** Card.Title's leading element as Paper documents it (`left={(props) => <Avatar.Icon {...props} icon="…" />}`). */
export const cardIcon = (icon) => {
    const CardIcon = (props) => <Avatar.Icon {...props} icon={icon} />;
    return CardIcon;
};

/** The glyph alone, no container (as the app's RoleLandingSections). */
export const listIcon = (icon) => {
    const ListIcon = (props) => <List.Icon {...props} icon={icon} />;
    return ListIcon;
};

/**
 * MD3's list avatar: 40 dp with its 24 dp icon (Paper's Avatar.Icon draws its icon at 60 % of its size), on the
 * primary container in its «on» color.
 */
export const listAvatar = (icon, { colors, spacing }) => {
    const ListAvatar = (props) => (
        <Avatar.Icon
            icon={icon}
            size={spacing.x10}
            color={colors.onPrimaryContainer}
            style={[props.style, { backgroundColor: colors.primaryContainer }]}
        />
    );
    return ListAvatar;
};
