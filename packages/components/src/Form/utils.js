/**
 * A calendar date as typed, shown as the label asks for it, `MM/DD/YYYY` (daxir-qa #366): its digits alone, at most
 * eight, with a slash before the day and before the year as they are reached. The digits decide, not the text, so a
 * date typed with its own slashes, without them or pasted comes out the same (daxir-qa #392), and erasing a digit
 * never meets a slash that puts itself back.
 */
export const calendarDateText = (text) => {
    const digits = String(text ?? '')
        .replace(/\D/g, '')
        .slice(0, 8);
    return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
};
