// Messaging program A1: one location permission flow. Nothing is asked when a screen opens (`isLocationRefused` only
// checks); the person's own «Use GPS location» asks (`locateDevice`), and a refusal is told apart from a position the
// device cannot tell.
import { Platform } from 'react-native';

import Geolocation from 'react-native-geolocation-service';
import { check, request, RESULTS } from 'react-native-permissions';

import { isLocationRefused, LOCATE_FAILURE, locateDevice } from '../utils';

jest.mock('react-native-geolocation-service', () => ({ getCurrentPosition: jest.fn() }));

const POSITION = { coords: { latitude: 42.36, longitude: -71.06 } };
const answering = (position) => (success) => success(position);
const failing = (code) => (success, failure) => failure({ code });

beforeEach(() => {
    Geolocation.getCurrentPosition.mockReset();
    check.mockReset();
    request.mockReset();
});

describe('on a phone', () => {
    it('is refused only when the system will not ask again', async () => {
        check.mockResolvedValue(RESULTS.BLOCKED);
        await expect(isLocationRefused()).resolves.toBe(true);
        check.mockResolvedValue(RESULTS.DENIED);
        await expect(isLocationRefused()).resolves.toBe(false);
        expect(request).not.toHaveBeenCalled();
    });

    it('asks at the moment and reads the position', async () => {
        request.mockResolvedValue(RESULTS.GRANTED);
        Geolocation.getCurrentPosition.mockImplementation(answering(POSITION));
        await expect(locateDevice()).resolves.toBe(POSITION.coords);
        expect(request).toHaveBeenCalledTimes(1);
    });

    it('a «no» at the prompt is a refusal, and nothing is read', async () => {
        request.mockResolvedValue(RESULTS.BLOCKED);
        await expect(locateDevice()).rejects.toThrow(LOCATE_FAILURE.refused);
        expect(Geolocation.getCurrentPosition).not.toHaveBeenCalled();
    });

    it('a position the device cannot tell is not a refusal', async () => {
        request.mockResolvedValue(RESULTS.GRANTED);
        Geolocation.getCurrentPosition.mockImplementation(failing(3));
        await expect(locateDevice()).rejects.toThrow(LOCATE_FAILURE.unavailable);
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

    it('is refused only when the browser denies it', async () => {
        permissionState = 'denied';
        await expect(isLocationRefused()).resolves.toBe(true);
        permissionState = 'prompt';
        await expect(isLocationRefused()).resolves.toBe(false);
    });

    it('lets the browser ask on the read, and tells its denial from a missing position', async () => {
        getCurrentPosition.mockImplementation(answering(POSITION));
        await expect(locateDevice()).resolves.toBe(POSITION.coords);

        getCurrentPosition.mockImplementation(failing(1));
        await expect(locateDevice()).rejects.toThrow(LOCATE_FAILURE.refused);

        getCurrentPosition.mockImplementation(failing(2));
        await expect(locateDevice()).rejects.toThrow(LOCATE_FAILURE.unavailable);
        expect(request).not.toHaveBeenCalled();
    });
});
