import React from 'react';
import { View } from 'react-native';

import { IconButton } from 'react-native-paper';

import { localized } from '../Localization/Localization';

const MapboxGLWrapperResetToInitialPositionIcon = ({ altitude, onPress }) => {
    return (
        <View
            style={{
                position: 'absolute',
                bottom: altitude,
                right: 0,
            }}
        >
            {/* An icon-only button names its action (Material Web icon-button.md, aria-label). */}
            <IconButton
                icon="crosshairs-gps"
                mode="contained"
                onPress={onPress}
                accessibilityLabel={localized('global.recenterMap')}
            />
        </View>
    );
};

export default MapboxGLWrapperResetToInitialPositionIcon;
