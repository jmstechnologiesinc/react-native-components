import React, { forwardRef } from 'react';
import { Image, Platform, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';

import ActionSheet, { useScrollHandlers } from 'react-native-actions-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ListItem from '../List/ListItem';

const CountryPicker = forwardRef(({ data, onSelect }, ref) => {
    const insets = useSafeAreaInsets();
    // The window as it is now, not at module load (reactnative.dev/docs/dimensions: «prefer useWindowDimensions»).
    const { height: windowHeight } = useWindowDimensions();
    const HEADER_HEIGHT = useHeaderHeight();
    const actionSheetHeight = Platform.OS === 'ios' ? windowHeight - HEADER_HEIGHT : null;

    return (
        <ActionSheet
            ref={ref}
            statusBarTranslucent={true}
            drawUnderStatusBar={false}
            springOffset={50}
            defaultOverlayOpacity={0.3}
            gestureEnabled
            containerStyle={{
                paddingBottom: insets.bottom,
                height: actionSheetHeight,
            }}
        >
            {data?.map((item) => (
                <ListItem
                    key={item.key}
                    title={item.label}
                    description={item.dialCode}
                    onPress={() => onSelect(item)}
                    left={(props) => (
                        <Image
                            style={[props.style, styles.flag]}
                            source={item.image}
                            accessibilityIgnoresInvertColors
                        />
                    )}
                />
            ))}
        </ActionSheet>
    );
});

const styles = StyleSheet.create({
    // A flag as a list row's leading element: 40 dp, MD3's leading avatar size.
    flag: {
        width: 40,
        height: 40,
    },
});

export default CountryPicker;
