import React from 'react';

import { View } from 'react-native';

import { RadioButton, Checkbox } from 'react-native-paper';
import { accessibilityProps } from '../accessibility';
import * as JMSList from './List';

/**
 * A list item whose selection control is a radio or a checkbox. `controlPosition` places it as Paper's List.Item takes
 * a leading or trailing element: `leading` (`left`, the default) or `trailing` (`right`, where Paper's own list
 * examples put a checkbox). The same prop and values as OptionPicker's NestedOptionPicker.
 *
 * The whole row is the option (daxir-qa #227, #238; WCAG 2.2 SC 4.1.2): it is pressed, and announced as the radio or
 * checkbox it is, with its checked state, as Paper's own `RadioButton.Item`/`Checkbox.Item` and NestedOptionPicker do.
 * It is named by everything it shows — title, description, meta (a fee), chips — through its content, with no label
 * of its own that would leave any of it out (WCAG 2.2 SC 2.5.3 Label in Name; WAI-ARIA 1.2: `checkbox` and `radio`
 * take their name from their contents). The control only shows the state: not pressable itself, hidden from
 * assistive technology and out of the tab order, so it is neither a second control nor a control inside the row's
 * button on the web.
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
        <View style={[slot.style, leftStyle]} pointerEvents="none" aria-hidden>
            {variant === 'radio' ? (
                // Paper's radio always gives its ripple a press of its own, which on the web makes it a tab stop
                // (react-native-web 0.21 Pressable: `tabIndex` 0 unless disabled or given): `tabIndex={-1}`, a prop
                // Paper hands on to it, keeps the row the only one. The checkbox has no press, so none is needed.
                <RadioButton.Android status={isChecked ? 'checked' : 'unchecked'} disabled={isDisabled} tabIndex={-1} />
            ) : (
                <Checkbox.Android status={isChecked ? 'checked' : 'unchecked'} disabled={isDisabled} />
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
            {...accessibilityProps({
                role: variant === 'radio' ? 'radio' : 'checkbox',
                checked: Boolean(isChecked),
                disabled: Boolean(isDisabled),
            })}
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
