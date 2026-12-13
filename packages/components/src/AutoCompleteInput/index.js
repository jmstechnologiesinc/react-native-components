import React, { useRef, useEffect, useImperativeHandle, useMemo } from 'react';
import { GooglePlacesAutocomplete } from '@jmstechnologiesinc/react-native-google-places-autocomplete';
import { HelperText, TextInput } from 'react-native-paper';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { Config } from '../Config';
import { useInstantWait } from '../useInstantWait';

/**
 * A place picked from Google's suggestions. By default its input is a search bar under the section's `title`.
 * `mode="outlined"`, a form's field: an outlined text field labelled `title`, as the form's other fields
 * (`mode="outlined"`), through the places library's `textInputProps.InputComp`; its trailing clear icon does what the
 * search bar's does (`onClear`).
 *
 * `loading`, a wait the chosen place started (what it is for is read): the search bar's own loading indicator in
 * place of its clear icon (Paper Searchbar `loading`), drawn only past MD3's instant wait (m3.material.io, Loading
 * indicator › Usage: «Instant (under 200ms) No indicator»), and the field marked busy meanwhile (owner, 2026-12-13).
 */
const AutoCompleteInput = ({
    title,
    mode,
    placeholder,
    icon,
    value = '',
    predefinedPlaces = true,
    showMapPicker = false,
    showGps = true,
    onPress,
    onFocus,
    onBlur,
    onClear,
    locationPermissionStatus,
    onCallMapPicker,
    error,
    loading = false,
    ref: hostRef,
}) => {
    const ref = useRef(null);
    const isLoadingShown = useInstantWait(loading);
    // The host takes the focus to the search (a banner's «Enter a new location», messaging program A1).
    useImperativeHandle(hostRef, () => ({ focus: () => ref.current?.focus() }), []);

    useEffect(() => {
        ref.current.setAddressText(value);
    }, [value]);

    // The places library clears its suggestions whenever `predefinedPlaces` changes identity, so the list keeps its
    // identity across renders: a new array on every render erased the suggestions when a screen re-rendered on the
    // input's blur, before a click on the web reached the row (daxir-qa #336).
    const isGpsPlaceShown = !locationPermissionStatus && Boolean(predefinedPlaces);
    const gpsPlaceDescription = localized('useGPSLocation');
    const gpsPlaces = useMemo(
        () => (isGpsPlaceShown ? [{ description: gpsPlaceDescription, isPredefinedPlace: true }] : []),
        [isGpsPlaceShown, gpsPlaceDescription]
    );

    const outlined = mode === 'outlined';
    const outlinedInputProps = outlined
        ? {
              InputComp: TextInput,
              mode: 'outlined',
              label: localized(title),
              right: value ? (
                  <TextInput.Icon icon="close" accessibilityLabel={localized('clearField')} onPress={onClear} />
              ) : undefined,
          }
        : null;
    // The places library hands these to Paper's Searchbar, which draws its loading indicator for them.
    const searchbarProps = { loading: isLoadingShown, 'aria-busy': Boolean(loading) };

    return (
        <ScreenWrapper.Section title={outlined ? undefined : localized(title)}>
            <GooglePlacesAutocomplete
                ref={ref}
                predefinedPlaces={gpsPlaces}
                predefinedPlacesAlwaysVisible
                icon={icon}
                placeholder={placeholder}
                onPress={onPress}
                onClear={onClear}
                textInputProps={{
                    autoCapitalize: 'none',
                    autoCorrect: false,
                    onFocus: () => {
                        onFocus?.();
                    },
                    onBlur: () => {
                        onBlur?.();
                    },
                    ...(outlined ? outlinedInputProps : searchbarProps),
                }}
                // Places API (New) Autocomplete, on the phone and on the web alike: it answers browsers directly, so no
                // proxy. The host's key (Config: react-native-config on the phone, configureComponents on the web),
                // never one written here: each environment restricts its own.
                query={{
                    key: Config.GOOGLE_GEO_CODER_PLACE_API,
                    components: 'country:us|country:pa|country:do',
                }}
                listViewDisplayed="true"
                returnKeyType="search"
                fetchDetails={false}
                autoFillOnNotFound={true}
                showGps={showGps}
                showMapPicker={showMapPicker}
                onCallMapPicker={onCallMapPicker}
            />
            {/* What the search met (the device could not tell where it is): the field's error, under it and
                announced (MD3 Text fields › Error; messaging program A1). */}
            {error ? (
                <HelperText type="error" visible role="alert" testID="auto-complete-input-error">
                    {error}
                </HelperText>
            ) : null}
        </ScreenWrapper.Section>
    );
};

export default AutoCompleteInput;
