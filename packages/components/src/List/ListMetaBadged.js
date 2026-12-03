import React from 'react';

import { View } from 'react-native';

import { Badge, Text } from 'react-native-paper';

import { appTheme } from '../Theme/appTheme';

const ListMetaBadged = ({ title, quantity, style, titleStyle, titleVariant = 'labelSmall', quantityStyle }) => (
    <View style={[{ alignSelf: 'center', marginLeft: appTheme.spacing.x4 }, style]}>
        {title ? (
            <Text variant={titleVariant} style={[{ color: appTheme.colors.onSurfaceVariant }, titleStyle]}>
                {title}
            </Text>
        ) : null}
        {quantity ? (
            <Badge style={[{ backgroundColor: appTheme.colors.onSurfaceVariant }, quantityStyle]}>{quantity}</Badge>
        ) : null}
    </View>
);

export default ListMetaBadged;
