import React, { useRef, useEffect, useImperativeHandle, useMemo } from 'react';
import { Platform } from 'react-native';
import { GooglePlacesAutocomplete } from '@jmstechnologiesinc/react-native-google-places-autocomplete';
import { CountryList } from '@jmstechnologiesinc/react-native-phone-input';
import { HelperText, TextInput } from 'react-native-paper';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { Config } from '../Config';
import { useInstantWait } from '../useInstantWait';

// Read when the search is drawn, not when this module loads: the phone package imports this library's barrel back,
// so its list may not be exported yet while the modules load.
const countryComponents = () => CountryList.map(({ iso2 }) => `country:${iso2}`).join('|');

/**
 * A place picked from Google's suggestions. By default its input is a search bar under the section's `title`.
 * `mode="outlined"`, a form's field: an outlined text field labelled `title`, as the form's other fields
 * (`mode="outlined"`), through the places library's `textInputProps.InputComp`; its trailing clear icon does what the
 * search bar's does (`onClear`).
 *
 * `loading`, a wait the chosen place started (what it is for is read): the search bar's own loading indicator in
 * place of its clear icon (Paper Searchbar `loading`), drawn only past MD3's instant wait (m3.material.io, Loading
 * indicator › Usage: «Instant (under 200ms) No indicator»), and the field marked busy meanwhile (owner, 2026-12-13).
 *
 * `onChangeText(text)`: the person typed, so the text is no longer the place picked (`value`); the host drops its
 * place until a suggestion is picked again (daxir-qa #230). Only typing tells it: the places library also changes the
 * text itself (on its first render, and to show `value`). A host that answers by emptying `value` keeps what is being
 * typed on screen.
 *
 * The places searched are in the countries of the phone field's list (the package's `CountryList`, FormPhoneNumber):
 * one list for both (owner, 2026-12-19, daxir-qa #170).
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
    onChangeText,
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

    // Typing happens in a focused field; the text the person typed since the host's last `value`, or null.
    const isFocusedRef = useRef(false);
    const typedRef = useRef(null);

    useEffect(() => {
        // The host dropping its place because of what is typed must not erase it.
        if (value === '' && typedRef.current !== null) return;
        typedRef.current = null;
        ref.current.setAddressText(value);
    }, [value]);

    // daxir-qa #238: choosing a suggestion, the places library blurs its own input (`_onPress` → `_onBlur` →
    // `inputRef.current.blur()`), and on the web the focus falls to the page's body. The focus goes back to the field
    // through the library's public `focus()` (WAI-ARIA APG Combobox: DOM focus stays on the combobox). Only the web: on
    // a phone, focusing the field would raise the keyboard the choice just put away.
    const onSuggestionPress = (data, details) => {
        onPress?.(data, details);
        if (Platform.OS === 'web') ref.current?.focus();
    };

    const onTextChange = (text) => {
        if (!isFocusedRef.current || text === value) return;
        typedRef.current = text;
        onChangeText?.(text);
    };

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
    // The places library hands these to Paper's Searchbar, which draws its loading indicator for them. Its icon and
    // clear buttons are named from the catalogue through Searchbar's own props, not by Paper's English defaults
    // «search» and «clear» (WCAG 2.2 SC 4.1.2; daxir-qa #173, #238), as FormSearchPicker names its own.
    const searchbarProps = {
        loading: isLoadingShown,
        'aria-busy': Boolean(loading),
        searchAccessibilityLabel: localized('search'),
        clearAccessibilityLabel: localized('clearField'),
    };

    return (
        <ScreenWrapper.Section title={outlined ? undefined : localized(title)}>
            <GooglePlacesAutocomplete
                ref={ref}
                predefinedPlaces={gpsPlaces}
                predefinedPlacesAlwaysVisible
                icon={icon}
                placeholder={placeholder}
                onPress={onSuggestionPress}
                onClear={onClear}
                textInputProps={{
                    autoCapitalize: 'none',
                    autoCorrect: false,
                    onFocus: () => {
                        isFocusedRef.current = true;
                        onFocus?.();
                    },
                    onBlur: () => {
                        isFocusedRef.current = false;
                        onBlur?.();
                    },
                    onChangeText: onTextChange,
                    ...(outlined ? outlinedInputProps : searchbarProps),
                }}
                // Places API (New) Autocomplete, on the phone and on the web alike: it answers browsers directly, so no
                // proxy. The host's key (Config: react-native-config on the phone, configureComponents on the web),
                // never one written here: each environment restricts its own.
                query={{
                    key: Config.GOOGLE_GEO_CODER_PLACE_API,
                    components: countryComponents(),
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
