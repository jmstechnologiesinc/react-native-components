// The places library clears its suggestions whenever `predefinedPlaces` changes identity; a screen that re-renders on
// the input's blur (the shopping address screen) must not hand it a new list, or a click on a suggestion on the web
// lands on a list that is already gone (daxir-qa #336).
import React, { useState } from 'react';
import { FlatList, Platform, TextInput as NativeTextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import {
    ActivityIndicator,
    HelperText,
    List,
    Provider,
    Searchbar,
    TextInput,
    TouchableRipple,
} from 'react-native-paper';
import { GooglePlacesAutocomplete } from '@jmstechnologiesinc/react-native-google-places-autocomplete';
import { CountryList } from '@jmstechnologiesinc/react-native-phone-input';

import AutoCompleteInput from '../index';
import FormField, { FieldSupportingText } from '../../Form/FormField';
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

    // A form's address is the field the form's others are (`FormField`): one text field variant per form (MD3, Text
    // fields › Usage), its clear icon reporting an empty text as erasing by hand does.
    it('draws the form’s own field labelled by the title under mode="outlined", its clear icon clearing', () => {
        const typed = jest.fn();
        const tree = render(
            <AutoCompleteInput
                title="storeAddress"
                mode="outlined"
                icon="home-outline"
                field="location"
                value="1 Main St"
                predefinedPlaces={false}
                onChangeText={typed}
            />
        );
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
        expect(tree.root.findByType(FormField).props).toMatchObject({
            field: 'location',
            label: localized('storeAddress'),
            leadingIcon: 'home-outline',
        });
        const input = () => tree.root.findByType(TextInput);
        expect(input().props).toMatchObject({ mode: 'outlined', value: '1 Main St', autoComplete: 'off' });
        act(() => input().props.onFocus());
        act(() => input().props.right.props.onPress());
        expect(typed).toHaveBeenCalledWith('');
        expect(input().props.value).toBe('');
    });

    it('says under mode="outlined" the server’s error, or that the address changed, once', () => {
        const linesOf = (props) =>
            render(<AutoCompleteInput title="storeAddress" mode="outlined" field="location" {...props} />)
                .root.findAllByType(HelperText)
                .map((line) => line.props.children);
        expect(linesOf()).toEqual([]);
        expect(linesOf({ errors: [{ field: 'location', message: 'Not found' }] })).toEqual(['Not found']);
        expect(linesOf({ highlighted: true })).toHaveLength(1);
    });

    it('draws the field’s indicator past the instant wait under mode="outlined", the field busy from the start', () => {
        const tree = render(<AutoCompleteInput title="storeAddress" mode="outlined" loading />);
        const input = () => tree.root.findByType(TextInput).props;
        expect(input()['aria-busy']).toBe(true);
        expect(input().right).toBeUndefined();
        act(() => jest.advanceTimersByTime(200));
        expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(1);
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

    // Google's answers, given by the test in the order it wants.
    describe('with Google answering', () => {
        const os = Platform.OS;
        const silent = {};
        let requests;

        class AnsweredXMLHttpRequest {
            constructor() {
                this.isAborted = false;
                requests.push(this);
            }

            open() {}

            setRequestHeader() {}

            send(body) {
                this.input = JSON.parse(body).input;
            }

            abort() {
                this.isAborted = true;
            }

            // An aborted request answers nothing any more.
            answer(...texts) {
                if (this.isAborted) return;
                this.readyState = 4;
                this.status = 200;
                this.responseText = JSON.stringify({
                    suggestions: texts.map((text) => ({ placePrediction: { placeId: `id ${text}`, text: { text } } })),
                });
                act(() => this.onreadystatechange());
            }
        }

        beforeEach(() => {
            requests = [];
            silent.previous = global.XMLHttpRequest;
            global.XMLHttpRequest = AnsweredXMLHttpRequest;
        });
        afterEach(() => {
            global.XMLHttpRequest = silent.previous;
            Platform.OS = os;
        });

        // The form of the sign-ups: it keeps a picked address only.
        const Host = (props) => {
            const [address, setAddress] = useState('');
            return (
                <AutoCompleteInput
                    title="storeAddress"
                    mode="outlined"
                    field="location"
                    predefinedPlaces={false}
                    value={address}
                    onPress={(place) => setAddress(place.description)}
                    onChangeText={() => setAddress('')}
                    {...props}
                />
            );
        };
        const inputOf = (tree) => tree.root.findByType(AutoCompleteInput).findByType(TextInput).props;
        const rowsOf = (tree) => tree.root.findAllByType(List.Item).map(({ props }) => props.title);
        const focus = (tree) => act(() => inputOf(tree).onFocus());
        const leave = (tree) => act(() => inputOf(tree).onBlur());
        const type = (tree, text) => {
            act(() => inputOf(tree).onChangeText(text));
            act(() => jest.advanceTimersByTime(0));
        };
        const press = (tree, key) => {
            const event = { nativeEvent: { key }, preventDefault: jest.fn() };
            act(() => inputOf(tree).onKeyPress(event));
            return event;
        };
        const linesOf = (tree) => tree.root.findAllByType(HelperText).map(({ props }) => props.children);

        it('drops the request of an older text, so its late answer never takes the newer one’s place', () => {
            const tree = render(<Host />);
            focus(tree);
            type(tree, '100 Main');
            type(tree, '100 Main St, Boston');
            expect(requests.map(({ input, isAborted }) => [input, isAborted])).toEqual([
                ['100 Main', true],
                ['100 Main St, Boston', false],
            ]);
            requests[1].answer('100 Main St, Boston, MA');
            requests[0].answer('100 Main St, New York, NY');
            expect(rowsOf(tree)).toEqual(['100 Main St, Boston, MA']);
        });

        it('asks nothing for an address the host shows, nor for the one just picked', () => {
            render(<Host value="1 Main St" />);
            act(() => jest.runOnlyPendingTimers());
            expect(requests).toHaveLength(0);

            const form = render(<Host />);
            focus(form);
            type(form, '100 Main');
            requests[0].answer('100 Main St, Boston, MA');
            act(() => form.root.findByType(List.Item).props.onPress());
            act(() => jest.runOnlyPendingTimers());
            expect(inputOf(form).value).toBe('100 Main St, Boston, MA');
            expect(rowsOf(form)).toEqual([]);
            expect(requests).toHaveLength(1);
        });

        it('shows whose the suggestions are, in the form’s list and in the search bar’s', () => {
            for (const mode of ['outlined', undefined]) {
                const tree = render(<Host mode={mode} />);
                const input = () => tree.root.findByType(mode ? TextInput : Searchbar).props;
                const marksOf = () =>
                    tree.root.findAll(({ type: node, props }) => node === 'Image' && props.accessibilityLabel === 'Google Maps');
                act(() => input().onFocus());
                expect(marksOf()).toHaveLength(0);
                act(() => input().onChangeText('100 Main'));
                act(() => jest.advanceTimersByTime(0));
                requests.at(-1).answer('100 Main St, Boston, MA');
                expect(marksOf()).toHaveLength(1);
            }
        });

        it('says to pick one when it is left with a text that is no place picked, until it is typed in again', () => {
            const tree = render(<Host />);
            focus(tree);
            leave(tree);
            expect(linesOf(tree)).toEqual([]);

            focus(tree);
            type(tree, '100 Main');
            expect(linesOf(tree)).toEqual([]);
            leave(tree);
            expect(linesOf(tree)).toEqual([localized('pickAddressFromList')]);

            focus(tree);
            expect(linesOf(tree)).toEqual([]);
            requests[0].answer('100 Main St, Boston, MA');
            act(() => tree.root.findByType(List.Item).props.onPress());
            leave(tree);
            expect(linesOf(tree)).toEqual([]);
        });

        // WAI-ARIA APG, Combobox › Keyboard Interaction; its roles, states and properties.
        it('goes over the suggestions by keyboard on the web, the input naming the active one', () => {
            Platform.OS = 'web';
            const tree = render(<Host />);
            // The inputs' one shared mock (above): the field has the focus already, so taking it again tells nothing.
            jest.spyOn(tree.root.findByType(NativeTextInput).instance, 'focus').mockImplementation(() => {});
            focus(tree);
            expect(inputOf(tree)).toMatchObject({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': false });
            type(tree, '100 Main');
            requests[0].answer('100 Main St, Boston, MA', '100 Main St, Lynn, MA');
            expect(inputOf(tree)['aria-expanded']).toBe(true);
            expect(inputOf(tree)['aria-controls']).toBe(tree.root.findByType(FlatList).props.nativeID);
            expect(inputOf(tree)['aria-activedescendant']).toBeUndefined();

            const active = () => {
                const rows = tree.root.findAllByType(List.Item).map(({ props }) => props);
                const row = rows.find((candidate) => candidate['aria-selected']);
                expect(row?.nativeID).toBe(inputOf(tree)['aria-activedescendant']);
                return row?.title;
            };
            expect(press(tree, 'ArrowDown').preventDefault).toHaveBeenCalled();
            expect(active()).toBe('100 Main St, Boston, MA');
            press(tree, 'ArrowDown');
            expect(active()).toBe('100 Main St, Lynn, MA');
            press(tree, 'ArrowDown');
            expect(active()).toBe('100 Main St, Boston, MA');
            press(tree, 'ArrowUp');
            expect(active()).toBe('100 Main St, Lynn, MA');

            press(tree, 'Escape');
            expect(rowsOf(tree)).toEqual([]);
            expect(inputOf(tree).value).toBe('100 Main');
            press(tree, 'ArrowDown');
            expect(rowsOf(tree)).toHaveLength(2);

            press(tree, 'ArrowUp');
            expect(press(tree, 'Enter').preventDefault).toHaveBeenCalled();
            expect(inputOf(tree).value).toBe('100 Main St, Lynn, MA');
            expect(rowsOf(tree)).toEqual([]);
            // With no list, Enter is the form's.
            expect(press(tree, 'Enter').preventDefault).not.toHaveBeenCalled();
        });
    });
});
