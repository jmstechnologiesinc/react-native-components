import React from 'react';
import { StyleSheet, View } from 'react-native';
import { List, Checkbox, RadioButton } from 'react-native-paper';
import { imageKitListImage } from '../utils';
import ListPhoto from '../List/ListPhoto';

function NestedOptionPicker({ isDisabled, option, selectedOptions = [], multiple = true, onOptionPress }) {
    const isOptionSelected = (id) => selectedOptions.some((opt) => opt.id === id);

    const renderNestedOption = (option, margin = 0) => (
        <>
            <List.Item
                title={option.title}
                description={option.description}
                titleNumberOfLines={0}
                descriptionNumberOfLines={0}
                titleStyle={{ marginLeft: margin }}
                onPress={() => onOptionPress(option)}
                left={
                    option.photo
                        ? (props) => <ListPhoto style={props.style} uri={imageKitListImage(option.photo)} />
                        : null
                }
                right={() =>
                    multiple ? (
                        <View style={styles.centered}>
                            <Checkbox.Android
                                status={isOptionSelected(option.id) ? 'checked' : 'unchecked'}
                                aria-checked={isOptionSelected(option.id)}
                                disabled={isDisabled}
                                onPress={() => onOptionPress(option)}
                            />
                        </View>
                    ) : (
                        <View style={styles.centered}>
                            <RadioButton.Android
                                status={isOptionSelected(option.id) ? 'checked' : 'unchecked'}
                                aria-checked={isOptionSelected(option.id)}
                                disabled={isDisabled}
                                onPress={() => onOptionPress(option)}
                            />
                        </View>
                    )
                }
            />
            {option.children && option.children.map((child) => renderNestedOption(child, margin + 20))}
        </>
    );

    return renderNestedOption(option);
}

const styles = StyleSheet.create({
    centered: {
        alignSelf: 'center',
    },
});

export default NestedOptionPicker;
