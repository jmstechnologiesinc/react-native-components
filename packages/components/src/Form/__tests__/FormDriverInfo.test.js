jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Platform } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Banner, Provider, TextInput } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import DriverInfo from '../FormDriverInfo';
import { drawnInput } from './__fixtures__/drawnInput';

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

// The HOST node of a testID: what a screen reader reads.
const hostOf = (tree, testID) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === testID)[0];

const textOf = (tree) => JSON.stringify(tree.toJSON());

// C-25 on the driver form: `readOnly`, `highlightFields` and `errors`, keyed by
// the names it reports (`licenseNumer`, `dateofBirth`, `ssn`). Its rendering
// without them is pinned by `__tests__/legacyRendering.test.js`.
const DRIVER = { licenseNumer: 'D1234567', ssn: '123456789', inputActionHandler: () => {} };

/** The props the form gives its date field. */
const dateField = (tree) => tree.root.findAll((node) => node.props.field === 'dateofBirth')[0].props;

const inputWithValue = (tree, value) =>
    tree.root.findAll((node) => node.type === 'TextInput' && node.props.value === value)[0];

describe('Form.DriverInfo', () => {
    it('shows its fields alone, every one editable, without the new props', () => {
        const tree = render(<DriverInfo {...DRIVER} />);
        // The background-check disclosure is the sign-up screen's banner, not the form's (owner, 2026-11-30).
        expect(tree.root.findAllByType(Banner)).toHaveLength(0);
        expect(inputWithValue(tree, 'D1234567').props.editable).toBe(true);
        expect(inputWithValue(tree, '123456789').props.editable).toBe(true);
        // Each secret offers its «show» toggle while it can be typed; the date's calendar is a drawing, no button.
        const icons = tree.root.findAllByType(TextInput.Icon).map(({ props }) => props);
        expect(icons.filter((icon) => !icon['aria-hidden'])).toHaveLength(2);
        expect(icons.filter((icon) => icon['aria-hidden']).map(({ icon }) => icon)).toEqual(['calendar-month-outline']);
    });

    // daxir-qa #478: the sign-up asks no licence number.
    it('drops the licence number under showLicenseNumber={false}, and only it', () => {
        const fieldsOf = (tree) => [
            ...new Set(tree.root.findAll(({ props }) => typeof props.field === 'string').map(({ props }) => props.field)),
        ];
        expect(fieldsOf(render(<DriverInfo {...DRIVER} />))).toEqual(['licenseNumer', 'dateofBirth', 'ssn']);
        expect(fieldsOf(render(<DriverInfo {...DRIVER} showLicenseNumber={false} />))).toEqual(['dateofBirth', 'ssn']);
    });

    it('shows every field read-only and shows the date it is given under readOnly', () => {
        const tree = render(<DriverInfo {...DRIVER} dateOfBirth="01/02/90" readOnly />);
        expect(tree.root.findAllByType(Banner)).toHaveLength(0);
        // Alta y consola plan 2.4 (audit F6): not editable, and not disabled — the enabled colours.
        for (const value of ['D1234567', '01/02/90', '123456789']) {
            const { editable, textColor } = drawnInput(tree, value);
            expect(`${value}: ${editable}, ${textColor}`).toBe(`${value}: false, ${appTheme.colors.onSurface}`);
        }
        // The secrets stay masked: a read-only input offers no «show» toggle.
        expect(inputWithValue(tree, '123456789').props.secureTextEntry).toBe(true);
        expect(tree.root.findAllByType(TextInput.Icon)).toHaveLength(0);
        // The date's entry aids describe typing: a locked field is given none.
        const date = dateField(tree);
        expect(['placeholder', 'keyboardType', 'maxLength'].filter((prop) => prop in date)).toEqual([]);
    });

    it('keeps the date field’s entry aids while editable', () => {
        const date = dateField(render(<DriverInfo {...DRIVER} />));
        expect([date.placeholder, date.keyboardType, date.maxLength]).toEqual(['MM/DD/YYYY', 'numeric', 10]);
    });

    it('names the four-digit format the server takes in the placeholder alone, never under the field (daxir-qa #366)', () => {
        const editable = dateField(render(<DriverInfo {...DRIVER} />));
        expect([editable.label, editable.placeholder, editable.helper]).toEqual([
            'Date of birth',
            'MM/DD/YYYY',
            undefined,
        ]);
        const locked = dateField(render(<DriverInfo {...DRIVER} readOnly />));
        expect([locked.label, locked.placeholder, locked.helper]).toEqual(['Date of birth', undefined, undefined]);
    });

    it('heads its section while it is filled in; a read-only one leaves the heading to its reader', () => {
        expect(textOf(render(<DriverInfo {...DRIVER} />))).toContain('Driver details');
        expect(textOf(render(<DriverInfo {...DRIVER} readOnly />))).not.toContain('Driver details');
    });

    it('marks the highlighted fields and shows the server errors under theirs', () => {
        const tree = render(
            <DriverInfo
                {...DRIVER}
                readOnly
                highlightFields={['ssn']}
                errors={[{ field: 'licenseNumer', code: 'expired', message: 'License expired' }]}
            />
        );
        expect((textOf(tree).match(/"Changed"/g) || []).length).toBe(1);
        // A read-only field keeps the «changed» outline (Paper drops it on a disabled one).
        expect(drawnInput(tree, '123456789').outlineColor).toBe(appTheme.colors.primary);
        expect(hostOf(tree, 'error.licenseNumer')).toBeDefined();
        expect(textOf(tree)).toContain('License expired');
    });

    it('reports typing under the same names as before', () => {
        const inputActionHandler = jest.fn();
        const tree = render(<DriverInfo {...DRIVER} inputActionHandler={inputActionHandler} />);
        act(() => inputWithValue(tree, 'D1234567').props.onChangeText('D7654321'));
        expect(inputActionHandler).toHaveBeenCalledWith('licenseNumer', 'D7654321');
    });

    it('drops the SSN field with showSsn={false} and shows a server-masked licence as it arrives', () => {
        const tree = render(
            <DriverInfo
                licenseNumer="•••• 4567"
                dateOfBirth="1990 · 35–44"
                readOnly
                showSsn={false}
                secureLicenseNumber={false}
            />
        );
        expect(textOf(tree)).not.toContain('socialSecurityNumber');
        expect(tree.root.findAll((node) => node.type === 'TextInput')).toHaveLength(2);
        expect(inputWithValue(tree, '•••• 4567').props.secureTextEntry).toBe(false);
        expect(inputWithValue(tree, '•••• 4567').props.editable).toBe(false);
        expect(inputWithValue(tree, '1990 · 35–44')).toBeDefined();
    });

    it('tells a browser the masked licence and SSN are no saved password to fill in', () => {
        const tree = render(<DriverInfo {...DRIVER} />);
        expect(inputWithValue(tree, 'D1234567').props.autoComplete).toBe('off');
        expect(inputWithValue(tree, '123456789').props.autoComplete).toBe('off');
    });

    // A browser ignores `off` on a masked field and fills a saved password in.
    it('keeps a browser from filling a saved password in the masked licence and SSN', () => {
        const os = jest.replaceProperty(Platform, 'OS', 'web');
        const tree = render(<DriverInfo {...DRIVER} />);
        expect(inputWithValue(tree, 'D1234567').props.autoComplete).toBe('new-password');
        expect(inputWithValue(tree, '123456789').props.autoComplete).toBe('new-password');
        os.restore();
    });

    it('keeps the licence secure and the SSN field by default', () => {
        const tree = render(<DriverInfo {...DRIVER} />);
        expect(inputWithValue(tree, 'D1234567').props.secureTextEntry).toBe(true);
        expect(tree.root.findAll((node) => node.type === 'TextInput')).toHaveLength(3);
    });

    // daxir-qa #227: WCAG 2.2 SC 4.1.2 (Name, Role, Value) and owner decision 2026-12-19 (the card counts as an
    // error): each input a screen reader reaches is named, by its label (Paper draws the label as text beside it).
    it('#227: every input of the driver form carries its label as its accessible name', () => {
        const tree = render(<DriverInfo {...DRIVER} />);
        const inputs = tree.root.findAll((node) => node.type === 'TextInput');
        expect(inputs.map((input) => input.props.accessibilityLabel ?? input.props['aria-label'] ?? null)).toEqual(
            inputs.map(() => expect.any(String))
        );
    });

    // daxir-qa #392: the label asks for «MM/DD/AAAA» (be11844, 12-14): a date typed in that format, its slashes
    // included, comes out as typed.
    it('#392: a date typed with its own slashes comes out as typed', () => {
        const inputActionHandler = jest.fn();
        const tree = render(<DriverInfo {...DRIVER} inputActionHandler={inputActionHandler} />);
        [...'04/12/1994'].forEach((key) => {
            const shown = dateField(tree).value;
            act(() => dateField(tree).onChangeText(`${shown}${key}`));
        });
        expect(inputActionHandler.mock.calls.at(-1)).toEqual(['dateofBirth', '04/12/1994']);
    });

    // daxir-qa #392: the digits decide: typed without slashes, pasted, or erased digit by digit.
    it('#392: shows the digits as MM/DD/YYYY however they are typed, and erases them one by one', () => {
        const inputActionHandler = jest.fn();
        const tree = render(<DriverInfo {...DRIVER} inputActionHandler={inputActionHandler} />);
        [...'04121994'].forEach((key) => {
            act(() => dateField(tree).onChangeText(`${dateField(tree).value}${key}`));
        });
        expect(dateField(tree).value).toBe('04/12/1994');

        act(() => dateField(tree).onChangeText('04-12-1994'));
        expect(dateField(tree).value).toBe('04/12/1994');

        // Erasing the day's last digit leaves the month and the day's first, no slash put back after it.
        act(() => dateField(tree).onChangeText('04/1'));
        expect(dateField(tree).value).toBe('04/1');
        act(() => dateField(tree).onChangeText('04/'));
        expect(dateField(tree).value).toBe('04');
        expect(inputActionHandler.mock.calls.at(-1)).toEqual(['dateofBirth', '04']);
    });
});
