import React, { Fragment } from 'react';
import { StyleSheet } from 'react-native';

import { ActivityIndicator, Button, TextInput } from 'react-native-paper';

import { isWeb } from '../accessibility';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';

import CheckboxListField from '../CheckboxListField/CheckboxListField';
import CheckRadio from '../List/CheckRadio';
import ListSection from '../List/ListSection';
import FormField, { FieldErrorText, isHighlighted } from './FormField';
import FormSelectField from './FormSelectField';
import RequiredLabel from './RequiredLabel';

// Input hints for each kind of field; none of them validates anything (K-32).
const WORDS = Object.freeze({ autoCapitalize: 'words' });
const CODE = Object.freeze({ autoCapitalize: 'characters', autoCorrect: false });
const NUMERIC = Object.freeze({ keyboardType: 'numeric' });

// The mark of a VIN the save needs, as NoteField marks its own: the label's asterisk and, in words, the input's name.
const requiredVin = () => ({
    label: <RequiredLabel>{localized('vin')}</RequiredLabel>,
    accessibilityLabel: localized('vin'),
    ...(isWeb() && { 'aria-required': true }),
});

/**
 * What applies to the vehicle (C-d): a list section from edge to edge, its title the subheader and each flag a
 * checkbox row that takes its own insets — as the other screens' choices are drawn (a bank account's list, the
 * fulfilment methods, the product's price rules: `List.Section` and `List.CheckRadio`). It keeps nothing: `values` are
 * the ticked flags and `onChange` gets the next list, in the order ticked.
 */
const FlagsSection = ({ options, values, onChange, disabled }) => {
    const toggle = (value) =>
        onChange(values.includes(value) ? values.filter((candidate) => candidate !== value) : [...values, value]);
    return (
        <ListSection title={localized('vehicleFlags')} testID="vehicle.flags">
            {options.map((option) => (
                <CheckRadio
                    key={option.value}
                    title={option.label}
                    variant="checkbox"
                    controlPosition="trailing"
                    isChecked={values.includes(option.value)}
                    isDisabled={disabled || Boolean(option.disabled)}
                    onPress={() => toggle(option.value)}
                    testID={`vehicle.flags-${option.value}`}
                />
            ))}
        </ListSection>
    );
};

// The catalogue's wait, drawn as the trailing icon of a make or a model (Paper's icon source as a render function), and
// that of a form's address (AutoCompleteInput).
export const CatalogWait = ({ size }) => <ActivityIndicator size={size} accessibilityLabel={localized('global.loading')} />;

/**
 * The vehicle's details. Without `catalog` it is the form the app always had: make, model, color, year and plate as
 * typed text (pinned by `legacyRendering.test.js`).
 *
 * With `catalog` (C-22, additive) it is the market schema (canon §7.11), in the order of canon §9.15: type → year →
 * make → model, then color, plate, plate region and the VIN. The host hands the options: the vehicle types
 * and colors labelled from the partner package, the makes and models of the catalogue slice of the vehicle's type
 * and year. Without a catalogue published, make and model are typed text, as the server accepts them then (it records
 * the catalogue match as unknown, §9.8.6). `catalog.published` (daxir-qa #285; the host read a published catalogue
 * version) says the save checks them against it: a make or a model the catalogue does not list for the type and year
 * (no slice, or no models for the make) is locked, not typed, since the save refuses it (`not_in_catalog`, §9.8.6
 * step 1), and under make the host's `vehicleNotInCatalog` says how to ask for it. A read-only view shows what is
 * stored, as before. A pick reports its value under the market name (`vehicleType`,
 * `color`, `licensePlateRegion`); a make or a model reports its id and its name (`makeId` + `make`, `modelId` +
 * `model`), because the server keeps both. The plate region is picked from `catalog.plateRegions` (the regions that
 * issue plates, contract request #62) when the host hands them, typed as an ISO code otherwise.
 *
 * Its fields are two sections (owner, 2026-12-31; MD3, Grids & spacing › Grouping): what the vehicle is, under its
 * host's title, and what identifies it, the plate and the VIN, under a heading of its own.
 *
 * With `catalog.vinRequired` the VIN is marked required (`RequiredLabel`); without it, it carries no mark (owner,
 * 2026-12-31: «Optional» under a field is redundant). The server says it per vehicle type, from the rules of the
 * driver's jurisdiction (partner life cycle 31).
 *
 * With `catalog.flags` (C-d, contract request #77) the owner ticks what applies to the vehicle — a salvage or rebuilt
 * title, a rental, commercial branding — from the options the host labels from the partner package's VEHICLE_FLAG;
 * the form reports the whole list under `flags` (none ticked is `[]`, a declaration the server keeps).
 *
 * With `catalog.typeOnly` (contract request #91) the form is the vehicle type alone: the host says so for a vehicle
 * declared by its type (the partner package's non-motor types — a bicycle, an e-bike, a stand-up e-scooter), which
 * has no plate, make, model, year, colour, VIN or flags to ask.
 *
 * `catalog.years` (options `{value, label}`, newest first) is the list of model years the catalogue holds for the
 * vehicle's type: with it the year is picked, as the type is, and make waits for it. An empty list is a year with
 * nothing to pick yet (locked); no list at all leaves the year typed, as before. A model waits for its make whenever
 * the catalogue lists makes: each field depends on the one before it (type → year → make → model), and the host
 * clears the ones after a field that changes.
 *
 * `loading` (with `catalog`) says the catalogue slice of the type and year is being read: make and model wait for it,
 * locked, because a name typed before the slice lists the makes would never match one (daxir-qa #285). The wait is
 * drawn in the field itself, Paper's small indicator in the input's trailing slot, past MD3's instant wait
 * (`useInstantWait`; m3.material.io, Loading indicator › Usage) and named for assistive technology (Progress
 * indicators › Accessibility); the other fields stay as they are.
 *
 * `catalogError` (with `catalog`; a text, or null) says the catalogue slice could not be read, and is what the host
 * says about it. Make and model stay locked — not typed text, which is what «no slice» means, and a name typed then
 * would never match one (daxir-qa #361, #285) — with no wait drawn, since nothing is being waited for from them, and
 * the text under make, as its field error (`FieldErrorText`). It wins over `loading`: a retry the host runs after the
 * failure keeps the failure said.
 *
 * `onCatalogRetry` (with `catalogError`; optional) is the host's retry of that read, when one can help: its Retry is
 * drawn under make's error text, beside the field that failed (daxir-qa #361), as a paged list's footer draws its own
 * (`LoadMoreFooter`). Without it the form draws no retry.
 */
const FormVehicleInfo = ({
    title,
    make,
    model,
    color,
    year,
    licensePlateNumber,
    inputActionHandler,
    isDisabled,
    readOnly = false,
    highlightFields,
    errors,
    catalog,
    vehicleType,
    makeId,
    modelId,
    licensePlateRegion,
    vin,
    flags,
    loading = false,
    catalogError = null,
    onCatalogRetry,
}) => {
    // `readOnly` (the console) shows the values without letting them change; it is
    // not `isDisabled` (the app), which greys the fields out.
    const disabled = Boolean(isDisabled);
    const isCatalogPastInstant = useInstantWait(loading);
    const marked = (field) => ({
        field,
        errors,
        highlighted: isHighlighted(highlightFields, field),
        disabled,
        readOnly,
    });
    const textField = (field, label, value, hints) => (
        <FormField
            mode="outlined"
            {...marked(field)}
            label={localized(label)}
            value={value}
            {...hints}
            clearable
            onChangeText={(text) => inputActionHandler(field, text)}
        />
    );
    const selectField = (field, value, options, onSelect, extra) => (
        <FormSelectField
            {...marked(field)}
            label={localized(field)}
            value={value}
            options={options ?? []}
            onSelect={onSelect}
            testID={`vehicle.${field}`}
            {...extra}
        />
    );
    // A make or a model while its slice is read: locked, its wait in its trailing slot.
    const waitingField = (field, name) =>
        textField(field, field, name, {
            ...WORDS,
            disabled: true,
            right: isCatalogPastInstant ? <TextInput.Icon icon={CatalogWait} /> : undefined,
            testID: `vehicle.${field}.loading`,
        });
    // A make or a model whose slice could not be read: locked, the host's text under make as its error text (MD3). It
    // is no server error (`errors` holds only those, `{field, code}` of §8.1), so it is FormField's own `error`.
    const unreadField = (field, name) => (
        <>
            <FormField
                mode="outlined"
                {...marked(field)}
                error={field === 'make' ? catalogError : undefined}
                disabled
                label={localized(field)}
                value={name}
                {...WORDS}
                testID={`vehicle.${field}.unread`}
            />
            {field === 'make' && onCatalogRetry ? (
                <Button
                    mode="text"
                    icon="refresh"
                    onPress={onCatalogRetry}
                    style={styles.retry}
                    testID="vehicle.catalog.retry"
                >
                    {localized('global.retry')}
                </Button>
            ) : null}
        </>
    );
    // A field that waits for the one it depends on (type → year → make → model): locked, with what to pick first as its
    // supporting text, so it is never a box to type into that the catalogue would not match (daxir-qa #285). A make
    // or a model the published catalogue does not list is locked the same way (`state` 'notListed').
    const awaitingField = (field, name, hint, state = 'awaiting') => (
        <FormField
            mode="outlined"
            {...marked(field)}
            errors={errors}
            disabled
            label={localized(field)}
            value={name}
            {...WORDS}
            helper={hint ? localized(hint) : undefined}
            testID={`vehicle.${field}.${state}`}
        />
    );
    // The year: picked from the catalogue's years when the host hands them (`catalog.years`, newest first), typed
    // otherwise. An empty list is a year with nothing to pick yet: locked, naming the type when that is what is missing.
    const yearField = () => {
        if (!Array.isArray(catalog.years)) return textField('year', 'year', year, NUMERIC);
        if (!vehicleType) return awaitingField('year', year, 'vehicleChooseTypeFirst');
        // The type's years are being read: the same wait as make and model, in the field's trailing slot.
        if (catalog.years.length === 0) return loading ? waitingField('year', year) : awaitingField('year', year);
        // A stored year the catalogue no longer lists is still shown, as a stored make is.
        return selectField('year', year, catalog.years, (option) => inputActionHandler('year', option.value), {
            displayValue: year,
        });
    };
    // A make or a model: picked from the slice when it lists any; otherwise locked when the catalogue is published
    // (the host's text under make), typed when none is.
    const namedField = (field, idField, id, name, options, awaited) => {
        if (catalogError) return unreadField(field, name);
        // Before the wait: a field whose parent is not picked has nothing being read for it.
        if (awaited) return awaitingField(field, name, awaited);
        if (loading) return waitingField(field, name);
        if (options?.length) {
            return selectField(
                field,
                id,
                options,
                (option) => {
                    inputActionHandler(idField, option.value);
                    inputActionHandler(field, option.label);
                },
                // A catalogue lists makes and models by the hundred: the focused search narrows them (daxir-qa #362).
                { displayValue: name }
            );
        }
        if (catalog.published && !readOnly) {
            return awaitingField(field, name, field === 'make' ? 'vehicleNotInCatalog' : undefined, 'notListed');
        }
        return textField(field, field, name, WORDS);
    };

    const fields = catalog
        ? [
              selectField('vehicleType', vehicleType, catalog.vehicleTypes, (option) =>
                  inputActionHandler('vehicleType', option.value)
              ),
              yearField(),
              // Make waits for the year, picked or typed: without one the catalogue slice is not even asked for, and
              // a make typed meanwhile would never match it. A model waits for its make whenever the catalogue lists
              // makes. Without a slice for the type and year both stay typed (canon §9.8.6), or locked when the
              // catalogue is published (daxir-qa #285). A read-only view shows what is stored and waits for nothing.
              namedField(
                  'make',
                  'makeId',
                  makeId,
                  make,
                  catalog.makes,
                  !readOnly && !year ? 'vehicleChooseYearFirst' : undefined
              ),
              namedField(
                  'model',
                  'modelId',
                  modelId,
                  model,
                  catalog.models,
                  !readOnly && catalog.makes?.length && !makeId ? 'vehicleChooseMakeFirst' : undefined
              ),
              selectField('color', color, catalog.colors, (option) => inputActionHandler('color', option.value)),
          ]
        : [
              textField('make', 'make', make, WORDS),
              textField('model', 'model', model, WORDS),
              textField('color', 'color', color, WORDS),
              textField('year', 'year', year, NUMERIC),
              textField('licensePlateNumber', 'licensePlateNumber', licensePlateNumber, CODE),
          ];
    // A vehicle declared by its type alone (#91): the type, the market form's first field, and nothing else.
    const shown = catalog?.typeOnly ? fields.slice(0, 1) : fields;
    const plateAndVin =
        catalog && !catalog.typeOnly ? (
            <ScreenWrapper.Section title={localized('licensePlateAndVin')}>
                {textField('licensePlateNumber', 'licensePlateNumber', licensePlateNumber, CODE)}
                {catalog.plateRegions?.length
                    ? selectField('licensePlateRegion', licensePlateRegion, catalog.plateRegions, (option) =>
                          inputActionHandler('licensePlateRegion', option.value)
                      )
                    : textField('licensePlateRegion', 'licensePlateRegion', licensePlateRegion, CODE)}
                {textField('vin', 'vin', vin, catalog.vinRequired && !readOnly ? { ...CODE, ...requiredVin() } : CODE)}
            </ScreenWrapper.Section>
        ) : null;
    // Shown, not asked (the console): its rows as the other read-only choices draw them. Asked, the flags are a list
    // section of their own, below the fields (`FlagsSection`).
    const readOnlyFlags =
        readOnly && catalog?.flags?.length && !catalog.typeOnly ? (
            <ScreenWrapper.Section>
                <CheckboxListField
                    label={localized('vehicleFlags')}
                    controlPosition="trailing"
                    options={catalog.flags}
                    values={flags ?? []}
                    onChange={(next) => inputActionHandler('flags', next)}
                    disabled={disabled}
                    readOnly={readOnly}
                    testID="vehicle.flags"
                />
                <FieldErrorText field="flags" errors={errors} />
            </ScreenWrapper.Section>
        ) : null;
    const isFlagsSectionShown = Boolean(catalog?.flags?.length) && !readOnly && !catalog.typeOnly;

    return (
        <>
            <ScreenWrapper.Container>
                <ScreenWrapper.Section title={title}>
                    {shown.map((input, index) => (
                        // The fields never reorder while mounted: the position is a stable key.
                        // eslint-disable-next-line react/no-array-index-key
                        <Fragment key={index}>{input}</Fragment>
                    ))}
                </ScreenWrapper.Section>
                {plateAndVin}
                {readOnlyFlags}
            </ScreenWrapper.Container>
            {isFlagsSectionShown ? (
                <>
                    <FlagsSection
                        options={catalog.flags}
                        values={flags ?? []}
                        onChange={(next) => inputActionHandler('flags', next)}
                        disabled={disabled}
                    />
                    <ScreenWrapper.Container>
                        <FieldErrorText field="flags" errors={errors} />
                    </ScreenWrapper.Container>
                </>
            ) : null}
        </>
    );
};

const styles = StyleSheet.create({
    // The Retry keeps Paper's own button width, at the start under make's error text, not stretched across the
    // column: as MenuScheduleForm's «add hours» text button under its fields (MenuScheduleForm.js, 68380a1).
    retry: {
        alignSelf: 'flex-start',
    },
});

export default FormVehicleInfo;
