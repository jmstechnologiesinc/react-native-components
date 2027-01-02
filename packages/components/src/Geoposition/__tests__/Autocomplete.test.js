// A trip's pickup and destination are a form's two fields, as the sign-up's address; one delivery address is a search
// (owner, 2027-01-02).
import React, { useState } from 'react';
import renderer, { act } from 'react-test-renderer';

import { HelperText, List, Provider, Searchbar, TextInput } from 'react-native-paper';

import Autocomplete from '../Autocomplete';
import { locateDevice } from '../utils';
import AutoCompleteInput from '../../AutoCompleteInput';
import { localized, setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import { installSilentNetwork } from '../../../__tests__/__fixtures__/silentNetwork';

jest.mock('../utils', () => ({
    ...jest.requireActual('../utils'),
    isLocationRefused: jest.fn(async () => false),
    locateDevice: jest.fn(),
}));

jest.useFakeTimers();
installSilentNetwork();
beforeAll(() => setI18nConfig());

const HOME = { id: 'home', formattedAddress: '1 Main St, Boston, MA' };
const WORK = { id: 'work', formattedAddress: '2 Elm St, Boston, MA' };

const mounted = [];
const render = async (element) => {
    let tree;
    await act(async () => {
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

// The trip's screen: it keeps the two points, and removes one when it is told to.
const Trip = (props) => {
    const [origin, setOrigin] = useState(HOME);
    const [dropoff, setDropoff] = useState(WORK);
    return (
        <Autocomplete
            originAutoCompleteInputTitle="trip.originLocation"
            dropoffAutoCompleteInputTitle="trip.dropoffLocation"
            isDropoffLocationInputVisible
            isShowMapPicker
            originLocation={origin}
            dropoffLocation={dropoff}
            removeOriginLocation={() => setOrigin(null)}
            removeDropoffLocation={() => setDropoff(null)}
            {...props}
        />
    );
};

const ORIGIN = 0;
const DROPOFF = 1;
const searchOf = (tree, point) => tree.root.findAllByType(AutoCompleteInput)[point];
const inputOf = (tree, point) => searchOf(tree, point).findByType(TextInput).props;
const linesOf = (tree, point) => searchOf(tree, point).findAllByType(HelperText).map(({ props }) => props.children);
const rowsOf = (tree) => tree.root.findAllByType(List.Item).map(({ props }) => props);
const rowOf = (tree, title) => rowsOf(tree).find((row) => row.title === localized(title));

describe('Autocomplete, a trip', () => {
    it('asks for the pickup and the destination with the form’s own fields, both there while one is typed in', async () => {
        const tree = await render(<Trip />);
        expect(tree.root.findAllByType(Searchbar)).toHaveLength(0);
        act(() => inputOf(tree, ORIGIN).onFocus());
        expect(inputOf(tree, ORIGIN)).toMatchObject({
            mode: 'outlined',
            label: localized('trip.originLocation'),
            value: HOME.formattedAddress,
        });
        expect(inputOf(tree, DROPOFF)).toMatchObject({
            mode: 'outlined',
            label: localized('trip.dropoffLocation'),
            value: WORK.formattedAddress,
        });
    });

    it.each([
        ['pickup', ORIGIN, DROPOFF, WORK],
        ['destination', DROPOFF, ORIGIN, HOME],
    ])('drops the %s typed over, the other one kept, and says to pick one when it is left', async (_, point, other, kept) => {
        const tree = await render(<Trip />);
        act(() => inputOf(tree, point).onFocus());
        act(() => inputOf(tree, point).onChangeText('3 Oak'));
        expect(searchOf(tree, point).props.value).toBeUndefined();
        expect(inputOf(tree, point).value).toBe('3 Oak');
        expect(searchOf(tree, other).props.value).toBe(kept.formattedAddress);
        expect(linesOf(tree, point)).toEqual([]);

        act(() => inputOf(tree, point).onBlur());
        expect(linesOf(tree, point)).toEqual([localized('pickAddressFromList')]);
        expect(linesOf(tree, other)).toEqual([]);
    });

    it('offers the device’s place and the map in the list, the map opening for the point asked', async () => {
        const onMapPicker = jest.fn();
        for (const [point, name] of [
            [ORIGIN, 'originLocation'],
            [DROPOFF, 'dropoffLocation'],
        ]) {
            const tree = await render(<Trip onMapPicker={onMapPicker} />);
            act(() => inputOf(tree, point).onFocus());
            expect(rowsOf(tree).map(({ title }) => title)).toEqual([
                localized('useGPSLocation'),
                localized('setLocationMap'),
            ]);
            act(() => rowOf(tree, 'setLocationMap').onPress());
            expect(onMapPicker).toHaveBeenLastCalledWith(name);
            expect(rowsOf(tree)).toEqual([]);
        }
        expect(onMapPicker).toHaveBeenCalledTimes(2);
    });

    it('reports the device’s place for the point asked, its field never showing the action as an address', async () => {
        locateDevice.mockResolvedValueOnce({ latitude: 42.3, longitude: -71 });
        const onDropoffLocationPress = jest.fn();
        const tree = await render(<Trip onDropoffLocationPress={onDropoffLocationPress} />);
        act(() => inputOf(tree, DROPOFF).onFocus());
        await act(async () => rowOf(tree, 'useGPSLocation').onPress());
        expect(onDropoffLocationPress).toHaveBeenCalledWith({ latitude: 42.3, longitude: -71 });
        expect(inputOf(tree, DROPOFF).value).toBe(WORK.formattedAddress);
    });

    it('says under the field that asked that the device cannot tell where it is, until it is typed in', async () => {
        locateDevice.mockRejectedValueOnce(new Error('unavailable'));
        const tree = await render(<Trip />);
        act(() => inputOf(tree, DROPOFF).onFocus());
        await act(async () => rowOf(tree, 'useGPSLocation').onPress());
        expect(linesOf(tree, DROPOFF)).toEqual([localized('locationUnavailable')]);
        expect(linesOf(tree, ORIGIN)).toEqual([]);
        act(() => inputOf(tree, DROPOFF).onChangeText('3 Oak'));
        expect(linesOf(tree, DROPOFF)).toEqual([]);
    });
});

describe('Autocomplete, one delivery address', () => {
    it('keeps the search bar, with its list and its error', async () => {
        locateDevice.mockRejectedValueOnce(new Error('unavailable'));
        const tree = await render(<Autocomplete originAutoCompleteInputTitle="enterNewFulfillmentAddress" />);
        expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
        const searchbar = tree.root.findByType(Searchbar);
        act(() => searchbar.props.onFocus());
        const gps = tree.root.findAllByType(List.Item).find(({ props }) => props.title === localized('useGPSLocation'));
        await act(async () => gps.props.onPress());
        expect(linesOf(tree, ORIGIN)).toEqual([localized('locationUnavailable')]);
    });
});
