import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { MD3LightTheme, Provider } from 'react-native-paper';

import { appDarkTheme, appTheme, useAppTheme } from '../../Theme/appTheme';
import { SURFACES, surfaceConfigOf } from '../surfaces';

// Which SurfaceConfig a reader gets (mandate §11; supplement final revision §2.2): a PaneLayout's prop, else the
// theme's (`theme.surfaces`, Daxir's V2 on the product theme), else the generic V1; and the theme `useAppTheme` gives
// under each provider a reader may stand in.

const configUnder = (provider) => {
    let config;
    const Reader = () => {
        config = surfaceConfigOf(useAppTheme());
        return null;
    };
    let tree;
    act(() => {
        tree = renderer.create(provider(<Reader />));
    });
    act(() => tree.unmount());
    return config;
};

describe('surfaceConfigOf', () => {
    it('takes the given config, else the theme’s, else the generic V1', () => {
        expect(surfaceConfigOf(appTheme, SURFACES.OC1)).toBe(SURFACES.OC1);
        expect(surfaceConfigOf(appTheme)).toBe(SURFACES.V2);
        const { surfaces: _surfaces, ...withoutSurfaces } = appTheme;
        expect(surfaceConfigOf(withoutSurfaces)).toBe(SURFACES.V1);
    });

    it('Daxir’s V2 is the product themes’ own (dark keeps V2’s roles until the dark program)', () => {
        expect(appTheme.surfaces).toBe(SURFACES.V2);
        expect(appDarkTheme.surfaces).toBe(SURFACES.V2);
    });

    it('reads, through useAppTheme, the product provider’s config, and the product theme’s under no provider or a plain Paper one', () => {
        const custom = { ...appTheme, surfaces: SURFACES.V3 };
        expect(configUnder((child) => <Provider theme={custom}>{child}</Provider>)).toBe(SURFACES.V3);
        expect(configUnder((child) => child)).toBe(SURFACES.V2);
        expect(configUnder((child) => <Provider theme={MD3LightTheme}>{child}</Provider>)).toBe(SURFACES.V2);
        // A product theme (it carries `spacing`) that sets no config of its own: the generic fallback.
        const { surfaces: _surfaces, ...withoutSurfaces } = appTheme;
        expect(configUnder((child) => <Provider theme={withoutSurfaces}>{child}</Provider>)).toBe(SURFACES.V1);
    });
});
