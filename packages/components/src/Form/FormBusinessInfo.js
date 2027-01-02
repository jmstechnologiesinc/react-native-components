import React from 'react';

import { Chip } from 'react-native-paper';

import { FIELD_MAX_LENGTH, MATERIAL_ICONS } from '@jmstechnologiesinc/commons';
import { VENDOR_INDUSTRIES_MAPPING, VENDOR_INDUSTRIES } from '@jmstechnologiesinc/vendor';

import ScreenWrapper from '../ScreenWrapper';
import AutoCompleteInput from '../AutoCompleteInput';
import ChipRow from '../ChipRow/ChipRow';
import { localized } from '../Localization/Localization';
import OptionPickerActionSheet from '../OptionPicker/OptionPickerActionSheet';

import SecretInputText, { maskedAutoComplete } from './SecretInputText';
import FormField, { isHighlighted, useFormFieldRef } from './FormField';

export const INDUSTRY_LIST = [
    {
        title: VENDOR_INDUSTRIES_MAPPING.Restaurant.title,
        id: VENDOR_INDUSTRIES.Restaurant,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.DomincanBodega.title,
        description: VENDOR_INDUSTRIES_MAPPING.DomincanBodega.description,
        id: VENDOR_INDUSTRIES.DomincanBodega,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.StreetFoodCart.title,
        description: VENDOR_INDUSTRIES_MAPPING.StreetFoodCart.description,
        id: VENDOR_INDUSTRIES.StreetFoodCart,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.GroceryGourmet.title,
        description: VENDOR_INDUSTRIES_MAPPING.GroceryGourmet.description,
        id: VENDOR_INDUSTRIES.GroceryGourmet,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.Liquor.title,
        description: VENDOR_INDUSTRIES_MAPPING.Liquor.description,
        id: VENDOR_INDUSTRIES.Liquor,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.Convinience.title,
        description: VENDOR_INDUSTRIES_MAPPING.Convinience.description,
        id: VENDOR_INDUSTRIES.Convinience,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.CoffeShop.title,
        description: VENDOR_INDUSTRIES_MAPPING.CoffeShop.description,
        id: VENDOR_INDUSTRIES.CoffeShop,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.Pharmacy.title,
        id: VENDOR_INDUSTRIES.Pharmacy,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.Flower.title,
        id: VENDOR_INDUSTRIES.Flower,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.PetSupplies.title,
        id: VENDOR_INDUSTRIES.PetSupplies,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.BeautyPersonalCare.title,
        id: VENDOR_INDUSTRIES.BeautyPersonalCare,
    },

    {
        title: VENDOR_INDUSTRIES_MAPPING.ToysGames.title,
        id: VENDOR_INDUSTRIES.ToysGames,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.Electronics.title,
        id: VENDOR_INDUSTRIES.Electronics,
    },
    {
        title: VENDOR_INDUSTRIES_MAPPING.CellPhones.title,
        id: VENDOR_INDUSTRIES.CellPhones,
    },
];

/**
 * The server's field names (C-25) of the inputs the form draws by default for the store itself, in their order: a host
 * that lists the errors no input shows leaves these out, from this one list (daxir-qa #524). The contact and tax fields
 * are not here: each host decides whether they are drawn (`showPhoneNumber`, `showEmail`, `showTIN`).
 */
export const BUSINESS_INFO_FIELDS = Object.freeze([
    'title',
    'description',
    'website',
    'industries',
    'location',
    'line2',
]);

// The data MD3's own contact form gives an icon, and the ones it draws (Text fields › Guidelines; owner, 2027-01-02).
// The store's address has its search's.
const CONTACT_ICONS = Object.freeze({
    company: 'briefcase-outline',
    address: 'home-outline',
    phone: MATERIAL_ICONS.call,
    email: 'email-outline',
});

const FormBusinessInfo = ({
    isDisabled,
    readOnly = false,
    highlightFields,
    errors,
    title = localized('businessDetails'),
    description,
    storeTitle,
    location,
    line2,
    showWebsite = true,
    showPhoneNumber = true,
    showEmail = true,
    showTIN = false,
    tin,
    // P-3: the merchant's legal entity, shown with the tax id. `tinOnFile` is the stored tin as the server
    // answers it (masked); `taxIdTypeLabel` names its kind (EIN, RNC, RUC).
    legalName,
    taxAddress,
    taxIdTypeLabel,
    tinOnFile,
    website,
    phoneNumber,
    // `{ label, onPress }`: a value the field can take in one press, offered under it as an MD3 suggestion chip
    // (m3.material.io, Chips: «suggestion chips help narrow a user's intent by presenting dynamically generated
    // suggestions»). The field stays as the store left it until the chip is pressed; the suggestion goes below the
    // phone field, the one new prop the owner allowed on this form (owner, 2026-12-19 and 2026-12-20, daxir-qa #406).
    phoneNumberSuggestion,
    email,
    inputActionHandler,
    industries,
}) => {
    // `readOnly` (the console) shows the values without letting them change; it is
    // not `isDisabled` (the app), which greys the fields out.
    const disabled = Boolean(isDisabled);
    // The search has no read-only state: the console (readOnly) and a locked store (isDisabled) keep a field.
    const isAddressLocked = readOnly || disabled;
    // The address search is no FormField: it registers here, or a refused address would not get the focus.
    const locationRef = useFormFieldRef('location');
    // The floor completes the address, in its same section, searched or locked.
    const floorField = (
        <FormField
            mode="outlined"
            field="line2"
            errors={errors}
            highlighted={isHighlighted(highlightFields, 'line2')}
            disabled={disabled}
            readOnly={readOnly}
            label={localized('floorSuite')}
            value={line2}
            autoCapitalize="characters"
            autoCorrect={false}
            clearable
            onChangeText={(text) => inputActionHandler('line2', text)}
        />
    );
    const contactSection = (
        <ScreenWrapper.Section title={localized('contactDetails')}>
            {showPhoneNumber ? (
                <>
                    <FormField
                        mode="outlined"
                        field="phoneNumber"
                        errors={errors}
                        highlighted={isHighlighted(highlightFields, 'phoneNumber')}
                        disabled={disabled}
                        readOnly={readOnly}
                        label={localized('phoneNumber')}
                        value={phoneNumber}
                        keyboardType="numeric"
                        leadingIcon={CONTACT_ICONS.phone}
                        clearable
                        onChangeText={(text) => inputActionHandler('phoneNumber', text)}
                        helper={localized('helpTextStorePhoneNumber')}
                    />
                    {phoneNumberSuggestion && !readOnly && !disabled ? (
                        <ChipRow>
                            <Chip mode="outlined" onPress={phoneNumberSuggestion.onPress} testID="phone-suggestion">
                                {phoneNumberSuggestion.label}
                            </Chip>
                        </ChipRow>
                    ) : null}
                </>
            ) : null}
            {showEmail ? (
                <FormField
                    mode="outlined"
                    field="email"
                    errors={errors}
                    highlighted={isHighlighted(highlightFields, 'email')}
                    disabled={disabled}
                    readOnly={readOnly}
                    label={localized('email')}
                    value={email}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    leadingIcon={CONTACT_ICONS.email}
                    clearable
                    onChangeText={(text) => inputActionHandler('email', text)}
                    helper={localized('helpTextStoreEmail')}
                />
            ) : null}
        </ScreenWrapper.Section>
    );
    const taxSection = (
        <ScreenWrapper.Section title={localized('taxDetails')}>
            <FormField
                mode="outlined"
                field="legalName"
                errors={errors}
                highlighted={isHighlighted(highlightFields, 'legalName')}
                disabled={disabled}
                readOnly={readOnly}
                label={localized('legalBusinessName')}
                value={legalName}
                autoCapitalize="words"
                // The company's name, not the person's: the browser offers none of its saved ones.
                autoComplete="off"
                leadingIcon={CONTACT_ICONS.company}
                clearable
                onChangeText={(text) => inputActionHandler('legalName', text)}
                helper={localized('helpTextLegalBusinessName')}
            />
            <FormField
                input={SecretInputText}
                mode="outlined"
                field="tin"
                errors={errors}
                highlighted={isHighlighted(highlightFields, 'tin')}
                disabled={disabled}
                readOnly={readOnly}
                label={
                    taxIdTypeLabel
                        ? `${localized('taxIdentificationNumber')} (${taxIdTypeLabel})`
                        : localized('taxIdentificationNumber')
                }
                // Masked but not a credential: no saved password is filled in under its label.
                autoComplete={maskedAutoComplete()}
                value={tin}
                onChangeText={(text) => inputActionHandler('tin', text)}
                helper={
                    tinOnFile
                        ? localized('helpTextTaxIdentificationNumberOnFile', { tin: tinOnFile })
                        : localized('helpTextTaxIdentificationNumber')
                }
            />
            <FormField
                mode="outlined"
                field="taxAddress"
                errors={errors}
                highlighted={isHighlighted(highlightFields, 'taxAddress')}
                disabled={disabled}
                readOnly={readOnly}
                label={localized('taxAddress')}
                value={taxAddress}
                autoCapitalize="words"
                leadingIcon={CONTACT_ICONS.address}
                clearable
                onChangeText={(text) => inputActionHandler('taxAddress', text)}
                helper={localized('helpTextTaxAddress')}
            />
        </ScreenWrapper.Section>
    );

    // One section per subject, each under its heading, as the sign-up's login details (owner, 2026-12-31; MD3, Grids &
    // spacing › Grouping: «Grouping connects related elements that share context»).
    return (
        <>
            <ScreenWrapper.Container>
                <ScreenWrapper.Section title={title}>
                    <FormField
                        mode="outlined"
                        field="title"
                        errors={errors}
                        highlighted={isHighlighted(highlightFields, 'title')}
                        disabled={disabled}
                        readOnly={readOnly}
                        label={localized('storeName')}
                        value={storeTitle}
                        autoCapitalize="words"
                        // The store's title is its Stripe company name: it stops at the length the server takes
                        // (commons FIELD_MAX_LENGTH; daxir-qa #180) while it is typed, and is shown whole read-only.
                        {...(readOnly ? null : { maxLength: FIELD_MAX_LENGTH.STORE_NAME })}
                        // The sign-up, which asks no contact here, draws none: MD3's own «Create your account» has none.
                        leadingIcon={showPhoneNumber || showEmail ? CONTACT_ICONS.company : undefined}
                        clearable
                        onChangeText={(text) => inputActionHandler('title', text)}
                    />

                    <FormField
                        mode="outlined"
                        field="description"
                        errors={errors}
                        highlighted={isHighlighted(highlightFields, 'description')}
                        disabled={disabled}
                        readOnly={readOnly}
                        label={localized('storeHighlightsDescription')}
                        value={description}
                        clearable
                        onChangeText={(text) => inputActionHandler('description', text)}
                    />

                    {showWebsite ? (
                        <FormField
                            mode="outlined"
                            field="website"
                            errors={errors}
                            highlighted={isHighlighted(highlightFields, 'website')}
                            disabled={disabled}
                            readOnly={readOnly}
                            label={localized('website')}
                            value={website}
                            autoCapitalize="none"
                            autoCorrect={false}
                            keyboardType="url"
                            clearable
                            onChangeText={(text) => inputActionHandler('website', text)}
                            helper={localized('noWebsiteEnterSocialMedia')}
                        />
                    ) : null}
                </ScreenWrapper.Section>
            </ScreenWrapper.Container>

            <ScreenWrapper.Container>
                <OptionPickerActionSheet
                    field="industries"
                    errors={errors}
                    highlighted={isHighlighted(highlightFields, 'industries')}
                    isDisabled={disabled}
                    readOnly={readOnly}
                    chipListTitle={localized('businessType')}
                    addButtonTitle={localized('pick')}
                    helpText={localized('helpTextIndustries')}
                    preSelectedOptions={industries}
                    options={INDUSTRY_LIST.map((industry) => {
                        return {
                            ...industry,
                            title: localized(industry.title),
                            description: localized(industry.description),
                        };
                    })}
                    onPress={(selectedOptions) => inputActionHandler('industries', selectedOptions)}
                />
            </ScreenWrapper.Container>

            <ScreenWrapper.Container>
                {isAddressLocked ? (
                    <ScreenWrapper.Section title={localized('storeAddress')}>
                        <FormField
                            mode="outlined"
                            field="location"
                            errors={errors}
                            highlighted={isHighlighted(highlightFields, 'location')}
                            disabled={disabled}
                            readOnly={readOnly}
                            label={localized('storeAddress')}
                            value={location}
                            autoCapitalize="words"
                            onChangeText={(text) => inputActionHandler('location', text)}
                        />
                        {floorField}
                    </ScreenWrapper.Section>
                ) : (
                    // Picked from Google's suggestions, as the driver's operating address is: the server places it
                    // with the same geocoding and refuses one it cannot (owner, 2026-11-07), on the same search bar
                    // under its title (owner, 2026-12-13: the driver's search, reused).
                    <AutoCompleteInput
                        ref={locationRef}
                        title="storeAddress"
                        icon="magnify"
                        field="location"
                        errors={errors}
                        highlighted={isHighlighted(highlightFields, 'location')}
                        value={location ?? ''}
                        predefinedPlaces={false}
                        showGps={false}
                        // With the place's id: its text alone can name another place to the server (daxir-qa #463).
                        onPress={(place) => inputActionHandler('location', place.description ?? '', place.place_id)}
                        // Typing over the picked address drops it, as the driver's (owner, G3, daxir-qa #230): the
                        // store is never saved at an address other than the one on screen (daxir-qa #475).
                        onChangeText={() => inputActionHandler('location', '')}
                        onClear={() => inputActionHandler('location', '')}
                    >
                        {floorField}
                    </AutoCompleteInput>
                )}
                {showPhoneNumber || showEmail ? contactSection : null}
                {showTIN ? taxSection : null}
            </ScreenWrapper.Container>
        </>
    );
};

export default FormBusinessInfo;
