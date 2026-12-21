import React from 'react';

import { Chip, HelperText } from 'react-native-paper';

import { FIELD_MAX_LENGTH } from '@jmstechnologiesinc/commons';
import { VENDOR_INDUSTRIES_MAPPING, VENDOR_INDUSTRIES } from '@jmstechnologiesinc/vendor';

import ScreenWrapper from '../ScreenWrapper';
import AutoCompleteInput from '../AutoCompleteInput';
import { localized } from '../Localization/Localization';
import OptionPickerActionSheet from '../OptionPicker/OptionPickerActionSheet';

import SecretInputText, { maskedAutoComplete } from './SecretInputText';
import FormField, { ChangedHelperText, FieldErrorText, isHighlighted, useFormFieldRef } from './FormField';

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
    // The address search is no FormField: it registers here, or a refused address would not get the focus.
    const locationRef = useFormFieldRef('location');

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
                        onChangeText={(text) => inputActionHandler('title', text)}
                    />
                </ScreenWrapper.Section>
                <ScreenWrapper.Section>
                    <FormField
                        mode="outlined"
                        field="description"
                        errors={errors}
                        highlighted={isHighlighted(highlightFields, 'description')}
                        disabled={disabled}
                        readOnly={readOnly}
                        label={localized('storeHighlightsDescription')}
                        value={description}
                        onChangeText={(text) => inputActionHandler('description', text)}
                    />
                </ScreenWrapper.Section>
                {readOnly || disabled ? (
                    <ScreenWrapper.Section>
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
                    </ScreenWrapper.Section>
                ) : (
                    <>
                        {/* Picked from Google's suggestions, as the driver's operating address is: the server places
                            it with the same geocoding and refuses one it cannot (owner, 2026-11-07), on the same
                            search bar under its title (owner, 2026-12-13: the driver's search, reused). The
                            suggestions have no read-only state, so the console (readOnly) and a locked store
                            (isDisabled) keep the field. */}
                        <AutoCompleteInput
                            ref={locationRef}
                            title="storeAddress"
                            icon="magnify"
                            value={location ?? ''}
                            predefinedPlaces={false}
                            showGps={false}
                            onPress={(place) => inputActionHandler('location', place.description ?? '')}
                            onClear={() => inputActionHandler('location', '')}
                        />
                        <FieldErrorText field="location" errors={errors} />
                    </>
                )}
                <ScreenWrapper.Section>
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
                        onChangeText={(text) => inputActionHandler('line2', text)}
                    />
                </ScreenWrapper.Section>

                {showPhoneNumber ? (
                    <ScreenWrapper.Section>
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
                            onChangeText={(text) => inputActionHandler('phoneNumber', text)}
                        />
                        <HelperText>{localized('helpTextStorePhoneNumber')}</HelperText>
                        {phoneNumberSuggestion && !readOnly && !disabled ? (
                            <Chip mode="outlined" onPress={phoneNumberSuggestion.onPress} testID="phone-suggestion">
                                {phoneNumberSuggestion.label}
                            </Chip>
                        ) : null}
                    </ScreenWrapper.Section>
                ) : null}
                {showEmail ? (
                    <ScreenWrapper.Section>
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
                            onChangeText={(text) => inputActionHandler('email', text)}
                        />
                        <HelperText>{localized('helpTextStoreEmail')}</HelperText>
                    </ScreenWrapper.Section>
                ) : null}
                {showWebsite ? (
                    <ScreenWrapper.Section>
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
                            onChangeText={(text) => inputActionHandler('website', text)}
                        />
                        <HelperText>{localized('noWebsiteEnterSocialMedia')}</HelperText>
                    </ScreenWrapper.Section>
                ) : null}
                {showTIN ? (
                    <>
                        <ScreenWrapper.Section>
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
                                onChangeText={(text) => inputActionHandler('legalName', text)}
                            />
                            <HelperText>{localized('helpTextLegalBusinessName')}</HelperText>
                        </ScreenWrapper.Section>
                        <ScreenWrapper.Section>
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
                            />
                            <HelperText>
                                {tinOnFile
                                    ? localized('helpTextTaxIdentificationNumberOnFile', { tin: tinOnFile })
                                    : localized('helpTextTaxIdentificationNumber')}
                            </HelperText>
                        </ScreenWrapper.Section>
                        <ScreenWrapper.Section>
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
                                onChangeText={(text) => inputActionHandler('taxAddress', text)}
                            />
                            <HelperText>{localized('helpTextTaxAddress')}</HelperText>
                        </ScreenWrapper.Section>
                    </>
                ) : null}
            </ScreenWrapper.Container>

            <ScreenWrapper.Container>
                <OptionPickerActionSheet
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
                <ChangedHelperText visible={isHighlighted(highlightFields, 'industries')} />
                <FieldErrorText field="industries" errors={errors} />
            </ScreenWrapper.Container>
        </>
    );
};

export default FormBusinessInfo;
