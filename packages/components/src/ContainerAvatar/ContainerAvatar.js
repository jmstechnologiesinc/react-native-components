import React from 'react';

import { Avatar } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';

/**
 * An avatar with no photo, in MD3's avatar colours: an icon (Paper's Avatar.Icon) or, with no icon, a label such as
 * initials (Paper's Avatar.Text), on the primary container in its «on» colour (Material Web v0.192
 * `list-item-leading-avatar-color` primary-container, `list-item-leading-avatar-label-color` on-primary-container;
 * owner, 2026-12-14: every avatar so). Paper's own avatar fills with `primary` and white, which MD3 gives no avatar.
 * A photo is PhotoAvatar's. `size` is Paper's (its default, 64, when none is given): what holds it decides any other.
 *
 * @param {{icon?: string, label?: string, size?: number, style?: any, testID?: string}} props the rest are the
 *     avatar's own (its accessibility)
 */
const ContainerAvatar = ({ icon, label, size, style, ...rest }) => {
    const { colors } = useAppTheme();
    const look = { color: colors.onPrimaryContainer, style: [style, { backgroundColor: colors.primaryContainer }] };
    return icon ? (
        <Avatar.Icon {...rest} {...look} icon={icon} size={size} />
    ) : (
        <Avatar.Text {...rest} {...look} label={label} size={size} />
    );
};

export default ContainerAvatar;
