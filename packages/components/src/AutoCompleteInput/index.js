import React, { useRef, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { GooglePlacesAutocomplete } from '@jmstechnologiesinc/react-native-google-places-autocomplete';
import { CountryList } from '@jmstechnologiesinc/react-native-phone-input';
import { TextInput } from 'react-native-paper';
import FormField, { FieldBlock, FieldSupportingText } from '../Form/FormField';
import { CatalogWait } from '../Form/FormVehicleInfo';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { Config } from '../Config';
import { useInstantWait } from '../useInstantWait';

// Read when the search is drawn, not when this module loads: the phone package imports this library's barrel back,
// so its list may not be exported yet while the modules load.
const countryComponents = () => CountryList.map(({ iso2 }) => `country:${iso2}`).join('|');

/**
 * A place picked from Google's suggestions. Where finding one place is what the screen is for, and picking it is all
 * there is to do (a delivery address), a search bar under its `title`, in a section of its own, its suggestions in the
 * page.
 *
 * `mode="outlined"`, where the address is an answer of a form (a sign-up, a trip): the form's own field (`FormField`),
 * labelled `title` and in no section, since it stands in its form's (as `PhoneNumberField`), its suggestions a menu of
 * it that moves nothing (the places library's `floatingList`). MD3 keeps both apart: a search finds content, a form
 * asks with text fields of one kind, and a text field with a menu is its autocomplete (m3.material.io, Search › Usage;
 * Text fields › Usage; Menus › Searching and filtering; owner, 2027-01-02). Left with a text that is no place picked,
 * it says so: the host keeps only a picked one.
 *
 * `loading`, a wait the chosen place started (what it is for is read): the input's loading indicator in place of its
 * clear icon (Paper Searchbar `loading`), drawn only past MD3's instant wait (m3.material.io, Loading
 * indicator › Usage: «Instant (under 200ms) No indicator»), and the field marked busy meanwhile (owner, 2026-12-13).
 *
 * `onChangeText(text)`: the person typed, so the text is no longer the place picked (`value`); the host drops its
 * place until a suggestion is picked again (daxir-qa #230). Only typing tells it. A host that answers by emptying
 * `value` keeps what is being typed on screen. A form's clear icon tells it too, with an empty text (`FormField`
 * `clearable`); `onClear` is the search bar's.
 *
 * `field` and `errors` (`{field, code, message?}`), in a form: the search is that field of it, with the server's error
 * under it (`FieldSupportingText`). `error`, a text: what the search itself met
 * (the device could not tell where it is), on that same line, in a form or not (MD3 Text fields › Error; messaging
 * program A1). `highlighted`: the address changed, said on that same line («Changed»; owner, 2027-01-01).
 *
 * The places searched are in the countries of the phone field's list (the package's `CountryList`, FormPhoneNumber):
 * one list for both (owner, 2026-12-19, daxir-qa #170).
 */
const AutoCompleteInput = ({ title, mode, error, field, errors, highlighted = false, ...search }) =>
    mode === 'outlined' ? (
        <PlaceSearch title={title} formField={{ field, errors, error, highlighted }} {...search} />
    ) : (
        <ScreenWrapper.Section title={localized(title)}>
            {/* The search and its line are one field: its space is every field's (`FieldBlock`, Paper's example). */}
            <FieldBlock>
                <PlaceSearch title={title} {...search} />
                {field || error ? (
                    <FieldSupportingText field={field} errors={errors} error={error} highlighted={highlighted} />
                ) : null}
            </FieldBlock>
        </ScreenWrapper.Section>
    );

// The search itself: with `formField`, what its form says of it, its input is the form's field.
const PlaceSearch = ({
    title,
    formField,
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

    // The text the person typed since the host's last `value`, or null.
    const typedRef = useRef(null);
    // The person left the field with a text typed and no suggestion picked for it.
    const [isLeftUnpicked, setIsLeftUnpicked] = useState(false);

    useEffect(() => {
        // The host dropping its place because of what is typed must not erase it.
        if (value === '' && typedRef.current !== null) return;
        typedRef.current = null;
        setIsLeftUnpicked(false);
        ref.current.setAddressText(value);
    }, [value]);

    const onTextChange = (text) => {
        typedRef.current = text;
        onChangeText?.(text);
    };

    const onPlacePress = (place, ...details) => {
        typedRef.current = null;
        setIsLeftUnpicked(false);
        // «Use GPS location» is what the person asks for, no address: a form's field shows the one its host holds, and
        // the device's once the host has it.
        if (formField && place.isPredefinedPlace) ref.current.setAddressText(value);
        onPress?.(place, ...details);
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

    // What the places library hands its input. A form's is the form's own field, with all it says and draws; the browser
    // fills in no address of its own, which would be no place picked. Else Paper's Searchbar, which draws its own
    // loading indicator; its icon and clear buttons are named from the catalogue through its own props, not by Paper's
    // English defaults «search» and «clear» (WCAG 2.2 SC 4.1.2; daxir-qa #173, #238), as FormSearchPicker names its own.
    const inputProps = formField
        ? {
              ...formField,
              InputComp: FormField,
              mode: 'outlined',
              label: localized(title),
              error: isLeftUnpicked ? localized('pickAddressFromList') : formField.error,
              leadingIcon: icon,
              clearable: true,
              autoComplete: 'off',
              right: isLoadingShown ? <TextInput.Icon icon={CatalogWait} /> : undefined,
          }
        : {
              loading: isLoadingShown,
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
            floatingList={Boolean(formField)}
            onPress={onPlacePress}
            onClear={onClear}
            textInputProps={{
                // The title is drawn beside the input, not tied to it: it names it (WCAG 2.2 SC 4.1.2; FormField).
                accessibilityLabel: localized(title),
                autoCapitalize: 'none',
                autoCorrect: false,
                'aria-busy': Boolean(loading),
                onFocus: () => {
                    setIsLeftUnpicked(false);
                    onFocus?.();
                },
                onBlur: () => {
                    setIsLeftUnpicked(Boolean(typedRef.current?.trim()));
                    onBlur?.();
                },
                onChangeText: onTextChange,
                ...inputProps,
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
