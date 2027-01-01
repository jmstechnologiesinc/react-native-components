import React, { useRef, useEffect, useImperativeHandle, useMemo } from 'react';
import { GooglePlacesAutocomplete } from '@jmstechnologiesinc/react-native-google-places-autocomplete';
import { CountryList } from '@jmstechnologiesinc/react-native-phone-input';
import { TextInput } from 'react-native-paper';
import { FieldBlock, FieldSupportingText } from '../Form/FormField';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { Config } from '../Config';
import { useInstantWait } from '../useInstantWait';

// Read when the search is drawn, not when this module loads: the phone package imports this library's barrel back,
// so its list may not be exported yet while the modules load.
const countryComponents = () => CountryList.map(({ iso2 }) => `country:${iso2}`).join('|');

/**
 * A place picked from Google's suggestions, in a section of its own (`PlaceSearch` is its input). By default its input is a search bar under the section's `title`.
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
 * `field` and `errors` (`{field, code, message?}`), in a form: the search is that field of it, with the server's error
 * under it (`FieldSupportingText`). `error`, a text: what the search itself met
 * (the device could not tell where it is), on that same line, in a form or not (MD3 Text fields › Error; messaging
 * program A1). `highlighted`: the address changed, said on that same line («Changed»; owner, 2027-01-01). `children`: the fields that follow the address, in its same section (owner, 2026-12-31).
 *
 * The places searched are in the countries of the phone field's list (the package's `CountryList`, FormPhoneNumber):
 * one list for both (owner, 2026-12-19, daxir-qa #170).
 */
const AutoCompleteInput = ({ title, mode, error, field, errors, highlighted = false, children, ...search }) => (
    <ScreenWrapper.Section title={mode === 'outlined' ? undefined : localized(title)}>
        {/* The search and its line are one field: its space is every field's (`FieldBlock`, Paper's example). */}
        <FieldBlock>
            <PlaceSearch title={title} mode={mode} {...search} />
            {field || error ? (
                <FieldSupportingText field={field} errors={errors} error={error} highlighted={highlighted} />
            ) : null}
        </FieldBlock>
        {children}
    </ScreenWrapper.Section>
);

// The search itself. It hands its host its `ref` before the fields after it hand theirs, so in a form it registers in
// its place, and the focus goes to the first field refused from top to bottom (FormFieldRefsContext).
const PlaceSearch = ({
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
        <GooglePlacesAutocomplete
            ref={ref}
            predefinedPlaces={gpsPlaces}
            predefinedPlacesAlwaysVisible
            icon={icon}
            placeholder={placeholder}
            onPress={onPress}
            onClear={onClear}
            textInputProps={{
                // The title is drawn beside the input, not tied to it: it names it (WCAG 2.2 SC 4.1.2; FormField).
                accessibilityLabel: localized(title),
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
    );
};

export default AutoCompleteInput;
