jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import DynamicForm from '../DynamicForm';
import sections from '../mockData.json';

beforeAll(() => setI18nConfig());

describe('DynamicForm', () => {
    // A product with option groups: the form tells its bottom slot whether the choices are valid. Tests run the module
    // the way the app's native bundle does (sloppy mode), where an undeclared variable becomes a global; the web bundle
    // runs it in strict mode, where the same variable throws and the product cannot open (owner, 2026-12-04).
    it('validates option groups without leaking a global', () => {
        delete global.section;
        const listBottomComponent = jest.fn(() => null);
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <DynamicForm parentId="root" sections={sections} listBottomComponent={listBottomComponent} />
                </Provider>
            );
        });

        expect(listBottomComponent).toHaveBeenCalledWith(false);
        expect(global.section).toBeUndefined();
        act(() => tree.unmount());
    });
});
