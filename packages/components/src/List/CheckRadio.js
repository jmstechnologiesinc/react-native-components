import React from 'react';

import { View } from 'react-native';

import { RadioButton, Checkbox } from 'react-native-paper';
import * as JMSList from './List';

/**
 * A list item whose selection control is a radio or a checkbox. `controlPosition` places it as Paper's List.Item takes
 * a leading or trailing element: `leading` (`left`, the default) or `trailing` (`right`, where Paper's own list
 * examples put a checkbox). The same prop and values as OptionPicker's NestedOptionPicker.
 */
const CheckRadio = ({
    title,
    description,
    metaTitle,
    chips,
    titleNumberOfLines = 0,
    descriptionNumberOfLines = 0,
    isDisabled,
    isChecked,
    onPress,
    variant = 'radio',
    controlPosition = 'leading',
    leftStyle,
    ...props
}) => {
    const renderControl = (slot) => (
        <View style={[slot.style, leftStyle]}>
            {variant === 'radio' ? (
                <RadioButton.Android
                    status={isChecked ? 'checked' : 'unchecked'}
                    aria-checked={isChecked}
                    disabled={isDisabled}
                    onPress={() => onPress?.(!isChecked)}
                />
            ) : (
                <Checkbox.Android
                    status={isChecked ? 'checked' : 'unchecked'}
                    aria-checked={isChecked}
                    disabled={isDisabled}
                    onPress={() => onPress?.(!isChecked)}
                />
            )}
        </View>
    );
    const isTrailing = controlPosition === 'trailing';

    return (
        <JMSList.Item
            title={title}
            description={description}
            chips={chips}
            disabled={isDisabled}
            titleNumberOfLines={titleNumberOfLines}
            descriptionNumberOfLines={descriptionNumberOfLines}
            onPress={() => onPress?.(!isChecked)}
            left={isTrailing ? undefined : renderControl}
            right={
                isTrailing
                    ? (slot) => (
                          <>
                              <JMSList.MetaBadged title={metaTitle} />
                              {renderControl(slot)}
                          </>
                      )
                    : () => <JMSList.MetaBadged title={metaTitle} />
            }
            {...props}
        />
    );
};

export default CheckRadio;
