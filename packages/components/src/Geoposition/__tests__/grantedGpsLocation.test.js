import { Platform } from 'react-native';

import Geolocation from 'react-native-geolocation-service';
import { check, PERMISSIONS, RESULTS } from 'react-native-permissions';

import { grantedGpsLocation } from '../utils';

jest.mock('react-native-geolocation-service', () => ({ getCurrentPosition: jest.fn() }));

const POSITION = { coords: { latitude: 42.36, longitude: -71.06 } };
const POSITION_OPTIONS = { enableHighAccuracy: true, timeout: 20000, maximumAge: 1000 };

// A read that answers at once, as the platform's API calls its success callback.
const answering = (position) => (success) => success(position);

beforeEach(() => {
    Geolocation.getCurrentPosition.mockReset();
    check.mockReset();
});

describe('grantedGpsLocation: the location without ever asking for it', () => {
    describe('on a phone', () => {
        it('reads the position when the location is already allowed', async () => {
            check.mockResolvedValue(RESULTS.GRANTED);
            Geolocation.getCurrentPosition.mockImplementation(answering(POSITION));

            await expect(grantedGpsLocation()).resolves.toBe(POSITION);
            expect(check).toHaveBeenCalledWith(
                Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION
            );
            expect(Geolocation.getCurrentPosition.mock.calls[0][2]).toEqual(POSITION_OPTIONS);
        });

        it.each([RESULTS.DENIED, RESULTS.BLOCKED, RESULTS.UNAVAILABLE])('reads nothing when it is %s', async (state) => {
            check.mockResolvedValue(state);

            await expect(grantedGpsLocation()).resolves.toBeUndefined();
            expect(Geolocation.getCurrentPosition).not.toHaveBeenCalled();
        });
    });

    describe('on the web', () => {
        const getCurrentPosition = jest.fn();
        let permissionState;

        beforeEach(() => {
            jest.replaceProperty(Platform, 'OS', 'web');
            getCurrentPosition.mockReset();
            jest.replaceProperty(global, 'navigator', {
                geolocation: { getCurrentPosition },
                permissions: { query: jest.fn(async () => ({ state: permissionState })) },
            });
        });

        it('reads the position with the same options as a phone when the page may already read it', async () => {
            permissionState = 'granted';
            getCurrentPosition.mockImplementation(answering(POSITION));

            await expect(grantedGpsLocation()).resolves.toBe(POSITION);
            expect(getCurrentPosition.mock.calls[0][2]).toEqual(POSITION_OPTIONS);
        });

        // A prompt waits for an answer with no timeout: the read is never started, so its caller is never held.
        it.each(['prompt', 'denied'])('starts no read (so no prompt) when the permission is %s', async (state) => {
            permissionState = state;

            await expect(grantedGpsLocation()).resolves.toBeUndefined();
            expect(getCurrentPosition).not.toHaveBeenCalled();
        });

        it('reads nothing where the browser has no Permissions API', async () => {
            jest.replaceProperty(global, 'navigator', { geolocation: { getCurrentPosition } });

            await expect(grantedGpsLocation()).resolves.toBeUndefined();
            expect(getCurrentPosition).not.toHaveBeenCalled();
        });
    });
});
