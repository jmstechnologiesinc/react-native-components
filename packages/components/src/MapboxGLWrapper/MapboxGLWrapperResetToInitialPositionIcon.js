import React from 'react';
import { View } from 'react-native';

import { IconButton } from 'react-native-paper';

const MapboxGLWrapperResetToInitialPositionIcon = ({ altitude, onPress }) => {
    return (
        <View
            style={{
                position: 'absolute',
                bottom: altitude,
                right: 0,
            }}
        >
            <IconButton icon="crosshairs-gps" mode="contained" onPress={onPress} />
        </View>
    );
};

export default MapboxGLWrapperResetToInitialPositionIcon;
