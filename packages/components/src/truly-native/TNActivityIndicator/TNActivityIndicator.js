import React from 'react';

import { StyleSheet, View } from 'react-native';

import { ActivityIndicator } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';

const TNActivityIndicator = ({ isLoading = true }) =>
    isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: appTheme.colors.background, }} collapsable={false} pointerEvents="box-none">
            <ActivityIndicator size="large" />
        </View>
    ) : null;

const styles = {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: appTheme.colors.background,
    justifyContent: 'center',
    zIndex: 1,
    
};

export default TNActivityIndicator;
