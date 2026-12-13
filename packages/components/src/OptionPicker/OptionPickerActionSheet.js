import React, { useState } from 'react';
import { HelperText } from 'react-native-paper';
import ScreenWrapper from '../ScreenWrapper';
import NestedOptionPicker from './NestedOptionPicker';
import DecisionDialog from '../DecisionDialog/DecisionDialog';
import { localized } from '../Localization/Localization';
import { EmptyState, ErrorState, LoadingState } from '../States/States';
import ButtonWrapper from '../ButtonWrapper/ButtonWrapper';
import ChipList from '../ChipList/ChipList';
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
    addButtonTitle = localized('pick'),
    chipListTitle = localized('categories'),
    titleStyle,
    helperTextStyle,
    buttonWrapperStyle,
    onShowActionSheetPress,
    chipListOptionTitle,
    onPress,
    onNavigation = false,
}) {
    const [visible, setVisible] = useState(false);
    const [selectedOptions, setSelectedOptions] = useState(preSelectedOptions);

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
                        style={[{ marginLeft: 0 }, buttonWrapperStyle]}
                    />
                )}
                {helpText && !readOnly ? (
                    <HelperText style={helperTextStyle} padding="none">
                        {helpText}
                    </HelperText>
                ) : null}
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

export default OptionPickerActionSheet;
