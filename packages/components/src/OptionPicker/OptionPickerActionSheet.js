import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import ScreenWrapper from '../ScreenWrapper';
import NestedOptionPicker from './NestedOptionPicker';
import DecisionDialog from '../DecisionDialog/DecisionDialog';
import { localized } from '../Localization/Localization';
import { EmptyState, ErrorState, LoadingState } from '../States/States';
import ButtonWrapper from '../ButtonWrapper/ButtonWrapper';
import ChipList from '../ChipList/ChipList';
import { FieldSupportingText, useFormFieldRef } from '../Form/FormField';
import { isWeb } from '../accessibility';
import { appTheme } from '../Theme/appTheme';

/**
 * The options are picked in the app's one basic dialog (DecisionDialog: Paper's MD3 `Dialog`; owner, 2026-12-13),
 * which MD3 gives a quick selection from a list (m3.material.io, Dialogs › Guidelines: «Common use cases for basic
 * dialogs include alerts, quick selection, and confirmation»): its headline the field's title, the options scrolling
 * between it and the actions pinned below as rows of the dialog's width with their control leading (NestedOptionPicker),
 * Cancel and Pick as two text buttons. Cancel, the scrim and the back button leave the picked options as they were;
 * Pick keeps what is checked, and waits until something is (MD3: «Disable confirming actions until a choice is made»;
 * a picked option is removed by its chip).
 *
 * `readOnly` (additive; the partner console) shows the picked options as plain chips: nothing to pick,
 * remove or open — no «pick» button, no dialog, and no help text, which tells whoever picks how to
 * pick. With `isDisabled` as well, the chips are disabled.
 *
 * `field`, `errors` (`{field, code, message?}`) and `highlighted`, in a form: the picker is that field of it, as
 * `FormField` and the address search are (owner, 2027-01-01). Its error takes the help's place on the one line under
 * it (`FieldSupportingText`), and the space below is a field's (`FieldBlock`); above, its button's own height already
 * stands it off the title. Refused, it takes the focus in its place among the form's fields (`FormFieldRefsContext`),
 * on its pick button: from script on the web, which scrolls to it; the screen reader's on the phone, where a button
 * takes no other.
 *
 * With no option to show, the dialog says why, never an endless, unnamed wait (MD3 Loading indicator: a wait names
 * its process; States): while the host still reads them (`isLoadingOptions`), the wait named `loadingLabel`; when
 * that read failed (`optionsError`, `{title, description, onRetry}`), the failure, with Retry when given; otherwise
 * that there is none (`emptyTitle`, `emptyDescription`).
 */
function OptionPickerActionSheet({
    isDisabled,
    readOnly = false,
    isChipRemoveable = true,
    options = [],
    isLoadingOptions = false,
    loadingLabel,
    optionsError = null,
    emptyTitle,
    emptyDescription,
    preSelectedOptions = [],
    multiple = true,
    helpText,
    field,
    errors,
    highlighted = false,
    addButtonTitle = localized('pick'),
    chipListTitle = localized('categories'),
    titleStyle,
    buttonWrapperStyle,
    onShowActionSheetPress,
    chipListOptionTitle,
    onPress,
    onNavigation = false,
}) {
    const [visible, setVisible] = useState(false);
    const [selectedOptions, setSelectedOptions] = useState(preSelectedOptions);
    // A refusal arrives while the form still holds its controls disabled for the save, and a disabled button takes no
    // focus: it is taken once the button is enabled again.
    const pickRef = useRef(null);
    const [isFocusDue, setIsFocusDue] = useState(false);
    useImperativeHandle(useFormFieldRef(field), () => ({ focus: () => setIsFocusDue(true) }), []);
    useEffect(() => {
        if (!isFocusDue || isDisabled) return;
        setIsFocusDue(false);
        if (!pickRef.current) return;
        if (isWeb()) pickRef.current.focus();
        else AccessibilityInfo.sendAccessibilityEvent(pickRef.current, 'focus');
    }, [isFocusDue, isDisabled]);

    const handleOptionPress = (option) => {
        let updatedOptions;

        if (multiple) {
            updatedOptions = selectedOptions.some((opt) => opt.id === option.id)
                ? selectedOptions.filter((opt) => opt.id !== option.id)
                : [...selectedOptions, option];
        } else {
            updatedOptions = [option];
        }

        setSelectedOptions(updatedOptions);
    };

    const handleRemoveChip = (index) => {
        const updatedOptions = preSelectedOptions.filter((_, i) => i !== index);
        onPress(updatedOptions);
    };

    const handlePickPress = () => {
        onPress(selectedOptions);
        setVisible(false);
    };

    const showDialog = () => {
        if (options?.length === 0 && onNavigation) {
            onNavigation();
        } else {
            setSelectedOptions(preSelectedOptions);
            onShowActionSheetPress?.();
            setVisible(true);
        }
    };

    return (
        <>
            <ScreenWrapper.Section title={chipListTitle} titleStyle={titleStyle}>
                <ChipList
                    isDisabled={isDisabled}
                    options={preSelectedOptions.map((option) =>
                        chipListOptionTitle ? chipListOptionTitle(option) : option.title
                    )}
                    onPress={readOnly ? null : showDialog}
                    onClose={isChipRemoveable && !readOnly ? handleRemoveChip : null}
                    chipStyle={{ marginBottom: appTheme.spacing.x2 }}
                />
                {readOnly ? null : (
                    <ButtonWrapper
                        title={addButtonTitle}
                        isDisabled={isDisabled}
                        onPress={showDialog}
                        touchableRef={pickRef}
                        style={[{ marginLeft: 0 }, buttonWrapperStyle]}
                    />
                )}
                <View style={styles.line}>
                    <FieldSupportingText
                        field={field}
                        errors={errors}
                        highlighted={highlighted}
                        helper={readOnly ? undefined : helpText}
                    />
                </View>
            </ScreenWrapper.Section>

            {readOnly ? null : (
                <DecisionDialog
                    visible={visible}
                    title={chipListTitle}
                    confirmLabel={localized('pick')}
                    onConfirm={handlePickPress}
                    onDismiss={() => setVisible(false)}
                    // The dialog's own choice list, between its pinned title and buttons; Pick waits for a choice.
                    list={{
                        data: options ?? [],
                        choiceMade: selectedOptions.length > 0,
                        renderItem: ({ item }) => (
                            <NestedOptionPicker
                                isDisabled={isDisabled}
                                option={item}
                                selectedOptions={selectedOptions}
                                multiple={multiple}
                                onOptionPress={handleOptionPress}
                                controlPosition="leading"
                            />
                        ),
                    }}
                >
                    {options?.length ? null : isLoadingOptions ? (
                        <LoadingState label={loadingLabel} />
                    ) : optionsError ? (
                        <ErrorState
                            title={optionsError.title}
                            description={optionsError.description}
                            onRetry={optionsError.onRetry}
                        />
                    ) : emptyTitle ? (
                        <EmptyState title={emptyTitle} description={emptyDescription} />
                    ) : null}
                </DecisionDialog>
            )}
        </>
    );
}

const styles = StyleSheet.create({
    line: {
        marginBottom: appTheme.spacing.x2,
    },
});

export default OptionPickerActionSheet;
