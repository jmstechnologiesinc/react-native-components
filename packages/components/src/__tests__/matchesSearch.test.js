import { matchesSearch } from '../matchesSearch';

// How a typed search matches a picker's option (daxir-qa #362): accents and case do not matter, every word counts.
describe('matchesSearch', () => {
    it.each([
        ['Tesla', 'tes'],
        ['México', 'mexico'],
        ['Mexico', 'MÉX'],
        ['Mercedes-Benz', 'benz merc'],
        ['Tesla', ''],
        ['Tesla', '  '],
    ])('«%s» is found by «%s»', (text, query) => {
        expect(matchesSearch(text, query)).toBe(true);
    });

    it.each([
        ['Toyota', 'tes'],
        ['Mercedes-Benz', 'benz audi'],
        [undefined, 'a'],
    ])('«%s» is not found by «%s»', (text, query) => {
        expect(matchesSearch(text, query)).toBe(false);
    });
});
