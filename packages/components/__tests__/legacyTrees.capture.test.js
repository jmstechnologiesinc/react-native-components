// Captures the legacy trees of `legacyRendering.test.js` from the OLD code, so where
// `__fixtures__/legacyTrees.json` came from can be checked, not taken on trust. Skipped unless asked:
//
//   git archive partner-ui/k22 packages/components/src | tar -x -C <dir>
//   ln -s <repo>/node_modules <dir>/node_modules
//   CAPTURE_LEGACY_FROM=<dir>/packages/components/src npx jest --no-cache packages/components/__tests__/legacyTrees.capture
//
// `--no-cache` is not optional: two plugins of babel.config.js, `transform-inline-environment-variables` and
// `react-native-dotenv` (which inlines every `process.env.X` and takes no exclusion for it), write the variable's
// value into the transformed file, and Jest's transform cache does not key on it, so a cached capture would keep
// running — and rewriting the fixture — in every later suite run, with the variable unset. After a capture run
// without it, `npx jest --clearCache`.
//
// It renders each case below with THAT source (its own catalogue included), exactly as the comparison renders the
// current one, and writes the tree into the fixture. `Form.DriverInfo (driver onboarding)` was captured this way from
// `partner-ui/k22` @ 7d46582 (the form before C-25's `readOnly`, `highlightFields` and `errors`);
// `Form.VehicleInfo (vehicle form)` from `admin-app` @ 516446e (the form before C-22's catalogue props). The
// `app path: …` cases (`__fixtures__/appPathCases.js`) from `main` @ 556ccd4, the code before the console's read-only
// fix (alta y consola plan, phase 2), captured alone with `-t 'app path'`.
//
// One of them, `app path: Form.BusinessInfo (editable, server errors)`, is no longer that old tree: the owner changed
// how the form looks (fields' helps and spaces, 2026-12-31 and 2027-01-01), so it was captured from the changed source
// (`-t 'BusinessInfo \(editable'`) and guards that form from there on. In both BusinessInfo cases the helps of the legal
// name and of the tax id are the owner's texts of 2027-01-01, written into the fixture by hand: nothing else changed.
//
// The editable forms' icons are the owner's of 2027-01-02 (outlined eye and error icon; the phone, the e-mail and the
// date with a leading one): `Form.DriverInfo (driver onboarding)` and the editable or disabled `app path` cases that
// draw one were captured again from the changed source; only the icons, and the label's room beside them, changed.
//
// The store's address is the form's own field instead of a search bar (owner, 2027-01-02): both BusinessInfo cases were
// captured again from the changed source; only the address changed, in the disabled one only its leading icon.
import fs from 'fs';
import path from 'path';

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { appTheme } from '../src/Theme/appTheme';

import { appPathCases } from './__fixtures__/appPathCases';
import { navigationCases, stripTabSemantics, TAB_CASES } from './__fixtures__/navigationCases';
import { installSilentNetwork } from './__fixtures__/silentNetwork';

installSilentNetwork();

const FROM = process.env.CAPTURE_LEGACY_FROM;
const FIXTURE = path.join(__dirname, '__fixtures__', 'legacyTrees.json');

// The vehicle form as the app fills it before the catalogue (C-22): free-text make, model and color.
const LEGACY_VEHICLE = { make: 'Toyota', model: 'Camry', color: 'White', year: '2019', licensePlateNumber: 'ABC123' };

// The cases this capture owns, rendered from the old source (`old(file)` requires a module of it).
const CASES = {
    'Form.DriverInfo (driver onboarding)': (old) => {
        const FormDriverInfo = old('Form/FormDriverInfo').default;
        return <FormDriverInfo licenseNumer="D1234567" ssn="123456789" inputActionHandler={() => {}} />;
    },
    'Form.VehicleInfo (vehicle form)': (old) => {
        const FormVehicleInfo = old('Form/FormVehicleInfo').default;
        return <FormVehicleInfo {...LEGACY_VEHICLE} inputActionHandler={() => {}} />;
    },
    ...Object.fromEntries(
        Object.keys(appPathCases(() => null)).map((name) => [name, (old) => appPathCases(old)[name]()])
    ),
    ...Object.fromEntries(
        Object.keys(navigationCases(() => null)).map((name) => [name, (old) => navigationCases(old)[name]()])
    ),
};

jest.useFakeTimers();

(FROM ? describe : describe.skip)(`legacy trees captured from ${FROM}`, () => {
    const old = (file) => require(path.join(FROM, file));

    beforeAll(() => old('Localization/Localization').setI18nConfig());

    it.each(Object.keys(CASES))('%s', (name) => {
        let tree;
        act(() => {
            tree = renderer.create(<Provider theme={appTheme}>{CASES[name](old)}</Provider>);
        });
        const rendered = JSON.parse(JSON.stringify(tree.toJSON()));
        // A tab case's tree is kept without the tab semantics, the tree its comparison is made against.
        const json = TAB_CASES.includes(name) ? stripTabSemantics(rendered) : rendered;
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });

        const fixture = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
        // The fixture's own format (one-space indent, no final newline): a capture that finds the same tree
        // leaves the file byte for byte as it was.
        fs.writeFileSync(FIXTURE, JSON.stringify({ ...fixture, [name]: json }, null, 1));
        expect(json).toBeTruthy();
    });
});
