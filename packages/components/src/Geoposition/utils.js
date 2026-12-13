import { Platform } from 'react-native';

import { PERMISSIONS, RESULTS, check, request } from 'react-native-permissions';
import Geolocation from 'react-native-geolocation-service';

navigator.geolocation = require('react-native-geolocation-service');

export const checkAndAskForPermission = async () => {
    let permissionStatus;
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
        if (Platform.OS === 'ios') {
            permissionStatus = await request(PERMISSIONS.IOS.LOCATION_WHEN_IN_USE);
        } else {
            permissionStatus = await request(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
        }

        return new Promise((resolve, reject) => {
            if (permissionStatus === 'granted') {
                resolve(permissionStatus);
            } else {
                reject(permissionStatus);
            }
        });
    } else if (typeof navigator !== 'undefined' && navigator.permissions) {
        return new Promise((resolve, reject) => {
            navigator.permissions
                .query({ name: 'geolocation' })
                .then((result) => {
                    if (result.state === 'prompt') {
                        gpsLocation();
                    }

                    if (result.state === 'granted') {
                        resolve(result.state);
                    } else {
                        reject(result.state);
                    }
                })
                .catch((error) => {
                    reject(error);
                });
        });
    }
};

// One reading policy on every platform: without a timeout the web API waits for a fix forever (W3C Geolocation
// `timeout` defaults to Infinity), where the native read already gave up after 20 s.
const POSITION_OPTIONS = Object.freeze({ enableHighAccuracy: true, timeout: 20000, maximumAge: 1000 });

export const gpsLocation = () =>
    Platform.OS === 'web'
        ? new Promise(async (resolve) => {
              navigator.geolocation.getCurrentPosition(
                  (location) => {
                      resolve(location);
                  },
                  (error) => {
                      resolve(error);
                  },
                  POSITION_OPTIONS
              );
          })
        : new Promise(async (resolve) => {
              Geolocation.getCurrentPosition(
                  (location) => {
                      resolve(location);
                  },
                  (error) => {
                      resolve(error);
                  },
                  POSITION_OPTIONS
              );
          });

// Whether the person already let the app read the location, asked without showing any prompt (`check`, not `request`;
// the Permissions API's `query`).
const isLocationGranted = async () => {
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
        const permission =
            Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
        return (await check(permission)) === RESULTS.GRANTED;
    }
    if (typeof navigator === 'undefined' || !navigator.permissions) return false;
    return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted';
};

/**
 * Whether the person refused the location for good, read without showing any prompt: blocked on the phone (the system
 * will not ask again; only Settings can change it) or denied in the browser. A permission never answered, or answered
 * «no» once on Android, is not refused: the system can still ask, when the person next wants the location (messaging
 * program A1; developer.android.com, Request runtime permissions: ask in context, never insist).
 */
export const isLocationRefused = async () => {
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
        const permission =
            Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
        return (await check(permission)) === RESULTS.BLOCKED;
    }
    if (typeof navigator === 'undefined' || !navigator.permissions) return false;
    return (await navigator.permissions.query({ name: 'geolocation' })).state === 'denied';
};

/** Why `locateDevice` found no position: the person refused the permission, or the device could not tell where it is. */
export const LOCATE_FAILURE = Object.freeze({ refused: 'LOCATION_REFUSED', unavailable: 'LOCATION_UNAVAILABLE' });

// The W3C Geolocation API's PERMISSION_DENIED (GeolocationPositionError.code 1).
const GEOLOCATION_PERMISSION_DENIED = 1;

/**
 * The device's position (`coords`), asked for at the moment the person wants it: the system's prompt first when it can
 * still ask (on the web the browser asks by itself on the read). Rejects with an `Error` whose message is a
 * `LOCATE_FAILURE`.
 */
export const locateDevice = async () => {
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
        try {
            await checkAndAskForPermission();
        } catch (error) {
            throw new Error(LOCATE_FAILURE.refused);
        }
    }
    const position = await gpsLocation();
    if (position?.coords) return position.coords;
    throw new Error(
        position?.code === GEOLOCATION_PERMISSION_DENIED ? LOCATE_FAILURE.refused : LOCATE_FAILURE.unavailable
    );
};

/**
 * The device's location when the person has already allowed it, else `undefined`, never asking. For reads nobody
 * started (a session's start): a permission prompt waits for an answer with no timeout (the W3C timeout leaves the
 * prompt out), so such a read would hold its caller until someone answers. Asking belongs to a flow the person starts,
 * with its disclosure (`checkAndAskForPermission`).
 */
export const grantedGpsLocation = async () => {
    try {
        return (await isLocationGranted()) ? await gpsLocation() : undefined;
    } catch (error) {
        return undefined;
    }
};
