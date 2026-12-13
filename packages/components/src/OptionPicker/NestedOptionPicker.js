import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Checkbox, RadioButton } from 'react-native-paper';
import { imageKitListImage, imageKitListImagelqip } from '../utils';
import ListItem from '../List/ListItem';
import ListPhoto from '../List/ListPhoto';
import { accessibilityProps } from '../accessibility';

/**
 * An option as an MD3 list item whose selection control is the row's own (m3.material.io, Checkbox › Guidelines:
 * «Use checkboxes to select multiple related options in a list»; radio buttons for one): the whole row is pressed,
 * announced as the checkbox or radio it is (its title and description its label), and the control only shows its
 * state. `isDisabled` disables the row. An option's `testID` is its row's.
 *
 * `controlPosition="leading"` (OptionPickerActionSheet's dialog) puts the control at the row's start, as a dialog's
 * choice list draws it (Material Components for Android, `mtrl_alert_select_dialog_multichoice.xml`: the check at
 * the start, the row the dialog's width); Paper's own leading inset (16 dp) and its checkbox's padding bring the box
 * to the dialog's 24 dp edge, as that layout's «Dialog padding minus control padding» does. A list item has one
 * leading element (m3 Lists › Anatomy), so an option with a photo keeps the photo there and its control trailing.
 */
function NestedOptionPicker({
    isDisabled,
    option,
    selectedOptions = [],
    multiple = true,
    onOptionPress,
    controlPosition = 'trailing',
}) {
    const isOptionSelected = (id) => selectedOptions.some((opt) => opt.id === id);

    const renderNestedOption = (item, margin = 0) => {
        const checked = isOptionSelected(item.id);
        const hasPhoto = Boolean(item.photo);
        const isLeading = controlPosition === 'leading' && !hasPhoto;
        // Paper's MD3 controls (android mode, as the app's dialogs draw them), not pressable themselves: the row is.
        // The row carries the state (accessibilityProps, which the web also hears); the control is hidden from
        // assistive technology (`aria-hidden`, Android's no-hide-descendants), so it is not a second checkbox.
        const renderControl = (style) => (
            <View style={[styles.centered, style]} pointerEvents="none" aria-hidden>
                {multiple ? (
                    <Checkbox.Android status={checked ? 'checked' : 'unchecked'} disabled={isDisabled} />
                ) : (
                    <RadioButton.Android
                        value={String(item.id)}
                        status={checked ? 'checked' : 'unchecked'}
                        disabled={isDisabled}
                    />
                )}
            </View>
        );

        return (
            <React.Fragment key={item.id}>
                <ListItem
                    title={item.title}
                    description={item.description}
                    titleNumberOfLines={0}
                    descriptionNumberOfLines={0}
                    titleStyle={{ marginLeft: margin }}
                    onPress={() => onOptionPress(item)}
                    disabled={Boolean(isDisabled)}
                    {...accessibilityProps({
                        role: multiple ? 'checkbox' : 'radio',
                        label: item.description ? `${item.title}, ${item.description}` : item.title,
                        checked,
                        disabled: Boolean(isDisabled),
                    })}
                    testID={item.testID}
                    left={
                        hasPhoto
                            ? (props) => (
                                  <ListPhoto
                                      style={props.style}
                                      uri={imageKitListImage(item.photo)}
                                      lqipUri={imageKitListImagelqip(item.photo)}
                                  />
                              )
                            : isLeading
                            ? (props) => renderControl(props.style)
                            : null
                    }
                    right={isLeading ? null : () => renderControl()}
                />
                {item.children && item.children.map((child) => renderNestedOption(child, margin + 20))}
            </React.Fragment>
        );
    };

    return renderNestedOption(option);
}

const styles = StyleSheet.create({
    centered: {
        alignSelf: 'center',
    },
});

export default NestedOptionPicker;
