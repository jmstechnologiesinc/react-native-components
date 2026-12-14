import React from 'react';

import { View, StyleSheet } from 'react-native';

import { IconButton } from 'react-native-paper';

const ActionGroupIcons = ({ icons, onPress }) => {
    if (!icons?.length) {
        return null;
    }

    return (
        <View style={[styles.row]}>
            {icons.map((icon, index) => (
                <IconButton
                    key={icon.key || index}
                    mode={icon.mode}
                    size={icon.size}
                    icon={icon.icon}
                    iconColor={icon.iconColor}
                    // A toggle's state: Paper's selected icon button is MD3's selected toggle.
                    selected={icon.selected}
                    disabled={icon.isDisabled}
                    // An icon button's name is its action's title, as ActionGroupButtons names its buttons
                    // (reactnative.dev/docs/accessibility: an icon-only control needs an accessible name).
                    accessibilityLabel={icon.title}
                    onPress={() => onPress?.(icon)}
                    style={{ ...(index === 0 && { marginLeft: 0 }) }}
                />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        flex: 1,
    },
});

export default ActionGroupIcons;
