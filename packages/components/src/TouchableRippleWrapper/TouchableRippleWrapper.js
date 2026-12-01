import React from 'react';

import color from 'color';

import { TouchableRipple } from 'react-native-paper';

import { appTheme } from '../Theme/appTheme';

const TouchableRippleWrapper = ({ isSelected, children, ...props }) => {
    const borderRadius = appTheme.roundness;
    let backgroundColor;
    let underlayColor;

    if (isSelected) {
        backgroundColor = appTheme.colors.secondaryContainer;
        underlayColor = color(backgroundColor).mix(color(appTheme.colors.onSecondaryContainer), 0.16).rgb().toString();
    }

    return (
        <TouchableRipple
            borderless
            delayPressIn={0}
            underlayColor={underlayColor}
            style={[{ backgroundColor, borderRadius }]}
            {...props}
        >
            {children}
        </TouchableRipple>
    );
};

export default TouchableRippleWrapper;
