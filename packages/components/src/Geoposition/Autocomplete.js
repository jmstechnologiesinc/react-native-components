import React, { useRef, useState } from 'react';

import { Keyboard, StyleSheet } from 'react-native';

import ListSection from '../List/ListSection';
import { localized } from '../Localization/Localization';
import ScreenWrapper from '../ScreenWrapper';
import AutoCompleteInput from '../AutoCompleteInput';
import LinearProgress from '../LinearProgress/LinearProgress';

import { LocationListItem } from '../LocationListItem/LocationListItem';

import { LocationRefusedBanner, useLocationRefused } from './LocationRefused';
import RecentLocations from './RecentLocations';
import { LOCATE_FAILURE, locateDevice } from './utils';

/**
 * `pending` names the wait of a place picked from the search (the label of the process, or null when none): the
 * fields stay with the pick in them and the wait is a linear indicator along their bottom edge, over nothing it hides
 * (m3.material.io, Progress indicators › Placement: along the edge of the container that is loading; › Accessibility:
 * a label naming the process). A saved address's wait is its own row's (`pendingRecentLocationId`). While either is on
 * its way, another pick is not sent.
 */
const Autocomplete = ({
    originAutoCompleteInputTitle,
    dropoffAutoCompleteInputTitle,
    originAutoCompleteInputIcon,
    dropOffAutoCompleteInputIcon,
    currentLocationTitle,
    recentLocationTitle,
    originLocationPlaceHolder,
    destinationLocationPlaceHolder,
    originLocation,
    dropoffLocation,
    currentLocation,
    recentLocations,
    recentLocationVariant,
    currentLocationIconColor,
    currentLocationVariant,
    isCurrentLocationVisible,
    isRecentLocationVisible,
    isDropoffLocationInputVisible,
    pendingRecentLocationId,
    pendingRecentLocationLabel,
    pending = null,
    onRecentLocationPress,
    onOriginLocationPress,
    onDropoffLocationPress,
    removeDropoffLocation,
    removeOriginLocation,
    onMapPicker,
    predefinedPlaces = true,
    isShowMapPicker = false,
    withScrollView = false,
}) => {
    // One permission flow (messaging program A1): nothing is asked when the screen opens; the person's «Use GPS
    // location» asks at that moment, a refusal shows the banner with the other way on (typing the address), and a
    // position the device cannot tell is the search's own error.
    const [isLocationPermissionDenied, setLocationRefused] = useLocationRefused();
    const [locateError, setLocateError] = useState(null);
    const originInputRef = useRef(null);
    const [isOriginFocused, setIsOriginFocused] = useState(false);
    const [isDestinationFocused, setIsDestinationFocused] = useState(false);

    const isFocused = isOriginFocused === true || isDestinationFocused === true;
    const isPickPending = Boolean(pending) || (pendingRecentLocationId ?? null) !== null;

    const processAutoCompleteInput = async (data, onLocationPress) => {
        if (isPickPending) {
            return;
        }
        setLocateError(null);
        if (data.isPredefinedPlace) {
            let coords;
            try {
                coords = await locateDevice();
            } catch (error) {
                if (error.message === LOCATE_FAILURE.refused) setLocationRefused(true);
                else setLocateError(localized('locationUnavailable'));
                return;
            }
            onLocationPress({ latitude: coords.latitude, longitude: coords.longitude });
        } else {
            onLocationPress(data);
        }
    };

    const onOriginAutoCompleteInputPress = (data) => processAutoCompleteInput(data, onOriginLocationPress);
    const onDropoffAutoCompleteInputPress = (data) => processAutoCompleteInput(data, onDropoffLocationPress);

    const onRecentLocationPressWrapper = (data) => {
        if (isPickPending) {
            return;
        }
        onRecentLocationPress(data);
        Keyboard.dismiss();
    };

    const onCallMapPicker = () => {
        onMapPicker(isOriginFocused ? 'originLocation' : 'dropoffLocation');
        setIsOriginFocused(false);
        setIsDestinationFocused(false);
        Keyboard.dismiss();
    };

    return (
        <>
            <ScreenWrapper withScrollView={withScrollView} keyboardShouldPersistTaps={'handled'}>
                {/* The message is MD3's card (StatusBanner), the first content of the screen inside its margins. */}
                {isLocationPermissionDenied === true ? (
                    <ScreenWrapper.Section withPaddingHorizontal>
                        <LocationRefusedBanner onTypeAddress={() => originInputRef.current?.focus()} />
                    </ScreenWrapper.Section>
                ) : null}
                <ScreenWrapper.Container>
                    <AutoCompleteInput
                        ref={originInputRef}
                        error={locateError}
                        title={originAutoCompleteInputTitle}
                        icon={originAutoCompleteInputIcon}
                        value={originLocation?.formattedAddress}
                        placeholder={originLocationPlaceHolder}
                        locationPermissionStatus={isLocationPermissionDenied}
                        predefinedPlaces={predefinedPlaces}
                        showMapPicker={isShowMapPicker}
                        onClear={removeOriginLocation}
                        onPress={onOriginAutoCompleteInputPress}
                        onCallMapPicker={onCallMapPicker}
                        onFocus={() => {
                            setIsOriginFocused(true);
                        }}
                        onBlur={() => {
                            setIsOriginFocused(false);
                        }}
                    />

                    {isDropoffLocationInputVisible && !isOriginFocused ? (
                        <AutoCompleteInput
                            title={dropoffAutoCompleteInputTitle}
                            icon={dropOffAutoCompleteInputIcon}
                            value={dropoffLocation?.formattedAddress}
                            locationPermissionStatus={isLocationPermissionDenied}
                            placeholder={destinationLocationPlaceHolder}
                            predefinedPlaces={true}
                            showMapPicker={isShowMapPicker}
                            showGps={false}
                            onClear={removeDropoffLocation}
                            onCallMapPicker={onCallMapPicker}
                            onPress={onDropoffAutoCompleteInputPress}
                            onFocus={() => {
                                setIsDestinationFocused(true);
                            }}
                            onBlur={() => {
                                setIsDestinationFocused(false);
                            }}
                        />
                    ) : null}
                    {pending ? (
                        <LinearProgress indeterminate accessibilityLabel={pending} style={styles.bottomEdge} />
                    ) : null}
                </ScreenWrapper.Container>

                {isCurrentLocationVisible && isFocused === false && currentLocation?.id ? (
                    <ListSection title={localized(currentLocationTitle)}>
                        <LocationListItem
                            title={currentLocation?.formattedAddress}
                            description={currentLocation.vicinity}
                            iconColor={currentLocationIconColor}
                            variant={currentLocationVariant}
                        />
                    </ListSection>
                ) : null}

                {isRecentLocationVisible && isFocused === false && recentLocations?.length > 0 ? (
                    <RecentLocations
                        title={recentLocationTitle}
                        locations={recentLocations.filter((recent) => recent.id !== currentLocation?.id)}
                        variant={recentLocationVariant}
                        pendingLocationId={pendingRecentLocationId}
                        pendingLabel={pendingRecentLocationLabel}
                        onPress={onRecentLocationPressWrapper}
                    />
                ) : null}
            </ScreenWrapper>
        </>
    );
};

// Out of the flow, so the fields do not move when the wait starts or ends.
const styles = StyleSheet.create({
    bottomEdge: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
    },
});

export default Autocomplete;
