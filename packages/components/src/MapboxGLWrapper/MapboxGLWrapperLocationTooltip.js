import { View, StyleSheet } from 'react-native';
import React from 'react';
import MapboxGL from '@rnmapbox/maps';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { Text, TouchableRipple } from 'react-native-paper';

import { appTheme } from '../Theme/appTheme';

const MapboxGLWrapperLocationTooltip = ({
    latitude,
    longitude,
    title,
    onPress,
    id = 'marker',
    anchor = { x: 0.5, y: 1.6 },
}) => {
    return latitude && longitude ? (
        <MapboxGL.MarkerView id={id} coordinate={[longitude, latitude]} anchor={anchor}>
            <TouchableRipple onPress={onPress}>
                <View style={styles.markerContainer}>
                    <Text variant="titleMedium">{title?.length > 20 ? `${title.substring(0, 20)}...` : title}</Text>
                    {onPress ? <MaterialCommunityIcons
                            name="chevron-right"
                            size={24}
                            // The neutral icon role (MD3 has no tooltip on a map; owner, 2026-12-14).
                            color={appTheme.colors.onSurfaceVariant}
                        /> : null}
                </View>
            </TouchableRipple>
        </MapboxGL.MarkerView>
    ) : null;
};

const styles = StyleSheet.create({
    markerContainer: {
        backgroundColor: appTheme.colors.background,
        paddingHorizontal: 10,
        paddingVertical: 4,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default MapboxGLWrapperLocationTooltip;
