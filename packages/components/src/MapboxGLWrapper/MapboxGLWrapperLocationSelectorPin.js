import React from 'react';
import { View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { appTheme } from '../Theme/appTheme';
import { LOCATION_LIST_ITEM, LOCATION_LIST_ITEM_MAPPING } from '../LocationListItem/LocationListItem';
const MapboxGLWrapperLocationSelectorPin = () => {
    return (
        <View
            style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: [{ translateX: -41 }, { translateY: -56 }],
                zIndex: 0,
            }}
        >
            <IconButton
                icon={LOCATION_LIST_ITEM_MAPPING[LOCATION_LIST_ITEM.mapMarkerCheckOutline]}
                size={appTheme.spacing.x12}
                iconColor={appTheme.colors.primary}
            />
        </View>
    );
};

export default MapboxGLWrapperLocationSelectorPin;
