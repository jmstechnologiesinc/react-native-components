// The places library clears its suggestions whenever `predefinedPlaces` changes identity; a screen that re-renders on
// the input's blur (the shopping address screen) must not hand it a new list, or a click on a suggestion on the web
// lands on a list that is already gone (daxir-qa #336).
import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider, Searchbar, TextInput } from 'react-native-paper';
import { GooglePlacesAutocomplete } from '@jmstechnologiesinc/react-native-google-places-autocomplete';

import AutoCompleteInput from '../index';
import { localized, setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import { installSilentNetwork } from '../../../__tests__/__fixtures__/silentNetwork';

jest.useFakeTimers();
installSilentNetwork();

const mounted = [];

const inProvider = (element) => <Provider theme={appTheme}>{element}</Provider>;

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(inProvider(element));
    });
    mounted.push(tree);
    return tree;
};

const update = (tree, element) => {
    act(() => {
        tree.update(inProvider(element));
    });
};

const placesOf = (tree) => tree.root.findByType(GooglePlacesAutocomplete).props.predefinedPlaces;

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
});

beforeAll(() => {
    setI18nConfig();
});

describe('AutoCompleteInput', () => {
    it('keeps the same predefined places across a re-render with new callbacks', () => {
        const tree = render(<AutoCompleteInput title="address" onBlur={() => {}} onFocus={() => {}} />);
        const before = placesOf(tree);

        update(tree, <AutoCompleteInput title="address" onBlur={() => {}} onFocus={() => {}} />);

        expect(placesOf(tree)).toBe(before);
        expect(before).toEqual([{ description: localized('useGPSLocation'), isPredefinedPlace: true }]);
    });

    it('drops the GPS place when the location permission is denied, and keeps that list stable too', () => {
        const tree = render(<AutoCompleteInput title="address" locationPermissionStatus={false} />);
        expect(placesOf(tree)).toHaveLength(1);

        update(tree, <AutoCompleteInput title="address" locationPermissionStatus={true} />);
        const denied = placesOf(tree);
        expect(denied).toEqual([]);

        update(tree, <AutoCompleteInput title="address" locationPermissionStatus={true} onBlur={() => {}} />);
        expect(placesOf(tree)).toBe(denied);
    });

    // A form's address is a field as the form's others: outlined, labelled, its color the surface it stands on.
    it('draws an outlined text field labelled by the title under mode="outlined", its clear icon clearing', () => {
        const cleared = [];
        const tree = render(
            <AutoCompleteInput
                title="storeAddress"
                mode="outlined"
                value="1 Main St"
                predefinedPlaces={false}
                onClear={() => cleared.push(true)}
            />
        );
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
        const field = tree.root.findByType(TextInput);
        expect(field.props.mode).toBe('outlined');
        expect(field.props.label).toBe(localized('storeAddress'));
        act(() => tree.root.findByType(TextInput.Icon).props.onPress());
        expect(cleared).toEqual([true]);
    });

    it('keeps the search bar by default', () => {
        const tree = render(<AutoCompleteInput title="address" predefinedPlaces={false} />);
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(1);
        expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
    });

    // A wait the chosen place started: the search bar's own indicator in place of its clear icon, past MD3's instant
    // wait only; the field is busy from the wait's first frame.
    it('draws the search bar loading only past the instant wait, the field busy from the start', () => {
        const tree = render(<AutoCompleteInput title="address" predefinedPlaces={false} loading />);
        const searchbar = () => tree.root.findByType(Searchbar);
        expect(searchbar().props.loading).toBe(false);
        expect(searchbar().props['aria-busy']).toBe(true);

        act(() => jest.advanceTimersByTime(200));
        expect(searchbar().props.loading).toBe(true);

        update(tree, <AutoCompleteInput title="address" predefinedPlaces={false} />);
        expect(searchbar().props.loading).toBe(false);
        expect(searchbar().props['aria-busy']).toBe(false);
    });

    it('offers no GPS place when the screen asks for none', () => {
        const tree = render(<AutoCompleteInput title="address" predefinedPlaces={false} />);

        expect(placesOf(tree)).toEqual([]);
    });
});
