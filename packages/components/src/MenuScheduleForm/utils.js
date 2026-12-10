// Pure logic of the menu schedule editor. No react-native imports, so it can be tested in node.
//
// The shape is the one the backend persists (functions/inventory/schedule.js):
//   { monday: [{ startTime: "09:00", endTime: "17:00" }], ... }
//
//  - A day missing from the map is a closed day, and an empty map a closed menu.
//  - endTime <= startTime means the range crosses midnight; "24:00" is a day's end, only as an endTime.

// Presentation order, starting on Monday. The backend indexes by getDay(), which starts on
// Sunday, but that is its own business: here we only paint.
export const DAYS_OF_WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export const DEFAULT_RANGE = { startTime: '09:00', endTime: '17:00' };

const DAY_END = '24:00';
const ALL_DAY_RANGE = { startTime: '00:00', endTime: DAY_END };

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const isValidTime = (value) => TIME_PATTERN.test(value);

const isValidEndTime = (value) => value === DAY_END || isValidTime(value);

export const toMinutes = (value) => {
    const [hours, minutes] = String(value).split(':');

    return Number(hours) * 60 + Number(minutes);
};

const MINUTES_IN_DAY = 24 * 60;
const MINUTES_IN_WEEK = 7 * MINUTES_IN_DAY;

const twoDigits = (number) => String(number).padStart(2, '0');

export const PERIOD = Object.freeze({ am: 'am', pm: 'pm' });

/**
 * A time as a clock shows it, in the parts its reader edits.
 *
 * @param {string} value "HH:MM"
 * @param {boolean} is24Hour the reader's clock
 * @returns {{hour: string, minute: string, period?: string}}
 */
export const clockOf = (value, is24Hour) => {
    const minutes = toMinutes(value) % MINUTES_IN_DAY;
    const hour = Math.floor(minutes / 60);
    const minute = twoDigits(minutes % 60);

    if (is24Hour) return { hour: twoDigits(hour), minute };
    return { hour: String(hour % 12 || 12), minute, period: hour < 12 ? PERIOD.am : PERIOD.pm };
};

const isNumberIn = (text, min, max) => /^\d{1,2}$/.test(text) && Number(text) >= min && Number(text) <= max;

export const isClockHour = (hour, is24Hour) => (is24Hour ? isNumberIn(hour, 0, 23) : isNumberIn(hour, 1, 12));

export const isClockMinute = (minute) => isNumberIn(minute, 0, 59);

/**
 * The time a clock's parts are, `clockOf`'s other way round.
 *
 * @returns {?string} "HH:MM", or null while they are no time
 */
export const timeOf = ({ hour, minute, period }, is24Hour) => {
    if (!isClockHour(hour, is24Hour) || !isClockMinute(minute)) return null;

    const hours = is24Hour ? Number(hour) : (Number(hour) % 12) + (period === PERIOD.pm ? 12 : 0);
    return `${twoDigits(hours)}:${twoDigits(Number(minute))}`;
};

const withDay = (schedule, day, ranges) => {
    const next = { ...(schedule || {}) };

    if (ranges.length === 0) {
        delete next[day];
    } else {
        next[day] = ranges;
    }

    return next;
};

export const rangesOf = (schedule, day) => (schedule || {})[day] || [];

const everyDay = (range) => Object.fromEntries(DAYS_OF_WEEK.map((day) => [day, [{ ...range }]]));

export const ALL_DAY_WEEK = everyDay(ALL_DAY_RANGE);

export const isOpenAllDay = (schedule) =>
    DAYS_OF_WEEK.every((day) =>
        rangesOf(schedule, day).some(
            ({ startTime, endTime }) => startTime === ALL_DAY_RANGE.startTime && endTime === DAY_END
        )
    );

export const withRangeAdded = (schedule, day) =>
    withDay(schedule, day, [...rangesOf(schedule, day), { ...DEFAULT_RANGE }]);

export const withRangeRemoved = (schedule, day, index) =>
    withDay(
        schedule,
        day,
        rangesOf(schedule, day).filter((_range, i) => i !== index)
    );

export const withRangeUpdated = (schedule, day, index, field, value) => {
    // Midnight as an end is the day's, so that a range from midnight to midnight is the whole day.
    const time = field === 'endTime' && value === ALL_DAY_RANGE.startTime ? DAY_END : value;

    return withDay(
        schedule,
        day,
        rangesOf(schedule, day).map((range, i) => (i === index ? { ...range, [field]: time } : range))
    );
};

export const RANGE_PROBLEM = Object.freeze({ format: 'format', sameTime: 'sameTime' });

// Used to block the save button: the backend would reject these schedules anyway, and it is better
// to say so before the call.
export const invalidRanges = (schedule) => {
    const results = [];

    for (const day of DAYS_OF_WEEK) {
        rangesOf(schedule, day).forEach((range, index) => {
            if (!isValidTime(range.startTime) || !isValidEndTime(range.endTime)) {
                results.push({ day, index, reason: RANGE_PROBLEM.format });
            } else if (range.startTime === range.endTime) {
                results.push({ day, index, reason: RANGE_PROBLEM.sameTime });
            }
        });
    }

    return results;
};

export const hasInvalidRanges = (schedule) => invalidRanges(schedule).length > 0;

/** Why a range is one of those (`RANGE_PROBLEM`), or undefined. */
export const rangeProblem = (schedule, day, index) =>
    invalidRanges(schedule).find((entry) => entry.day === day && entry.index === index)?.reason;

// Two ranges share some time of the week, which goes round: Sunday's night goes on into Monday.
const overlap = (a, b) =>
    [-MINUTES_IN_WEEK, 0, MINUTES_IN_WEEK].some((shift) => a.start < b.end + shift && b.start + shift < a.end);

/**
 * The days with hours that overlap others, theirs or those of the night before: the menu is open through all of them,
 * so they are only worth a warning.
 *
 * @returns {string[]}
 */
export const overlappingDays = (schedule) => {
    const ranges = DAYS_OF_WEEK.flatMap((day, dayIndex) =>
        rangesOf(schedule, day)
            .filter((_range, index) => !rangeProblem(schedule, day, index))
            .map(({ startTime, endTime }) => {
                const start = dayIndex * MINUTES_IN_DAY + toMinutes(startTime);
                const end = dayIndex * MINUTES_IN_DAY + toMinutes(endTime);

                return { day, start, end: end <= start ? end + MINUTES_IN_DAY : end };
            })
    );

    return DAYS_OF_WEEK.filter((day) =>
        ranges.some((range) => range.day === day && ranges.some((other) => other !== range && overlap(range, other)))
    );
};
