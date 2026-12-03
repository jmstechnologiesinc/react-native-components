import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import FormDriverInfo from '../src/Form/FormDriverInfo';
import FormVehicleInfo from '../src/Form/FormVehicleInfo';
import { setI18nConfig } from '../src/Localization/Localization';
import { appTheme } from '../src/Theme/appTheme';

import { appPathCases } from './__fixtures__/appPathCases';
import { navigationCases, stripTabSemantics, TAB_CASES } from './__fixtures__/navigationCases';
import { installSilentNetwork } from './__fixtures__/silentNetwork';

installSilentNetwork();

// The props the existing (mobile) consumers pass today — CustomerApp's `drawerSideNav` and
// `InventoryManagerScreen`, and this library's `StickySectionList` and `ChipList` — rendered against the trees in
// `__fixtures__/legacyTrees.json`. Rendering them again must give the same tree, except for the tab semantics
// `withoutTabSemantics` removes — nothing else, and nothing at all for SideNav and ChipList. Since the move to the
// official React Native Paper (2026-11-30), every tree was re-captured from that source (Paper's own structure and
// MD3's unscaled dp); `legacyTrees.capture.test.js` documents how.
const LEGACY_CASES = {
    // The navigation pieces the app's mobile consumers render (`__fixtures__/navigationCases.js`).
    ...navigationCases((file) => require(`../src/${file}`)),
    // The driver onboarding form as the app renders it, captured before `readOnly`, `highlightFields` and
    // `errors` were added (C-25): without them it must be the same tree.
    'Form.DriverInfo (driver onboarding)': () => (
        <FormDriverInfo licenseNumer="D1234567" ssn="123456789" inputActionHandler={() => {}} />
    ),
    // The vehicle form without the catalogue props (C-22): free-text make, model and color, as before them.
    'Form.VehicleInfo (vehicle form)': () => (
        <FormVehicleInfo
            make="Toyota"
            model="Camry"
            color="White"
            year="2019"
            licensePlateNumber="ABC123"
            inputActionHandler={() => {}}
        />
    ),
    // The app's editable and `isDisabled` paths of the components the console's read-only fix touches, captured
    // from `main` @ 556ccd4 (before it): the fix changes only the `readOnly` path, so these are the same tree.
    ...appPathCases((file) => require(`../src/${file}`)),
};

const LEGACY_TREES = require('./__fixtures__/legacyTrees.json');

// The tab semantics are removed before the comparison, and only from the cases that render tabs (`TAB_CASES`).
const IDENTICAL = Object.keys(LEGACY_CASES).filter((name) => !TAB_CASES.includes(name));

jest.useFakeTimers();

// The form's labels come from the catalogue, as when its tree was captured.
beforeAll(() => setI18nConfig());

const renderJSON = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    const json = JSON.parse(JSON.stringify(tree.toJSON()));
    act(() => {
        tree.unmount();
        jest.runOnlyPendingTimers();
    });
    return json;
};

const collect = (node, found = []) => {
    if (node && typeof node === 'object') {
        if (node.props) {
            found.push(node.props);
        }
        (node.children ?? []).forEach((child) => collect(child, found));
    }
    return found;
};

describe('the existing (mobile) rendering', () => {
    it('has a captured tree for every case', () => {
        expect(Object.keys(LEGACY_TREES).sort()).toEqual(Object.keys(LEGACY_CASES).sort());
    });

    it.each(IDENTICAL)('%s renders exactly as before', (name) => {
        expect(renderJSON(LEGACY_CASES[name]())).toEqual(LEGACY_TREES[name]);
    });

    it.each(TAB_CASES)('%s only gains the tab semantics', (name) => {
        const now = renderJSON(LEGACY_CASES[name]());
        expect(stripTabSemantics(now)).toEqual(stripTabSemantics(LEGACY_TREES[name]));

        const roles = collect(now)
            .map((props) => props.accessibilityRole)
            .filter(Boolean);
        expect(roles).toContain('tab');
        // Neither existed before: the comparison hides additions only.
        const before = collect(LEGACY_TREES[name]);
        expect(
            before.some((props) => 'accessibilityRole' in props || 'selected' in (props.accessibilityState ?? {}))
        ).toBe(false);
    });
});
