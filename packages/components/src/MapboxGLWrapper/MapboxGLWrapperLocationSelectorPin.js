import React from 'react';
import { View } from 'react-native';
import { Icon } from 'react-native-paper';
import { appTheme } from '../Theme/appTheme';
import { LOCATION_LIST_ITEM, LOCATION_LIST_ITEM_MAPPING } from '../LocationListItem/LocationListItem';

// The pin marks the map's centre and does nothing when pressed, so it is an icon, not a button (owner, 2026-12-14). It
// is drawn where Paper's icon button drew it: that button's 6 dp margin and 8 dp padding put the icon 14 dp inside it,
// so -41 + 14 and -56 + 14.
const MapboxGLWrapperLocationSelectorPin = () => {
    return (
        <View
            pointerEvents="none"
            style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: [{ translateX: -27 }, { translateY: -42 }],
                zIndex: 0,
            }}
        >
            <Icon
                source={LOCATION_LIST_ITEM_MAPPING[LOCATION_LIST_ITEM.mapMarkerCheckOutline]}
                size={appTheme.spacing.x12}
                color={appTheme.colors.primary}
            />
        </View>
    );
};

export default MapboxGLWrapperLocationSelectorPin;
