import React from 'react';

import { StyleSheet, View } from 'react-native';

import { SegmentedButtons } from 'react-native-paper';

import MutedText from '../MutedText/MutedText';
import { useAppTheme } from '../Theme/appTheme';

/**
 * Paper's MD3 segmented buttons over `data` (`{ value, label, subLabel?, … }` each). A segmented button carries one
 * label (MD3); an option's `subLabel` (its description) is shown once, under the group, for the selected option.
 */
const SegmentedButtonGroup = ({ data, title, onPress, value, ...rest }) => {
    const { spacing } = useAppTheme();
    const selected = data?.find((item) => item.value === value);

    return (
        <View style={{ gap: spacing.x2 }}>
            <SegmentedButtons
                value={value}
                onValueChange={onPress}
                buttons={data?.map(({ subLabel, ...item }) => ({
                    ...item,
                    style: styles.button,
                }))}
                style={styles.group}
                {...rest}
            />
            {selected?.subLabel ? <MutedText>{selected.subLabel}</MutedText> : null}
        </View>
    );
};

const styles = StyleSheet.create({
    button: {
        flex: 1,
    },
    group: { justifyContent: 'center' },
});

export default SegmentedButtonGroup;
