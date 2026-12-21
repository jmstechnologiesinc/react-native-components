// Canon §17.5 R1 — THE PRESENTATION TABLES COVER THE PACKAGE'S VOCABULARY.
//
// The tone of a status value and the look of a staff intent are decided in
// `Partner/viewModel.js` (one consumer: request #6 was declined), but the
// values themselves belong to `@jmstechnologiesinc/partner`. So nothing here
// lists a value: every walk starts from the package. A value the package adds
// to a coloured group, or an intent it adds to STAFF_INTENT, fails this suite
// until the view model gives it a tone or a presentation — it never reaches a
// screen as a silent `neutral` or as an unconfirmed button.
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'es', isRTL: false })),
}));

import { EN, ES, LABEL_GROUPS, RULE_CLAUSE, STAFF_INTENT, statusLabelKey } from '@jmstechnologiesinc/partner';

import { registerFlatCatalog, setI18nConfig } from '../../Localization/Localization';
import { STATUS_TONES } from '../../tones';
import {
    CLAUSE_VALUE_KIND,
    INTENT_PRESENTATION,
    LABEL_ONLY_KINDS,
    RULE_CLAUSE_PRESENTATION,
    STATUS_KIND_GROUP,
    TONE_BY_KIND,
    intentAction,
    statusLabel,
    statusTone,
} from '../viewModel';

const has = (table, key) => Object.prototype.hasOwnProperty.call(table, key);
const valuesOfGroup = (group) => Object.values(LABEL_GROUPS[group]);
const TONES = Object.values(STATUS_TONES);

const COLOURED_KINDS = Object.keys(TONE_BY_KIND);

describe('every kind maps to a real LABEL_GROUPS group', () => {
    it.each(Object.entries(STATUS_KIND_GROUP))('%s -> %s', (kind, group) => {
        expect(typeof group).toBe('string');
        expect(has(LABEL_GROUPS, group)).toBe(true);
    });

    it('every kind is either coloured or declared label-only, never both', () => {
        const kinds = Object.keys(STATUS_KIND_GROUP).sort();
        expect([...COLOURED_KINDS, ...LABEL_ONLY_KINDS].sort()).toEqual(kinds);
        expect(COLOURED_KINDS.filter((kind) => LABEL_ONLY_KINDS.includes(kind))).toEqual([]);
    });
});

describe('every value of each coloured group has an explicit tone', () => {
    const cases = COLOURED_KINDS.flatMap((kind) =>
        valuesOfGroup(STATUS_KIND_GROUP[kind]).map((value) => [kind, STATUS_KIND_GROUP[kind], value])
    );

    it('walks a non-empty vocabulary', () => {
        expect(cases.length).toBeGreaterThan(COLOURED_KINDS.length);
    });

    it.each(cases)('%s (%s) / %s', (kind, group, value) => {
        expect(has(TONE_BY_KIND[kind], value)).toBe(true);
        expect(TONES).toContain(TONE_BY_KIND[kind][value]);
        expect(statusTone(kind, value)).toBe(TONE_BY_KIND[kind][value]);
    });

    it.each(COLOURED_KINDS)('%s colours nothing outside its group', (kind) => {
        const members = new Set(valuesOfGroup(STATUS_KIND_GROUP[kind]));
        expect(Object.keys(TONE_BY_KIND[kind]).filter((value) => !members.has(value))).toEqual([]);
    });
});

describe('every staff intent has a presentation', () => {
    it.each(Object.values(STAFF_INTENT))('%s', (intent) => {
        expect(has(INTENT_PRESENTATION, intent)).toBe(true);
        const action = intentAction(intent);
        expect(['primary', 'danger']).toContain(action.tone);
        expect(action.icon).toEqual(expect.any(String));
        expect(action.confirm).toBe(action.tone === 'danger');
    });

    it('presents nothing the package does not declare', () => {
        const intents = new Set(Object.values(STAFF_INTENT));
        expect(Object.keys(INTENT_PRESENTATION).filter((intent) => !intents.has(intent))).toEqual([]);
    });
});

describe('#105: every clause of a requirement\'s rule is placed, once', () => {
    it('the presentation lists exactly the package\'s clauses', () => {
        const placed = RULE_CLAUSE_PRESENTATION.map((entry) => entry.clause);
        expect([...new Set(placed)].sort()).toEqual(Object.values(RULE_CLAUSE).sort());
    });

    // daxir-qa #113: a clause the rule may count in more than one unit (the re-check, in months or in days) is placed
    // once per unit, each entry read in its own: never the same reading twice.
    it('#113: a clause placed more than once is read in a different unit each time', () => {
        const kindsOf = new Map();
        RULE_CLAUSE_PRESENTATION.forEach(({ clause, kind }) =>
            kindsOf.set(clause, [...(kindsOf.get(clause) ?? []), kind])
        );
        kindsOf.forEach((kinds) => expect(new Set(kinds).size).toBe(kinds.length));
        expect(kindsOf.get(RULE_CLAUSE.RECHECK_EVERY_MONTHS)).toEqual([
            CLAUSE_VALUE_KIND.MONTHS,
            CLAUSE_VALUE_KIND.DAYS,
        ]);
    });

    it.each(RULE_CLAUSE_PRESENTATION.map((entry) => [entry.clause, entry]))('%s', (clause, entry) => {
        expect(Object.values(CLAUSE_VALUE_KIND)).toContain(entry.kind);
        expect(entry.valueOf).toEqual(expect.any(Function));
        // A vocabulary value is labelled from a group the package declares.
        expect(entry.kind === CLAUSE_VALUE_KIND.LABEL).toBe(has(LABEL_GROUPS, entry.group));
    });
});

describe('with the package catalogue registered, every kind value is text', () => {
    beforeAll(() => {
        setI18nConfig();
        registerFlatCatalog({ en: EN, es: ES });
    });

    // A TEMPLATE (`vehicle_check`'s `%{actual}` / `%{expected}`, the consent texts' `%{platform}`, a field error's
    // `%{max}`, daxir-qa #180) is reached too, but its values are the caller's: a label call passes none, or the view
    // model fills them (`%{max}`), and i18n-js 3 marks a missing placeholder in a way that nests when it repeats. So a
    // template is checked up to its first placeholder: the catalogue's text, never the bare value.
    const TEMPLATE = /%\{\w+\}/;
    const expectCatalogueText = (label, text) => {
        if (TEMPLATE.test(text)) {
            expect(label.startsWith(text.split(TEMPLATE)[0])).toBe(true);
        } else {
            expect(label).toBe(text);
        }
    };

    const cases = Object.entries(STATUS_KIND_GROUP).flatMap(([kind, group]) =>
        valuesOfGroup(group).map((value) => [kind, value, ES[statusLabelKey(group, value)]])
    );

    it.each(cases)('%s / %s -> %s', (kind, value, label) => {
        expect(label).toEqual(expect.any(String));
        expectCatalogueText(statusLabel(kind, value), label);
    });

    // Every group the package labels, the ones partner 0.1.1 added included (`fact`, `field_error_code`,
    // `rule_error_code`): each value is text in both locales, and `statusLabel` reaches it by the group's name.
    const groupCases = Object.entries(LABEL_GROUPS).flatMap(([group, values]) =>
        Object.values(values).map((value) => [group, value])
    );

    it('walks every group of the package', () => {
        expect(Object.keys(LABEL_GROUPS)).toEqual(
            expect.arrayContaining(['fact', 'field_error_code', 'rule_error_code'])
        );
    });

    it.each(groupCases)('%s / %s is text in en and es', (group, value) => {
        const key = statusLabelKey(group, value);
        expect(EN[key]).toEqual(expect.any(String));
        expect(ES[key]).toEqual(expect.any(String));
        expectCatalogueText(statusLabel(group, value), ES[key]);
    });

    it.each(Object.values(STAFF_INTENT))('intent %s is titled by the catalogue', (intent) => {
        const [intentGroup] = Object.entries(LABEL_GROUPS).find(([, values]) => values === STAFF_INTENT);
        const label = ES[statusLabelKey(intentGroup, intent)];
        expect(label).toEqual(expect.any(String));
        expect(intentAction(intent).title).toBe(label);
    });
});
