import React, { useRef, useMemo, useCallback } from 'react';

import BottomSheet, { BottomSheetFooter } from '@jmstechnologiesinc/bottom-sheet';
import { localized } from '../../Localization/Localization';
import { LocationListItem, LOCATION_LIST_ITEM } from '../../LocationListItem/LocationListItem';
import { appTheme } from '../../Theme/appTheme';

import { Button } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import LinearProgress from '../../LinearProgress/LinearProgress';
import JMSStyles from '../../styles';

const AddressSelectionSheet = ({ currentMapAdress, onSaveLocation, isLoading, buttonWithBottomInset = true }) => {
    const sheetRef = useRef(null);
    const snapPoints = useMemo(() => ['25%'], []);
    const insets = useSafeAreaInsets();
    const isInsetsBottom = insets.bottom === 0 ? appTheme.spacing.x4 : insets.bottom;
    const isDisabled = currentMapAdress?.formattedAddress === undefined || isLoading === true;

    const containerStyle = [
        {
            paddingTop: insets.top,
            paddingBottom: isInsetsBottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
            marginTop: insets.top,
        },
    ];

    const renderFooter = useCallback(
        (props) => (
            <BottomSheetFooter {...props} bottomInset={24}>
                <Button
                    loading={isLoading}
                    disabled={isDisabled}
                    mode="contained"
                    onPress={onSaveLocation}
                    style={[JMSStyles.button, buttonWithBottomInset ? JMSStyles.buttonWithInset : null]}
                >
                    {localized('confirmYourLocation')}
                </Button>
            </BottomSheetFooter>
        ),
        [isLoading, isDisabled, currentMapAdress]
    );

    return (
        <BottomSheet
            ref={sheetRef}
            index={0}
            snapPoints={snapPoints}
            enableDynamicSizing={false}
            containerStyle={containerStyle}
            backgroundStyle={{
                flex: 1,
                backgroundColor: appTheme.colors.background,
                shadowColor: '#000',
                shadowOffset: {
                    width: 0,
                    height: 2,
                },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 10,
            }}
            handleStyle={{
                backgroundColor: appTheme.colors.background,
            }}
            footerComponent={renderFooter}
        >
            {isLoading ? (
                <>
                    <LinearProgress
                        indeterminate
                        style={{
                            position: 'absolute',
                            left: appTheme.spacing.x4,
                            right: appTheme.spacing.x4,
                            top: appTheme.spacing.x10,
                        }}
                    />
                </>
            ) : (
                <LocationListItem
                    title={currentMapAdress?.formattedAddress || localized('markYourCurrentLocation')}
                    variant={LOCATION_LIST_ITEM.currentLocation}
                    isShowRightIcon={false}
                />
            )}
        </BottomSheet>
    );
};

export default AddressSelectionSheet;
