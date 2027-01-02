// C-25 — `readOnly` and `highlightFields` on the three forms the partner
// console reuses, and the header-height crash that kept `BusinessInfo` out of
// any screen without a navigator.
import React, { useState } from 'react';
import { Platform } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Chip, Provider, Searchbar, TextInput } from 'react-native-paper';

import AutoCompleteInput from '../../AutoCompleteInput';
import ButtonWrapper from '../../ButtonWrapper/ButtonWrapper';
import ChipList from '../../ChipList/ChipList';
import CheckRadio from '../../List/CheckRadio';
import ListSection from '../../List/ListSection';
import ScreenWrapper from '../../ScreenWrapper';
import { localized, setI18nConfig } from '../../Localization/Localization';
import DecisionDialog from '../../DecisionDialog/DecisionDialog';
import { appTheme } from '../../Theme/appTheme';
// Each form by its own module: `Form.js` also carries `PhoneNumber`, whose
// phone-input library imports this package's whole barrel back. (BusinessInfo
// reaches it too since 0.5.5, through the address suggestions' library.)
import BusinessInfo, { BUSINESS_INFO_FIELDS } from '../FormBusinessInfo';
import FormField, { FormFieldRefsContext } from '../FormField';
import PersonInfo from '../FormPersonInfo';
import FormSelectField from '../FormSelectField';
import RequiredLabel from '../RequiredLabel';
import VehicleInfo from '../FormVehicleInfo';
import { drawnInput } from './__fixtures__/drawnInput';
import { installSilentNetwork } from '../../../__tests__/__fixtures__/silentNetwork';

const Form = { BusinessInfo, PersonInfo, VehicleInfo };

jest.useFakeTimers();
installSilentNetwork();

const mounted = [];

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
});

beforeAll(() => {
    setI18nConfig();
});

// The native input holding a value: `editable` is what the user meets.
const inputWithValue = (tree, value) =>
    tree.root.findAll((node) => node.type === 'TextInput' && node.props.value === value)[0];

// Whether the Paper input holding a value was given the `primary` outline.
const outlinedInPrimary = (tree, value) =>
    tree.root.findAll((node) => node.props.value === value && node.props.outlineColor === appTheme.colors.primary)
        .length > 0;

const changedCount = (tree) => (JSON.stringify(tree.toJSON()).match(/"Changed"/g) || []).length;

// Alta y consola plan 2.1-2.4 (audit F6): under `readOnly` each field is shown, not disabled — it takes no input
// and keeps the enabled colours, as Paper draws them. One line per value, so a failure names the field.
const { colors } = appTheme;
const drawnAs = (tree, values) =>
    values.map((value) => {
        const { editable, textColor } = drawnInput(tree, value);
        return `${value}: ${editable ? 'editable' : 'not editable'}, ${
            textColor === colors.onSurfaceDisabled ? 'disabled' : 'enabled'
        }`;
    });
const readOnlyLines = (values) => values.map((value) => `${value}: not editable, enabled`);
const disabledLines = (values) => values.map((value) => `${value}: not editable, disabled`);

const PERSON = {
    firstName: 'Jose',
    lastName: 'Santos',
    email: 'jose@example.com',
    phoneNumber: '8297872134',
    inputActionHandler: () => {},
};

const VEHICLE = {
    make: 'Toyota',
    model: 'Camry',
    color: 'White',
    year: '2019',
    licensePlateNumber: 'ABC123',
    inputActionHandler: () => {},
};

const BUSINESS = {
    storeTitle: 'Casa Nostra',
    description: 'Pasta',
    location: '1 Main St',
    line2: 'Suite 2',
    phoneNumber: '6175550100',
    email: 'hola@casanostra.com',
    website: 'casanostra.com',
    showTIN: true,
    tin: '12-3456789',
    industries: [],
    inputActionHandler: () => {},
};

describe('Form.PersonInfo', () => {
    it('keeps the email editable under isDisabled, as the app has always had it', () => {
        const tree = render(<Form.PersonInfo {...PERSON} isDisabled />);
        expect(inputWithValue(tree, 'Jose').props.editable).toBe(false);
        expect(inputWithValue(tree, 'jose@example.com').props.editable).toBe(true);
    });

    it('shows every field read-only, the email included, under readOnly: not editable, not disabled', () => {
        const values = ['Jose', 'Santos', 'jose@example.com', '8297872134'];
        expect(drawnAs(render(<Form.PersonInfo {...PERSON} readOnly />), values)).toEqual(readOnlyLines(values));
    });

    it('greys out every field but the email under isDisabled, as before', () => {
        const tree = render(<Form.PersonInfo {...PERSON} isDisabled />);
        const locked = ['Jose', 'Santos', '8297872134'];
        expect(drawnAs(tree, locked)).toEqual(disabledLines(locked));
        expect(drawnAs(tree, ['jose@example.com'])).toEqual(['jose@example.com: editable, enabled']);
    });

    it('marks exactly the highlighted fields', () => {
        const tree = render(<Form.PersonInfo {...PERSON} highlightFields={['lastName', 'email']} />);
        expect(changedCount(tree)).toBe(2);
        expect(outlinedInPrimary(tree, 'Santos')).toBe(true);
        expect(outlinedInPrimary(tree, 'Jose')).toBe(false);
    });

    it('keeps the «changed» outline and its line on a read-only form', () => {
        const tree = render(<Form.PersonInfo {...PERSON} readOnly highlightFields={['firstName', 'email']} />);
        expect(changedCount(tree)).toBe(2);
        expect(drawnInput(tree, 'Jose').outlineColor).toBe(colors.primary);
        expect(drawnInput(tree, 'jose@example.com').outlineColor).toBe(colors.primary);
        expect(drawnInput(tree, 'Santos').outlineColor).toBe(colors.outline);
    });

    it('renders as before without the new props', () => {
        const tree = render(<Form.PersonInfo {...PERSON} />);
        expect(changedCount(tree)).toBe(0);
        expect(inputWithValue(tree, 'Jose').props.editable).toBe(true);
    });

    // Owner 2026-12-21 (B21, D30): 100 characters for each name, Stripe's documented maximum the server applies.
    it('#180: the first and the last name take at most 100 characters, and a read-only form shows them whole', () => {
        const maxLengths = (tree) => ['Jose', 'Santos'].map((value) => inputWithValue(tree, value).props.maxLength);
        expect(maxLengths(render(<Form.PersonInfo {...PERSON} />))).toEqual([100, 100]);
        expect(maxLengths(render(<Form.PersonInfo {...PERSON} readOnly />))).toEqual([undefined, undefined]);
    });
});

describe('Form.VehicleInfo', () => {
    const values = ['Toyota', 'Camry', 'White', '2019', 'ABC123'];

    it('shows every field read-only under readOnly, and greys them out under isDisabled, as before', () => {
        expect(drawnAs(render(<Form.VehicleInfo {...VEHICLE} readOnly />), values)).toEqual(readOnlyLines(values));
        expect(drawnAs(render(<Form.VehicleInfo {...VEHICLE} isDisabled />), values)).toEqual(disabledLines(values));
    });

    it('marks the highlighted fields', () => {
        const tree = render(<Form.VehicleInfo {...VEHICLE} highlightFields={['licensePlateNumber']} />);
        expect(changedCount(tree)).toBe(1);
        expect(outlinedInPrimary(tree, 'ABC123')).toBe(true);
    });

    it('keeps the «changed» outline and its line on a read-only form', () => {
        const tree = render(<Form.VehicleInfo {...VEHICLE} readOnly highlightFields={['licensePlateNumber']} />);
        expect(changedCount(tree)).toBe(1);
        expect(drawnInput(tree, 'ABC123').outlineColor).toBe(colors.primary);
    });
});

describe('Form.BusinessInfo', () => {
    it('renders outside a navigator (useHeaderHeight used to throw here)', () => {
        expect(() => render(<Form.BusinessInfo {...BUSINESS} />)).not.toThrow();
    });

    const values = ['Casa Nostra', 'Pasta', '1 Main St', 'Suite 2', '6175550100', '12-3456789'];
    const industries = [{ id: 'Restaurant', title: 'Restaurant' }];

    it('shows every field read-only under readOnly, the secret one masked with no «show» toggle', () => {
        const tree = render(<Form.BusinessInfo {...BUSINESS} readOnly />);
        expect(drawnAs(tree, values)).toEqual(readOnlyLines(values));
        expect(inputWithValue(tree, '12-3456789').props.secureTextEntry).toBe(true);
        expect(tree.root.findAllByType(TextInput.Icon)).toHaveLength(0);
    });

    it('greys out every field under isDisabled, as before', () => {
        expect(drawnAs(render(<Form.BusinessInfo {...BUSINESS} isDisabled />), values)).toEqual(disabledLines(values));
    });

    // The store's title is its Stripe company name, at most 200 characters (commons FIELD_MAX_LENGTH.STORE_NAME).
    it('#180: the store name takes at most 200 characters, and a read-only form shows it whole', () => {
        const maxLengthOf = (tree) => inputWithValue(tree, 'Casa Nostra').props.maxLength;
        expect(maxLengthOf(render(<Form.BusinessInfo {...BUSINESS} />))).toBe(200);
        expect(maxLengthOf(render(<Form.BusinessInfo {...BUSINESS} readOnly />))).toBeUndefined();
    });

    // Owner, 2026-11-07: the store address is picked from Google's suggestions, as the driver's is.
    it('asks the address with the suggestions while editable and reports the picked one as `location`', () => {
        const changes = [];
        const tree = render(
            <Form.BusinessInfo {...BUSINESS} inputActionHandler={(...change) => changes.push(change)} />
        );
        const search = tree.root.findByType(AutoCompleteInput);
        expect(search.props.value).toBe('1 Main St');
        // With the place's id, which goes with the text it names (daxir-qa #463).
        act(() => search.props.onPress({ description: '2 Elm St, Boston, MA, USA', place_id: 'place-2' }));
        act(() => search.props.onChangeText('2 Elm'));
        expect(changes).toEqual([
            ['location', '2 Elm St, Boston, MA, USA', 'place-2'],
            ['location', ''],
        ]);
    });

    // Owner, 2027-01-02: the address is a field as the form's others, not a search bar among them (MD3, Text fields).
    it('draws the address as the form’s own field, with no search bar', () => {
        const tree = render(<Form.BusinessInfo {...BUSINESS} />);
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
        const field = tree.root.findAllByType(FormField).find(({ props }) => props.field === 'location');
        expect(field.props).toMatchObject({ mode: 'outlined', label: localized('storeAddress'), value: '1 Main St' });
    });

    // daxir-qa #524: a host's own copy of this list missed the website, so its error was told twice.
    it('#524: BUSINESS_INFO_FIELDS names every field the form draws for the store, in their order', () => {
        const tree = render(
            <Form.BusinessInfo {...BUSINESS} showPhoneNumber={false} showEmail={false} showTIN={false} />
        );
        const drawn = tree.root.findAll(({ props }) => typeof props.field === 'string').map(({ props }) => props.field);
        expect([...new Set(drawn)]).toEqual(BUSINESS_INFO_FIELDS);
    });

    // daxir-qa #475: the store was saved at the picked address while another one was on screen.
    it('#475: typing over the address drops it, and what is typed stays on screen', () => {
        const BusinessInfoHost = () => {
            const [location, setLocation] = useState(BUSINESS.location);
            return (
                <Form.BusinessInfo
                    {...BUSINESS}
                    location={location}
                    inputActionHandler={(field, value) => field === 'location' && setLocation(value)}
                />
            );
        };
        const tree = render(<BusinessInfoHost />);
        const search = () => tree.root.findByType(AutoCompleteInput).props;
        const input = () => tree.root.findByType(AutoCompleteInput).findByType(TextInput).props;
        // The address it opened with is no typing.
        expect(search().value).toBe('1 Main St');

        act(() => input().onFocus());
        act(() => input().onChangeText('2 Elm'));
        expect(search().value).toBe('');
        expect(input().value).toBe('2 Elm');

        act(() => search().onPress({ description: '2 Elm St, Boston, MA, USA' }));
        expect(search().value).toBe('2 Elm St, Boston, MA, USA');
        expect(input().value).toBe('2 Elm St, Boston, MA, USA');
    });

    // daxir-qa #406 (owner, 2026-12-19 and 2026-12-20): the phone is offered as a suggestion below its field, never
    // pre-filled.
    it('offers the phone suggestion below its field only while editable, and its press is the caller’s', () => {
        const onPress = jest.fn();
        const suggestion = { label: 'Use your account number', onPress };
        const editable = render(<Form.BusinessInfo {...BUSINESS} phoneNumberSuggestion={suggestion} />);
        const chip = editable.root.findByProps({ testID: 'phone-suggestion' });
        // In the order drawn: after its own field and before the next one.
        const drawn = editable.root.findAll(() => true);
        const fieldAt = (field) => drawn.findIndex((node) => node.props.field === field);
        const chipAt = drawn.indexOf(chip);
        expect(fieldAt('phoneNumber')).toBeGreaterThanOrEqual(0);
        expect(chipAt).toBeGreaterThan(fieldAt('phoneNumber'));
        expect(chipAt).toBeLessThan(fieldAt('email'));
        act(() => chip.props.onPress());
        expect(onPress).toHaveBeenCalledTimes(1);
        for (const locked of [{ readOnly: true }, { isDisabled: true }, {}]) {
            const tree = render(
                <Form.BusinessInfo
                    {...BUSINESS}
                    {...locked}
                    phoneNumberSuggestion={Object.keys(locked).length ? suggestion : undefined}
                />
            );
            expect(tree.root.findAllByProps({ testID: 'phone-suggestion' })).toHaveLength(0);
        }
    });

    it('keeps the address as its field, with no suggestions, under readOnly and under isDisabled', () => {
        const readOnly = render(<Form.BusinessInfo {...BUSINESS} readOnly />);
        const locked = render(<Form.BusinessInfo {...BUSINESS} isDisabled />);
        expect(readOnly.root.findAllByType(AutoCompleteInput)).toHaveLength(0);
        expect(locked.root.findAllByType(AutoCompleteInput)).toHaveLength(0);
    });

    it('shows the industries as plain chips under readOnly: nothing to pick, remove or open, nothing greyed out', () => {
        const tree = render(<Form.BusinessInfo {...BUSINESS} industries={industries} readOnly />);
        expect(tree.root.findAllByType(ButtonWrapper)).toHaveLength(0);
        expect(tree.root.findByType(ChipList).props).toMatchObject({ onPress: null, onClose: null, isDisabled: false });
        expect(tree.root.findAllByType(Chip).map((chip) => chip.props.disabled)).toEqual([false]);
        // No help on how to pick, and no dialog to pick from (review LO-4).
        expect(JSON.stringify(tree.toJSON())).not.toContain(localized('helpTextIndustries'));
        expect(tree.root.findAllByType(DecisionDialog)).toHaveLength(0);
        const editable = render(<Form.BusinessInfo {...BUSINESS} industries={industries} />);
        expect(JSON.stringify(editable.toJSON())).toContain(localized('helpTextIndustries'));
        expect(editable.root.findAllByType(DecisionDialog)).toHaveLength(1);
    });

    // daxir-qa #173: WCAG 2.2 SC 4.1.2 (Name, Role, Value) and owner decision 2026-12-19 (the card counts as an
    // error): the × that removes an industry is named in the app's language, not by Paper's English «Close»
    // (as MenuFilterChip names its own).
    it('#173: the × of a picked industry is named from the catalogue, not «Close»', () => {
        const tree = render(<Form.BusinessInfo {...BUSINESS} industries={industries} />);
        const [chip] = tree.root.findAllByType(Chip);
        expect(chip.props.closeIconAccessibilityLabel).toEqual(expect.any(String));
        expect(chip.props.closeIconAccessibilityLabel).not.toBe('Close');
    });

    it('keeps the industries picker as it was under isDisabled and while editable', () => {
        const disabled = render(<Form.BusinessInfo {...BUSINESS} industries={industries} isDisabled />);
        expect(disabled.root.findByType(ButtonWrapper).props.isDisabled).toBe(true);
        expect(disabled.root.findByType(ChipList).props.isDisabled).toBe(true);
        const editable = render(<Form.BusinessInfo {...BUSINESS} industries={industries} />);
        expect(editable.root.findByType(ButtonWrapper).props.isDisabled).toBe(false);
        expect(typeof editable.root.findByType(ChipList).props.onClose).toBe('function');
    });

    it('keeps the «changed» outline and its line on a read-only form, the industries’ line too', () => {
        const tree = render(
            <Form.BusinessInfo {...BUSINESS} readOnly highlightFields={['title', 'tin', 'industries']} />
        );
        expect(changedCount(tree)).toBe(3);
        expect(drawnInput(tree, 'Casa Nostra').outlineColor).toBe(colors.primary);
        expect(drawnInput(tree, '12-3456789').outlineColor).toBe(colors.primary);
        expect(drawnInput(tree, 'Pasta').outlineColor).toBe(colors.outline);
    });

    it('marks highlighted fields, industries and the address search included', () => {
        const highlightFields = ['title', 'tin', 'industries', 'location'];
        const tree = render(<Form.BusinessInfo {...BUSINESS} highlightFields={highlightFields} />);
        expect(changedCount(tree)).toBe(4);
        expect(tree.root.findByType(AutoCompleteInput).props.highlighted).toBe(true);
        // Refused, the address shows its error alone.
        const errors = [{ field: 'location', message: 'Pick one from the list' }];
        expect(changedCount(render(<Form.BusinessInfo {...BUSINESS} {...{ highlightFields, errors }} />))).toBe(3);
    });

    // P-3: the merchant's legal entity rides with the tax id.
    const LEGAL = { legalName: 'Casa Nostra LLC', taxAddress: '9 Elm St, Boston', taxIdTypeLabel: 'EIN' };

    it('shows the legal name and tax address with the tax id, and reports each by its field', () => {
        const changes = [];
        const tree = render(
            <Form.BusinessInfo
                {...BUSINESS}
                {...LEGAL}
                inputActionHandler={(field, value) => changes.push([field, value])}
            />
        );
        act(() => inputWithValue(tree, 'Casa Nostra LLC').props.onChangeText('Casa Nostra Inc'));
        act(() => inputWithValue(tree, '9 Elm St, Boston').props.onChangeText('10 Elm St'));
        expect(changes).toEqual([
            ['legalName', 'Casa Nostra Inc'],
            ['taxAddress', '10 Elm St'],
        ]);
        expect(JSON.stringify(tree.toJSON())).toContain('(EIN)');
        const hidden = render(<Form.BusinessInfo {...BUSINESS} {...LEGAL} showTIN={false} />);
        expect(hidden.root.findAll((node) => node.props.value === 'Casa Nostra LLC')).toHaveLength(0);
    });

    // MD3, Text fields › Guidelines: its contact form has these icons, its «Create your account», which asks for no
    // address, none (owner, 2027-01-02).
    it('draws the contact data’s icons on the store’s own form, the address’s alone on the sign-up’s, none under readOnly', () => {
        const iconsOf = (props) =>
            Object.fromEntries(
                render(<Form.BusinessInfo {...BUSINESS} {...LEGAL} {...props} />)
                    .root.findAllByType(FormField)
                    .filter((node) => node.findAllByType(TextInput.Icon).some((icon) => icon.props['aria-hidden']))
                    .map((node) => [node.props.field, node.findAllByType(TextInput.Icon)[0].props.icon])
            );
        expect(iconsOf()).toEqual({
            title: 'briefcase-outline',
            location: 'home-outline',
            phoneNumber: 'phone-outline',
            email: 'email-outline',
            legalName: 'briefcase-outline',
            taxAddress: 'home-outline',
        });
        expect(iconsOf({ showPhoneNumber: false, showEmail: false, showTIN: false })).toEqual({
            location: 'home-outline',
        });
        expect(iconsOf({ readOnly: true })).toEqual({});
    });

    // Paper's TextInput takes React Native's `autoComplete`; without it the web leaves it on.
    it('turns the autocomplete off on the legal name and the tax id', () => {
        const tree = render(<Form.BusinessInfo {...BUSINESS} showTIN legalName="Tacos LLC" />);
        expect(inputWithValue(tree, 'Tacos LLC').props.autoComplete).toBe('off');
        expect(inputWithValue(tree, BUSINESS.tin).props.autoComplete).toBe('off');
    });

    // A browser ignores `off` on a masked field and fills a saved password in.
    it('keeps a browser from filling a saved password in the masked tax id', () => {
        const os = jest.replaceProperty(Platform, 'OS', 'web');
        const tree = render(<Form.BusinessInfo {...BUSINESS} showTIN />);
        expect(inputWithValue(tree, BUSINESS.tin).props.autoComplete).toBe('new-password');
        os.restore();
    });

    it('names the tax id on file (masked) instead of showing it', () => {
        const tree = render(<Form.BusinessInfo {...BUSINESS} tin="" tinOnFile="•••••6789" />);
        expect(JSON.stringify(tree.toJSON())).toContain('•••••6789');
    });

    it('shows the legal entity read-only under readOnly and highlights it', () => {
        const tree = render(
            <Form.BusinessInfo {...BUSINESS} {...LEGAL} readOnly highlightFields={['legalName', 'taxAddress']} />
        );
        const legal = ['Casa Nostra LLC', '9 Elm St, Boston'];
        expect(drawnAs(tree, legal)).toEqual(readOnlyLines(legal));
        expect(legal.map((value) => drawnInput(tree, value).outlineColor)).toEqual([colors.primary, colors.primary]);
        expect(changedCount(tree)).toBe(2);
    });
});

// K-32 — per-field server errors: `errors: [{ field, code, message? }]`, by
// the names the form reports to `inputActionHandler`.
const hostOf = (tree, testID) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === testID);

const textOf = (node) => JSON.stringify(node.props.children);

// Whether the Paper input holding a value is in its error state.
const inError = (tree, value) =>
    tree.root.findAll((node) => node.props.value === value && node.props.error === true).length > 0;

describe('server errors on the forms', () => {
    it('shows the message under its field and puts only that input in error', () => {
        const tree = render(
            <Form.PersonInfo
                {...PERSON}
                readOnly
                errors={[{ field: 'lastName', code: 'invalid_format', message: 'Use the legal name' }]}
            />
        );
        const lines = hostOf(tree, 'error.lastName');
        expect(lines).toHaveLength(1);
        expect(textOf(lines[0])).toContain('Use the legal name');
        expect(inError(tree, 'Santos')).toBe(true);
        expect(inError(tree, 'Jose')).toBe(false);
        expect(hostOf(tree, 'error.firstName')).toHaveLength(0);
    });

    // Messaging program C6 (2026-12-11): a code means nothing to the user, so an unworded one reads as «not valid».
    it('falls back to the general text, never the code, when the host resolved no message', () => {
        const tree = render(
            <Form.VehicleInfo {...VEHICLE} errors={[{ field: 'licensePlateNumber', code: 'mismatch' }]} />
        );
        const text = textOf(hostOf(tree, 'error.licensePlateNumber')[0]);
        expect(text).toContain(localized('auth/invalid-argument'));
        expect(text).not.toContain('mismatch');
        expect(inError(tree, 'ABC123')).toBe(true);
    });

    it('shows the first error of a field', () => {
        const tree = render(
            <Form.BusinessInfo
                {...BUSINESS}
                errors={[
                    { field: 'title', code: 'too_short' },
                    { field: 'title', code: 'reserved' },
                    { field: 'tin', code: 'invalid' },
                    { field: 'industries', code: 'required' },
                ]}
            />
        );
        expect(hostOf(tree, 'error.title')).toHaveLength(1);
        expect(hostOf(tree, 'error.tin')).toHaveLength(1);
        expect(hostOf(tree, 'error.industries')).toHaveLength(1);
        expect(inError(tree, 'Casa Nostra')).toBe(true);
        expect(inError(tree, '12-3456789')).toBe(true);
        expect(inError(tree, 'Pasta')).toBe(false);
    });

    it('shows an error of the store address under its suggestions', () => {
        const tree = render(
            <Form.BusinessInfo
                {...BUSINESS}
                errors={[{ field: 'location', code: 'operating_address_not_located', message: 'Address not found' }]}
            />
        );
        const lines = hostOf(tree, 'error.location');
        expect(lines).toHaveLength(1);
        expect(textOf(lines[0])).toContain('Address not found');
    });

    // The host takes the focus to the first refused field by what registers here (FormFieldRefsContext); the address
    // search is not a FormField, so a refused address used to leave the focus where it was.
    it('registers the store’s type picker and address search with the host, in their place among the fields', () => {
        const fieldRefs = {};
        render(
            <FormFieldRefsContext.Provider value={fieldRefs}>
                <Form.BusinessInfo {...BUSINESS} />
            </FormFieldRefsContext.Provider>
        );
        expect(Object.keys(fieldRefs).slice(0, 6)).toEqual([
            'title',
            'description',
            'website',
            'industries',
            'location',
            'line2',
        ]);
        expect(typeof fieldRefs.location.focus).toBe('function');
        expect(typeof fieldRefs.industries.focus).toBe('function');
    });

    // Paper's inputs hand over a new handle on every render and the address search does not: each keeps its place.
    it('keeps every field in its place when the form renders again', () => {
        const fieldRefs = {};
        const form = (props) => (
            <FormFieldRefsContext.Provider value={fieldRefs}>
                <Form.BusinessInfo {...BUSINESS} {...props} />
            </FormFieldRefsContext.Provider>
        );
        const tree = render(form());
        const order = Object.keys(fieldRefs);
        act(() => tree.update(<Provider theme={appTheme}>{form({ storeTitle: 'Another name' })}</Provider>));
        expect(Object.keys(fieldRefs)).toEqual(order);
    });

    it('ignores errors of fields the form does not render', () => {
        const tree = render(
            <Form.PersonInfo {...PERSON} showEmailInput={false} errors={[{ field: 'email', code: 'taken' }]} />
        );
        expect(hostOf(tree, 'error.email')).toHaveLength(0);
    });

    // Messaging program C5 (2026-12-11; K-32): the form decides nothing is required; the server's error is the only one.
    it('shows the server’s error alone, never a required message of its own', () => {
        const tree = render(
            <Form.PersonInfo {...PERSON} firstName="" errors={[{ field: 'firstName', code: 'blocked_name' }]} />
        );
        expect(hostOf(tree, 'error.firstName')).toHaveLength(1);
        expect(JSON.stringify(tree.toJSON())).not.toContain(localized('firstNameIsRequired'));
    });

    it('marks no empty name by itself', () => {
        const tree = render(<Form.PersonInfo {...PERSON} firstName="" lastName="" />);
        expect(JSON.stringify(tree.toJSON())).not.toContain(localized('firstNameIsRequired'));
        expect(JSON.stringify(tree.toJSON())).not.toContain(localized('lastNameIsRequired'));
    });

    it('renders no error line without the prop', () => {
        const tree = render(<Form.BusinessInfo {...BUSINESS} />);
        expect(JSON.stringify(tree.toJSON())).not.toMatch(/"error\./);
        expect(inError(tree, 'Casa Nostra')).toBe(false);
    });
});

// C-22 — the vehicle form with the catalogue: its options come from the host, a pick reports the market field (and,
// for a make or a model, its name as well), and without a catalogue slice make and model stay typed text.
describe('Form.VehicleInfo with the catalogue', () => {
    const CATALOG = {
        vehicleTypes: [
            { value: 'car', label: 'Car' },
            { value: 'motorcycle', label: 'Motorcycle' },
        ],
        colors: [
            { value: 'SIL', label: 'Silver' },
            { value: 'BLK', label: 'Black' },
        ],
        makes: [
            { value: 'vpic:448', label: 'Toyota' },
            { value: 'vpic:474', label: 'Honda' },
        ],
        models: [{ value: 'vpic:2469', label: 'Camry' }],
    };
    const CATALOG_VEHICLE = {
        vehicleType: 'car',
        year: '2021',
        makeId: 'vpic:448',
        make: 'Toyota',
        modelId: 'vpic:2469',
        model: 'Camry',
        color: 'SIL',
        licensePlateNumber: 'SMPL001',
        licensePlateRegion: 'US-MA',
        vin: '0SAMPLE0VIN000001',
    };

    // Opens a select: its row is a Pressable, whose own `onPress` is the handle the test renderer offers.
    const pressable = (tree, testID) =>
        act(() =>
            tree.root
                .find((node) => typeof node.type !== 'string' && node.props.testID === testID && node.props.onPress)
                .props.onPress()
        );

    it('shows each value by its option label, in the order of canon §9.15', () => {
        const tree = render(<Form.VehicleInfo {...CATALOG_VEHICLE} catalog={CATALOG} inputActionHandler={() => {}} />);
        const values = tree.root.findAll((node) => node.type === 'TextInput').map((node) => node.props.value);
        expect(values).toEqual(['Car', '2021', 'Toyota', 'Camry', 'Silver', 'SMPL001', 'US-MA', '0SAMPLE0VIN000001']);
    });

    it('marks the VIN required only when this vehicle type needs it, never a view that only shows it', () => {
        const vinOf = (props) =>
            render(<Form.VehicleInfo {...CATALOG_VEHICLE} {...props} inputActionHandler={() => {}} />).root.findAll(
                (node) => node.props.field === 'vin' && node.props.label
            )[0].props;
        const needed = { ...CATALOG, vinRequired: true };
        for (const vin of [vinOf({ catalog: CATALOG }), vinOf({ catalog: needed, readOnly: true })]) {
            expect([vin.label, vin.helper]).toEqual(['VIN', undefined]);
        }
        const vin = vinOf({ catalog: needed });
        expect(vin.label.type).toBe(RequiredLabel);
        expect(vin.label.props.children).toBe('VIN');
        expect([vin.accessibilityLabel, vin.helper]).toEqual(['VIN', undefined]);
    });

    it('heads the plate and the VIN as a section of their own, which a vehicle declared by its type has not', () => {
        const headings = (catalog) =>
            render(
                <Form.VehicleInfo {...CATALOG_VEHICLE} catalog={catalog} inputActionHandler={() => {}} />
            ).root.findAll((node) => node.props.title === localized('licensePlateAndVin')).length;
        expect(headings(CATALOG)).toBeGreaterThan(0);
        expect(headings({ ...CATALOG, typeOnly: true })).toBe(0);
    });

    describe('the chain type → year → make → model', () => {
        const YEARS = [
            { value: '2022', label: '2022' },
            { value: '2021', label: '2021' },
        ];
        const lockedOf = (tree, field) =>
            tree.root.findAll((node) => node.props.testID === `vehicle.${field}.awaiting`);
        const noChoice = {
            vehicleType: undefined,
            year: '',
            makeId: undefined,
            make: '',
            modelId: undefined,
            model: '',
        };

        it('picks the year from catalog.years, and reports it as text', () => {
            const reported = [];
            const tree = render(
                <Form.VehicleInfo
                    {...CATALOG_VEHICLE}
                    catalog={{ ...CATALOG, years: YEARS }}
                    inputActionHandler={(field, value) => reported.push([field, value])}
                />
            );
            pressable(tree, 'vehicle.year');
            act(() => tree.root.find((node) => node.props.testID === 'vehicle.year.picker.2022').props.onPress());
            expect(reported).toEqual([['year', '2022']]);
        });

        it('locks the year until the type is picked, and says so', () => {
            const tree = render(
                <Form.VehicleInfo {...noChoice} catalog={{ ...CATALOG, years: [] }} inputActionHandler={() => {}} />
            );
            expect(lockedOf(tree, 'year').length).toBeGreaterThan(0);
            expect(JSON.stringify(tree.toJSON())).toContain(localized('vehicleChooseTypeFirst'));
        });

        it('locks make until the year is picked, and the model until the make is', () => {
            const tree = render(
                <Form.VehicleInfo
                    {...noChoice}
                    vehicleType="car"
                    catalog={{ ...CATALOG, years: YEARS }}
                    inputActionHandler={() => {}}
                />
            );
            expect(lockedOf(tree, 'make').length).toBeGreaterThan(0);
            expect(lockedOf(tree, 'model').length).toBeGreaterThan(0);
            expect(JSON.stringify(tree.toJSON())).toContain(localized('vehicleChooseYearFirst'));
            expect(JSON.stringify(tree.toJSON())).toContain(localized('vehicleChooseMakeFirst'));
        });

        it('unlocks make and model once the year and the make are picked', () => {
            const tree = render(
                <Form.VehicleInfo
                    {...CATALOG_VEHICLE}
                    catalog={{ ...CATALOG, years: YEARS }}
                    inputActionHandler={() => {}}
                />
            );
            expect(lockedOf(tree, 'make')).toHaveLength(0);
            expect(lockedOf(tree, 'model')).toHaveLength(0);
        });

        it('keeps make and model typed when the catalogue has no list for them (canon §9.8.6)', () => {
            const tree = render(
                <Form.VehicleInfo
                    {...CATALOG_VEHICLE}
                    makeId={undefined}
                    modelId={undefined}
                    catalog={{ ...CATALOG, years: YEARS, makes: [], models: [] }}
                    inputActionHandler={() => {}}
                />
            );
            expect(lockedOf(tree, 'make')).toHaveLength(0);
            expect(lockedOf(tree, 'model')).toHaveLength(0);
        });

        // The save refuses a make or model off a published catalogue (`not_in_catalog`, Firebase submitChange #361).
        it('#285: locks make and model when the published catalogue does not list the vehicle, with the host’s text under make', () => {
            const unlisted = (props) =>
                render(
                    <Form.VehicleInfo
                        {...CATALOG_VEHICLE}
                        makeId={undefined}
                        modelId={undefined}
                        make="Tes"
                        model=""
                        catalog={{ ...CATALOG, years: YEARS, makes: [], models: [], published: true }}
                        inputActionHandler={() => {}}
                        {...props}
                    />
                );
            const notListedOf = (tree, field) =>
                tree.root
                    .findAll((node) => node.props.testID === `vehicle.${field}.notListed`)
                    .map((node) => node.props);
            const tree = unlisted();
            expect(
                ['make', 'model'].map((field) => notListedOf(tree, field).some((props) => props.disabled === true))
            ).toEqual([true, true]);
            expect(inputWithValue(tree, 'Tes').props.editable).toBe(false);
            expect(tree.root.findAllByType(FormSelectField).map((node) => node.props.testID)).not.toContain(
                'vehicle.make'
            );
            // The text sits under make only, as supporting text, not as an error.
            expect(tree.root.findAll((node) => node.props.testID === 'helper.make')[0].props.type).toBe('info');
            expect(tree.root.findAll((node) => node.props.testID === 'helper.model')).toHaveLength(0);
            expect(JSON.stringify(tree.toJSON())).toContain(localized('vehicleNotInCatalog'));
            // A read-only view shows what is stored, as before.
            const shown = unlisted({ readOnly: true });
            expect(notListedOf(shown, 'make')).toHaveLength(0);
            expect(JSON.stringify(shown.toJSON())).not.toContain(localized('vehicleNotInCatalog'));
        });

        it('#285: locks a model the published catalogue does not list for a stored make, and keeps the make to pick', () => {
            const tree = render(
                <Form.VehicleInfo
                    {...CATALOG_VEHICLE}
                    makeId="dx:retired"
                    make="Retired Make"
                    modelId={undefined}
                    model="Old"
                    catalog={{ ...CATALOG, years: YEARS, models: [], published: true }}
                    inputActionHandler={() => {}}
                />
            );
            expect(inputWithValue(tree, 'Old').props.editable).toBe(false);
            const model = tree.root.findAll((node) => node.props.testID === 'vehicle.model.notListed');
            expect(model.length).toBeGreaterThan(0);
            expect(tree.root.findAllByType(FormSelectField).map((node) => node.props.testID)).toContain('vehicle.make');
        });

        it('draws the wait of the year’s list in the field itself, as make and model do, and only while it is read', () => {
            const years = (props) =>
                render(
                    <Form.VehicleInfo
                        {...noChoice}
                        vehicleType="car"
                        catalog={{ ...CATALOG, years: [] }}
                        {...props}
                        inputActionHandler={() => {}}
                    />
                );
            const waits = (tree) =>
                tree.root.findAllByType(TextInput.Icon).filter((icon) => typeof icon.props.icon === 'function');
            const reading = years({ loading: true });
            // Past MD3's instant wait, the indicator sits in the year's trailing slot; make has nothing being read for it.
            expect(reading.root.findAll((node) => node.props.testID === 'vehicle.year.loading').length).toBeGreaterThan(
                0
            );
            act(() => jest.advanceTimersByTime(1000));
            expect(waits(reading)).toHaveLength(1);
            expect(lockedOf(reading, 'make').length).toBeGreaterThan(0);
            // Not reading: locked, no indicator.
            const idle = years({});
            act(() => jest.advanceTimersByTime(1000));
            expect(waits(idle)).toHaveLength(0);
            expect(lockedOf(idle, 'year').length).toBeGreaterThan(0);
        });

        it('locks make until there is a year even when the year is typed, as a read-only view waits for nothing', () => {
            const typed = (props) =>
                render(
                    <Form.VehicleInfo
                        {...noChoice}
                        vehicleType="car"
                        catalog={CATALOG}
                        {...props}
                        inputActionHandler={() => {}}
                    />
                );
            expect(lockedOf(typed({}), 'make').length).toBeGreaterThan(0);
            expect(lockedOf(typed({ year: '2021' }), 'make')).toHaveLength(0);
            expect(lockedOf(typed({ readOnly: true }), 'make')).toHaveLength(0);
            expect(lockedOf(typed({ readOnly: true }), 'model')).toHaveLength(0);
        });

        it('without catalog.years the year stays typed text, as before', () => {
            const tree = render(
                <Form.VehicleInfo {...CATALOG_VEHICLE} catalog={CATALOG} inputActionHandler={() => {}} />
            );
            expect(tree.root.findAll((node) => node.props.testID === 'vehicle.year.picker.2022')).toHaveLength(0);
            expect(lockedOf(tree, 'year')).toHaveLength(0);
        });
    });

    it('#91: with catalog.typeOnly the form is the vehicle type alone', () => {
        const reported = [];
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                vehicleType="motorcycle"
                catalog={{ ...CATALOG, typeOnly: true, flags: [{ value: 'salvage_title', label: 'Salvage title' }] }}
                inputActionHandler={(field, value) => reported.push([field, value])}
            />
        );
        const values = tree.root.findAll((node) => node.type === 'TextInput').map((node) => node.props.value);
        expect(values).toEqual(['Motorcycle']);
        expect(tree.root.findAll((node) => node.props.testID === 'vehicle.flags')).toHaveLength(0);
        pressable(tree, 'vehicle.vehicleType');
        act(() => tree.root.find((node) => node.props.testID === 'vehicle.vehicleType.picker.car').props.onPress());
        expect(reported).toEqual([['vehicleType', 'car']]);
    });

    it('reports a make by its id and its name, and a color by its code', () => {
        const reported = [];
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                catalog={CATALOG}
                inputActionHandler={(field, value) => reported.push([field, value])}
            />
        );
        pressable(tree, 'vehicle.make');
        act(() => tree.root.find((node) => node.props.testID === 'vehicle.make.picker.vpic:474').props.onPress());
        pressable(tree, 'vehicle.color');
        act(() => tree.root.find((node) => node.props.testID === 'vehicle.color.picker.BLK').props.onPress());
        expect(reported).toEqual([
            ['makeId', 'vpic:474'],
            ['make', 'Honda'],
            ['color', 'BLK'],
        ]);
    });

    it('#62: picks the plate region from the regions the host hands, shown by its label', () => {
        const plateRegions = [
            { value: 'US-MA', label: 'Massachusetts (US-MA)' },
            { value: 'DO', label: 'Dominican Republic (DO)' },
        ];
        const reported = [];
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                catalog={{ ...CATALOG, plateRegions }}
                inputActionHandler={(field, value) => reported.push([field, value])}
            />
        );
        expect(inputWithValue(tree, 'Massachusetts (US-MA)')).toBeDefined();
        pressable(tree, 'vehicle.licensePlateRegion');
        act(() =>
            tree.root.find((node) => node.props.testID === 'vehicle.licensePlateRegion.picker.DO').props.onPress()
        );
        expect(reported).toEqual([['licensePlateRegion', 'DO']]);
    });

    // daxir-qa #290: the header of FormVehicleInfo.js says «The plate region is picked from `catalog.plateRegions`»;
    // picked from a list, its label must not ask for a code to type («e.g. US-MA or DO»).
    it('#290: the plate region picked from a list is not labelled with a code to type', () => {
        const plateRegions = [
            { value: 'US-MA', label: 'Massachusetts (US-MA)' },
            { value: 'DO', label: 'Dominican Republic (DO)' },
        ];
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                catalog={{ ...CATALOG, plateRegions }}
                inputActionHandler={() => {}}
            />
        );
        const [field] = tree.root
            .findAllByType(FormSelectField)
            .filter((node) => node.props.testID === 'vehicle.licensePlateRegion');
        expect(field).toBeDefined();
        expect(field.props.label).not.toMatch(/US-MA|\bDO\b/);
    });

    it('finds a plate region by part of its name as typed, accents and case ignored (daxir-qa #362)', () => {
        const plateRegions = [
            { value: 'US-MA', label: 'Massachusetts (US-MA)' },
            { value: 'US-MI', label: 'Michigan (US-MI)' },
            { value: 'MX-MEX', label: 'Estado de México (MX-MEX)' },
        ];
        const reported = [];
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                catalog={{ ...CATALOG, plateRegions }}
                inputActionHandler={(field, value) => reported.push([field, value])}
            />
        );
        const search = () =>
            tree.root.findAll((node) => node.props.testID === 'vehicle.licensePlateRegion.picker.search')[0];
        const listed = () =>
            plateRegions
                .map(({ value }) => value)
                .filter(
                    (value) =>
                        tree.root.findAll((node) => node.props.testID === `vehicle.licensePlateRegion.picker.${value}`)
                            .length > 0
                );
        pressable(tree, 'vehicle.licensePlateRegion');

        act(() => search().props.onChangeText('MASSACH'));
        expect(listed()).toEqual(['US-MA']);

        act(() => search().props.onChangeText('mexico'));
        expect(listed()).toEqual(['MX-MEX']);
        // Picked as any option is (Enter picks nothing: audit 2026-12-14).
        pressable(tree, 'vehicle.licensePlateRegion.picker.MX-MEX');
        expect(reported).toEqual([['licensePlateRegion', 'MX-MEX']]);
    });

    it('C-d: ticks the flags the host hands, reports the whole list, and puts their error under them', () => {
        const flags = [
            { value: 'salvage_title', label: 'Salvage title' },
            { value: 'commercial_branding', label: 'Commercial branding' },
        ];
        const reported = [];
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                flags={['commercial_branding']}
                catalog={{ ...CATALOG, flags }}
                errors={[{ field: 'flags', code: 'vehicle_flags_invalid' }]}
                inputActionHandler={(field, value) => reported.push([field, value])}
            />
        );
        // A list section from edge to edge, as the other screens' choices: titled, one checkbox row per flag, and
        // outside the form's padded container.
        expect(tree.root.findByType(ListSection).props.title).toBe(localized('vehicleFlags'));
        expect(tree.root.findAllByType(CheckRadio).map((row) => [row.props.variant, row.props.isChecked])).toEqual([
            ['checkbox', false],
            ['checkbox', true],
        ]);
        expect(tree.root.findAllByType(ScreenWrapper.Container)[0].findAllByType(ListSection)).toHaveLength(0);
        const tick = (value) =>
            act(() =>
                tree.root
                    .find((node) => node.props.testID === `vehicle.flags-${value}` && node.props.onPress)
                    .props.onPress()
            );
        tick('salvage_title');
        tick('commercial_branding');
        expect(reported).toEqual([
            ['flags', ['commercial_branding', 'salvage_title']],
            ['flags', []],
        ]);
        expect(hostOf(tree, 'error.flags')).toHaveLength(1);
        // Without flags in the catalogue the form is as before.
        const plain = render(<Form.VehicleInfo {...CATALOG_VEHICLE} catalog={CATALOG} inputActionHandler={() => {}} />);
        expect(plain.root.findAll((node) => node.props.testID === 'vehicle.flags')).toHaveLength(0);
    });

    it('keeps make and model as typed text when the catalogue has no slice for them', () => {
        const reported = [];
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                makeId={undefined}
                modelId={undefined}
                make="Trek"
                model="FX 2"
                catalog={{ ...CATALOG, makes: [], models: [] }}
                inputActionHandler={(field, value) => reported.push([field, value])}
            />
        );
        act(() => inputWithValue(tree, 'Trek').props.onChangeText('Trek '));
        expect(inputWithValue(tree, 'FX 2').props.editable).not.toBe(false);
        expect(reported).toEqual([['make', 'Trek ']]);
    });

    it('opens every field that has a list of options in the same focused search, short or long (daxir-qa #362)', () => {
        const tree = render(<Form.VehicleInfo {...CATALOG_VEHICLE} catalog={CATALOG} inputActionHandler={() => {}} />);
        expect(tree.root.findAllByType(FormSelectField).map((node) => node.props.testID)).toEqual([
            'vehicle.vehicleType',
            'vehicle.make',
            'vehicle.model',
            'vehicle.color',
        ]);
    });

    it('locks make and model when the catalogue could not be read, with the host’s text under make (daxir-qa #361)', () => {
        const unread = (props) =>
            render(
                <Form.VehicleInfo
                    {...CATALOG_VEHICLE}
                    makeId={undefined}
                    modelId={undefined}
                    make="Tes"
                    model=""
                    catalog={{ ...CATALOG, makes: [], models: [] }}
                    catalogError="Couldn’t load the list of makes and models."
                    inputActionHandler={() => {}}
                    {...props}
                />
            );
        const tree = unread();
        // Not typed text, which is what «no slice» means, and not a select either.
        const fields = ['make', 'model'].map(
            (field) => tree.root.findAll((node) => node.props.testID === `vehicle.${field}.unread`)[0].props
        );
        expect(fields.map(({ disabled, onChangeText }) => [disabled, onChangeText])).toEqual([
            [true, undefined],
            [true, undefined],
        ]);
        expect(drawnInput(tree, 'Tes').textColor).toBe(colors.onSurfaceDisabled);
        expect(tree.root.findAll((node) => node.props.testID === 'vehicle.make')).toHaveLength(0);
        // The text sits under make, once, as its field error; make is in error, model is not, and no made-up server
        // error carries it (audit 2026-12-14).
        expect(hostOf(tree, 'error.make').map(textOf)).toEqual(['"Couldn’t load the list of makes and models."']);
        expect(hostOf(tree, 'error.model')).toHaveLength(0);
        expect(fields.map(({ error }) => Boolean(error))).toEqual([true, false]);
        const withServerError = unread({ errors: [{ field: 'model', code: 'required' }] });
        expect(
            withServerError.root
                .findAll((node) => node.type === FormField && Array.isArray(node.props.errors))
                .map((node) => node.props.errors)
        ).not.toContainEqual(expect.arrayContaining([expect.objectContaining({ field: 'make' })]));
        // No wait is drawn, even while the host retries.
        const retrying = unread({ loading: true });
        act(() => jest.advanceTimersByTime(1000));
        expect(retrying.root.findAllByType(TextInput.Icon).map((icon) => icon.props.icon)).not.toContainEqual(
            expect.any(Function)
        );
        expect(hostOf(retrying, 'error.make')).toHaveLength(1);
        // Without the host's retry the form draws none.
        expect(tree.root.findAll((node) => node.props.testID === 'vehicle.catalog.retry')).toHaveLength(0);
    });

    it('draws the host’s catalogue retry under make’s error text, once (daxir-qa #361)', () => {
        const onCatalogRetry = jest.fn();
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                makeId={undefined}
                modelId={undefined}
                make=""
                model=""
                catalog={{ ...CATALOG, makes: [], models: [] }}
                catalogError="Couldn’t load the list of makes and models."
                onCatalogRetry={onCatalogRetry}
                inputActionHandler={() => {}}
            />
        );
        const retries = tree.root.findAll(
            (node) => node.props.testID === 'vehicle.catalog.retry' && typeof node.props.onPress === 'function'
        );
        expect(retries.map((node) => node.props.mode)).toEqual(['text']);
        act(() => retries[0].props.onPress());
        expect(onCatalogRetry).toHaveBeenCalledTimes(1);
        // Make's error text and then the Retry, beside the field that failed: before model.
        const drawn = ['error.make', 'vehicle.catalog.retry', 'vehicle.model.unread'];
        const inOrder = tree.root
            .findAll((node) => drawn.includes(node.props.testID))
            .map((node) => node.props.testID)
            .filter((testID, index, all) => all.indexOf(testID) === index);
        expect(inOrder).toEqual(drawn);
    });

    it('shows a stored make the slice no longer lists by its name', () => {
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                makeId="dx:retired"
                make="Retired Make"
                catalog={CATALOG}
                inputActionHandler={() => {}}
            />
        );
        expect(inputWithValue(tree, 'Retired Make')).toBeDefined();
    });

    const CATALOG_VALUES = ['Car', '2021', 'Toyota', 'Camry', 'Silver', 'SMPL001', 'US-MA', '0SAMPLE0VIN000001'];

    it('shows every field read-only and offers no menu under readOnly', () => {
        const tree = render(
            <Form.VehicleInfo {...CATALOG_VEHICLE} catalog={CATALOG} readOnly inputActionHandler={() => {}} />
        );
        expect(drawnAs(tree, CATALOG_VALUES)).toEqual(readOnlyLines(CATALOG_VALUES));
        // No select is a button to open: nothing in the form answers a press.
        expect(tree.root.findAll((node) => node.props.accessibilityRole === 'button')).toHaveLength(0);
        expect(tree.root.findAll((node) => node.props.testID === 'vehicle.make.vpic:474')).toHaveLength(0);
    });

    it('greys out every field and opens no menu under isDisabled, as before', () => {
        const tree = render(
            <Form.VehicleInfo {...CATALOG_VEHICLE} catalog={CATALOG} isDisabled inputActionHandler={() => {}} />
        );
        expect(drawnAs(tree, CATALOG_VALUES)).toEqual(disabledLines(CATALOG_VALUES));
        pressable(tree, 'vehicle.make');
        expect(tree.root.findAll((node) => node.props.testID === 'vehicle.make.picker.vpic:474')).toHaveLength(0);
    });

    it('under readOnly shows the flags as rows, the declared ones checked, and keeps the «changed» outlines', () => {
        const flags = [
            { value: 'salvage_title', label: 'Salvage title' },
            { value: 'commercial_branding', label: 'Commercial branding' },
        ];
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                flags={['commercial_branding']}
                catalog={{ ...CATALOG, flags }}
                readOnly
                highlightFields={['color', 'make']}
                inputActionHandler={() => {}}
            />
        );
        // What a screen reader meets: each flag's host row, the declared one announced as selected.
        const flagRow = (value) => hostOf(tree, `vehicle.flags-${value}`)[0].props;
        expect(flagRow('salvage_title').accessibilityLabel ?? '').not.toContain('selected');
        expect(flagRow('commercial_branding').accessibilityLabel).toBe('Commercial branding, selected');
        expect(changedCount(tree)).toBe(2);
        expect(drawnInput(tree, 'Silver').outlineColor).toBe(colors.primary);
        expect(drawnInput(tree, 'Toyota').outlineColor).toBe(colors.primary);
    });

    it('marks the highlighted fields and puts a server error under its field', () => {
        const tree = render(
            <Form.VehicleInfo
                {...CATALOG_VEHICLE}
                catalog={CATALOG}
                highlightFields={['color', 'vin']}
                errors={[{ field: 'vin', code: 'vin_check_digit' }]}
                inputActionHandler={() => {}}
            />
        );
        // The VIN's error replaces its «Changed» line (MD3: the error text replaces the supporting text).
        expect(changedCount(tree)).toBe(1);
        expect(outlinedInPrimary(tree, 'Silver')).toBe(true);
        expect(hostOf(tree, 'error.vin')).toHaveLength(1);
        expect(inError(tree, '0SAMPLE0VIN000001')).toBe(true);
    });
});
