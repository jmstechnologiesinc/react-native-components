import React, { useContext, useRef, useState } from 'react';
import { Dimensions, Platform, FlatList, StatusBar } from 'react-native';
import { Button, HelperText, List } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import JMSStyles from '../styles';
import ScreenWrapper from '../ScreenWrapper';
import NestedOptionPicker from './NestedOptionPicker';
import OptionSheet from './OptionSheet';
import { localized } from '../Localization/Localization';
import { HeaderHeightContext } from '@react-navigation/elements';
import { EmptyState, ErrorState, LoadingState } from '../States/States';
import ButtonWrapper from '../ButtonWrapper/ButtonWrapper';
import ChipList from '../ChipList/ChipList';
import { appTheme } from '../Theme/appTheme';

const WINDOW_HEIGHT = Dimensions.get('window').height;

const APPROX_STATUSBAR_HEIGHT = Platform.select({
    android: StatusBar.currentHeight + appTheme.spacing.x5 ?? 0,
    ios: 0,
});

/**
 * `readOnly` (additive; the partner console) shows the picked options as plain chips: nothing to pick,
 * remove or open — no «pick» button, no option sheet, and no help text, which tells whoever picks how to
 * pick. With `isDisabled` as well, the chips are disabled.
 *
 * With no option to show, the sheet says why, never an endless, unnamed wait (MD3 Loading indicator: a wait names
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
    chipListTitle = localized('Categories'),
    titleStyle,
    helperTextStyle,
    buttonWrapperStyle,
    onShowActionSheetPress,
    chipListOptionTitle,
    onPress,
    onNavigation = false,
}) {
    const actionSheetRef = useRef();
    const insets = useSafeAreaInsets();
    // `useHeaderHeight()` throws outside a navigator with a header, which took
    // down every form embedding this picker in a plain view (C-25).
    const HEADER_HEIGHT = useContext(HeaderHeightContext) ?? 0;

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

    const handlePickButtonPress = () => {
        onPress(selectedOptions);
        hideActionSheet();
    };

    const showActionSheet = () => {
        if (options?.length === 0 && onNavigation) {
            onNavigation();
        } else {
            setSelectedOptions(preSelectedOptions);
            onShowActionSheetPress?.();
            actionSheetRef.current.show();
        }
    };

    const hideActionSheet = () => actionSheetRef.current.hide();
    const actionSheetHeight =
        Platform.OS === 'ios' ? WINDOW_HEIGHT - HEADER_HEIGHT : WINDOW_HEIGHT - insets.top - APPROX_STATUSBAR_HEIGHT;

    return (
        <>
            <ScreenWrapper.Section title={chipListTitle} titleStyle={titleStyle}>
                <ChipList
                    isDisabled={isDisabled}
                    options={preSelectedOptions.map((option) =>
                        chipListOptionTitle ? chipListOptionTitle(option) : option.title
                    )}
                    onPress={readOnly ? null : showActionSheet}
                    onClose={isChipRemoveable && !readOnly ? handleRemoveChip : null}
                    chipStyle={{ marginBottom: appTheme.spacing.x2 }}
                />
                {readOnly ? null : (
                    <ButtonWrapper
                        title={addButtonTitle}
                        isDisabled={isDisabled}
                        onPress={showActionSheet}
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
                <OptionSheet
                    ref={actionSheetRef}
                    statusBarTranslucent={false}
                    drawUnderStatusBar={false}
                    springOffset={50}
                    defaultOverlayOpacity={0.3}
                    gestureEnabled
                    containerStyle={{
                        paddingBottom: insets.bottom,
                        height: actionSheetHeight,
                    }}
                >
                    {options?.length ? (
                        <FlatList
                            data={options}
                            renderItem={({ item }) => (
                                <NestedOptionPicker
                                    isDisabled={isDisabled}
                                    option={item}
                                    selectedOptions={selectedOptions}
                                    multiple={multiple}
                                    onOptionPress={handleOptionPress}
                                />
                            )}
                            keyExtractor={(item) => item.id}
                        />
                    ) : isLoadingOptions ? (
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

                    <Button
                        mode="outlined"
                        uppercase
                        style={[JMSStyles.button, JMSStyles.buttonWithInset, { marginBottom: APPROX_STATUSBAR_HEIGHT }]}
                        disabled={isDisabled}
                        onPress={handlePickButtonPress}
                    >
                        {localized('pick')}
                    </Button>
                </OptionSheet>
            )}
        </>
    );
}

export default OptionPickerActionSheet;
