// The places library clears its suggestions whenever `predefinedPlaces` changes identity; a screen that re-renders on
// the input's blur (the shopping address screen) must not hand it a new list, or a click on a suggestion on the web
// lands on a list that is already gone (daxir-qa #336).
import React from 'react';
import { FlatList, Platform, TextInput as NativeTextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { HelperText, Provider, Searchbar, TextInput, TouchableRipple } from 'react-native-paper';
import { GooglePlacesAutocomplete } from '@jmstechnologiesinc/react-native-google-places-autocomplete';
import { CountryList } from '@jmstechnologiesinc/react-native-phone-input';

import AutoCompleteInput from '../index';
import { FieldSupportingText } from '../../Form/FormField';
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

    it('has the server’s error under it as a form’s field, and no line while there is none', () => {
        const search = (props) =>
            render(<AutoCompleteInput title="address" predefinedPlaces={false} {...props} />).root;
        const linesOf = (root) => root.findAllByType(HelperText).map(({ props }) => props.children);
        expect(search().findAllByType(FieldSupportingText)).toHaveLength(0);
        expect(linesOf(search({ field: 'location' }))).toEqual([]);
        const errors = [{ field: 'location', message: 'Not found' }];
        expect(linesOf(search({ field: 'location', errors }))).toEqual(['Not found']);
    });

    it('says what the search itself met on that same line, in a form or not', () => {
        const linesOf = (props) =>
            render(<AutoCompleteInput title="address" predefinedPlaces={false} error="No location" {...props} />)
                .root.findAllByType(HelperText)
                .map((line) => line.props.children);
        expect(linesOf()).toEqual(['No location']);
        expect(linesOf({ field: 'location' })).toEqual(['No location']);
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

    // daxir-qa #170 (owner, 2026-12-19: one list): an address is searched in the countries the phone field offers.
    it("#170: searches the places of the phone field's countries", () => {
        const tree = render(<AutoCompleteInput title="address" predefinedPlaces={false} />);
        const { components } = tree.root.findByType(GooglePlacesAutocomplete).props.query;

        expect(components.split('|').sort()).toEqual(CountryList.map(({ iso2 }) => `country:${iso2}`).sort());
    });

    // daxir-qa #230: a text typed over the picked place is no longer that place: the host is told, so it drops the place
    // until a suggestion is picked again, and what is typed stays on screen.
    it('#230: tells the host when the person types over the picked place, and keeps the text', () => {
        const typed = jest.fn();
        const tree = render(
            <AutoCompleteInput title="address" value="Austin, TX" predefinedPlaces={false} onChangeText={typed} />
        );
        const searchbar = () => tree.root.findByType(Searchbar);
        // Its own first text and the place shown are no typing.
        expect(typed).not.toHaveBeenCalled();
        expect(searchbar().props.value).toBe('Austin, TX');

        act(() => searchbar().props.onFocus());
        act(() => searchbar().props.onChangeText('Boston'));
        expect(typed).toHaveBeenLastCalledWith('Boston');

        // The host answers by dropping its place.
        update(tree, <AutoCompleteInput title="address" value="" predefinedPlaces={false} onChangeText={typed} />);
        expect(searchbar().props.value).toBe('Boston');

        // A place picked again is shown.
        update(
            tree,
            <AutoCompleteInput title="address" value="Boston, MA" predefinedPlaces={false} onChangeText={typed} />
        );
        expect(searchbar().props.value).toBe('Boston, MA');
        expect(typed).toHaveBeenCalledTimes(1);
    });

    // daxir-qa #238: WCAG 2.2 4.1.2 Name, Role, Value — the search bar's icon and clear controls are named in the
    // app's language, not by Paper's English defaults («search», «clear»), as Form/FormSearchPicker.js names them.
    it("#238: names the search bar's icon and clear controls from the catalogue", () => {
        const tree = render(<AutoCompleteInput title="address" predefinedPlaces={false} />);
        const { searchAccessibilityLabel, clearAccessibilityLabel } = tree.root.findByType(Searchbar).props;

        expect(searchAccessibilityLabel).toEqual(expect.any(String));
        expect(searchAccessibilityLabel).not.toBe('search');
        expect(clearAccessibilityLabel).toEqual(expect.any(String));
        expect(clearAccessibilityLabel).not.toBe('clear');
    });

    // The places library's own list and rows (3.0.1), its GPS place being the row at hand: choosing one closes the list
    // and, on the web, keeps the focus in the field (WAI-ARIA APG Combobox; daxir-qa #238); typing opens it again.
    describe('choosing a suggestion', () => {
        const os = Platform.OS;
        afterEach(() => {
            Platform.OS = os;
        });

        const searchbarOf = (tree) => tree.root.findByType(Searchbar).props;
        const isListOpen = (tree) => tree.root.findAllByType(FlatList).length > 0;
        const chooseOn = (platform) => {
            Platform.OS = platform;
            const chosen = jest.fn();
            const tree = render(<AutoCompleteInput title="address" onPress={chosen} />);
            // React Native's jest mock of TextInput shares one `focus` mock across inputs: counted from here. It tells
            // the field its focus, as the browser does.
            const focus = jest
                .spyOn(tree.root.findByType(NativeTextInput).instance, 'focus')
                .mockImplementation(() => searchbarOf(tree).onFocus());
            focus.mockClear();
            act(() => searchbarOf(tree).onFocus());
            expect(isListOpen(tree)).toBe(true);

            const row = tree.root.findByType(FlatList).findAllByType(TouchableRipple)[0];
            act(() => row.props.onPress());
            expect(chosen).toHaveBeenCalledTimes(1);
            return { tree, focus };
        };

        it('on the web closes the list and keeps the focus in the field', () => {
            const { tree, focus } = chooseOn('web');
            expect(focus).toHaveBeenCalledTimes(1);
            expect(isListOpen(tree)).toBe(false);
        });

        it('on a phone closes the list and does not focus the field, which would raise the keyboard', () => {
            const { tree, focus } = chooseOn('ios');
            expect(focus).not.toHaveBeenCalled();
            expect(isListOpen(tree)).toBe(false);
        });

        it('on the web, a place shown by the host leaves the list closed, and typing opens it again', () => {
            const { tree } = chooseOn('web');
            update(tree, <AutoCompleteInput title="address" value="Boston, MA" />);
            expect(isListOpen(tree)).toBe(false);

            act(() => searchbarOf(tree).onChangeText('Aus'));
            expect(isListOpen(tree)).toBe(true);
        });
    });
});
