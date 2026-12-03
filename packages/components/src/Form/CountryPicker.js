import React, { forwardRef } from 'react';
import { Dimensions, Image, Platform, ScrollView, StyleSheet } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';

import ActionSheet, { useScrollHandlers } from 'react-native-actions-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { List } from 'react-native-paper';

const WINDOW_HEIGHT = Dimensions.get('window').height;

const CountryPicker = forwardRef(({ data, onSelect }, ref) => {
    const insets = useSafeAreaInsets();
    const HEADER_HEIGHT = useHeaderHeight();
    const actionSheetHeight = Platform.OS === 'ios' ? WINDOW_HEIGHT - HEADER_HEIGHT : null;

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
                <List.Item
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
