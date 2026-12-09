jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { AccessibilityInfo, FlatList } from 'react-native';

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

        expect(listBottomComponent).toHaveBeenCalledWith(false, expect.any(Function));
        expect(global.section).toBeUndefined();
        act(() => tree.unmount());
    });

    // A press before the options are complete (plan 2026-12-08, item 47): the host's action asks the form to show the
    // first group whose rule is not met, and the form announces that group and its rule.
    it('brings the first group whose rule is not met into view and announces it', () => {
        const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
        let reveal;
        const listBottomComponent = (isValid, revealFirstInvalid) => {
            reveal = revealFirstInvalid;
            return null;
        };
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <DynamicForm parentId="root" sections={sections} listBottomComponent={listBottomComponent} />
                </Provider>
            );
        });
        const list = tree.root.findByType(FlatList).instance;
        const scrollToIndex = jest.spyOn(list, 'scrollToIndex').mockImplementation(() => {});

        // The first group is chosen: the second, still required, is the one shown.
        const initialState = { [sections[0].id]: { ...sections[0], isValid: true } };
        act(() => {
            tree.update(
                <Provider theme={appTheme}>
                    <DynamicForm
                        parentId="root"
                        sections={sections}
                        initialState={initialState}
                        listBottomComponent={listBottomComponent}
                    />
                </Provider>
            );
        });
        act(() => reveal());

        expect(scrollToIndex).toHaveBeenCalledWith({ index: 1, viewPosition: 0, animated: true });
        expect(announce).toHaveBeenCalledWith('Select Drink. Required');
        announce.mockRestore();
        act(() => tree.unmount());
    });
});
