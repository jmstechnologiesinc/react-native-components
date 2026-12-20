jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'es', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Chip, Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import ChipList from '../ChipList';

jest.useFakeTimers();

const mounted = [];
const render = (element) => {
    let tree;
    act(() => {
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

beforeAll(() => setI18nConfig());

describe('ChipList', () => {
    // daxir-qa #173: WCAG 2.2 SC 4.1.2 and owner decision 2026-12-19: the × names what it does, in the app's language
    // (Material Web input chip: «Remove <label>»), never Paper's English «Close».
    it('#173: names each chip’s × «Quitar <chip>» from the catalogue', () => {
        const tree = render(<ChipList options={['Comida', 'Alcohol']} onClose={() => {}} />);
        expect(tree.root.findAllByType(Chip).map((chip) => chip.props.closeIconAccessibilityLabel)).toEqual([
            'Quitar Comida',
            'Quitar Alcohol',
        ]);
    });
});
