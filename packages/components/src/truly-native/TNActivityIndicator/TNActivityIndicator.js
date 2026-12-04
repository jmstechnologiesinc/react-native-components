import React from 'react';

import { StyleSheet, View } from 'react-native';

import { ActivityIndicator } from 'react-native-paper';

import { usePaneSurfaceColor } from '../../Layout/Pane';
import { appTheme } from '../../Theme/appTheme';

// It paints what it stands on (`usePaneSurfaceColor`): its pane's color in a layout, the sheet's in a sheet, the
// SurfaceConfig's `oneColumnWindow` outside one, so a loading pane keeps its surface (owner, 2026-12-03, Rev 6). It
// stays opaque, so a boot or Suspense screen is still painted.
const LoadingIndicator = () => (
    <View
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: usePaneSurfaceColor() }}
        collapsable={false}
        pointerEvents="box-none"
    >
        <ActivityIndicator size="large" />
    </View>
);

const TNActivityIndicator = ({ isLoading = true }) => (isLoading ? <LoadingIndicator /> : null);

const styles = {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: appTheme.colors.background,
    justifyContent: 'center',
    zIndex: 1,
    
};

export default TNActivityIndicator;
