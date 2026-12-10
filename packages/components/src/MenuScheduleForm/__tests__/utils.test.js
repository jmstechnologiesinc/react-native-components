import { clockOf, hasInvalidRanges, timeOf, withRangeUpdated } from '../utils';

describe("a time on the reader's clock", () => {
    it.each([
        ['00:00', '12', '00', 'am'],
        ['09:05', '9', '05', 'am'],
        ['12:00', '12', '00', 'pm'],
        ['17:30', '5', '30', 'pm'],
    ])('%s is %s:%s %s, and back', (value, hour, minute, period) => {
        expect(clockOf(value, false)).toEqual({ hour, minute, period });
        expect(timeOf({ hour, minute, period }, false)).toBe(value);
    });

    it('is its own on a clock of 24 hours', () => {
        expect(clockOf('17:30', true)).toEqual({ hour: '17', minute: '30' });
        expect(timeOf({ hour: '7', minute: '5' }, true)).toBe('07:05');
    });

    it("the day's end is midnight", () => {
        expect(clockOf('24:00', false)).toEqual({ hour: '12', minute: '00', period: 'am' });
    });

    it.each([
        ['13', '00'],
        ['0', '00'],
        ['', '00'],
        ['9', '60'],
        ['9', ''],
    ])('«%s:%s» is no time on a clock of 12 hours', (hour, minute) => {
        expect(timeOf({ hour, minute, period: 'am' }, false)).toBeNull();
    });
});

describe('midnight', () => {
    const hours = { monday: [{ startTime: '00:00', endTime: '17:00' }] };

    it("as an end is the day's, so the range is the whole day", () => {
        const allDay = withRangeUpdated(hours, 'monday', 0, 'endTime', '00:00');
        expect(allDay.monday).toEqual([{ startTime: '00:00', endTime: '24:00' }]);
        expect(hasInvalidRanges(allDay)).toBe(false);
    });

    it('is no start of 24:00', () => {
        expect(hasInvalidRanges({ monday: [{ startTime: '24:00', endTime: '09:00' }] })).toBe(true);
    });
});
