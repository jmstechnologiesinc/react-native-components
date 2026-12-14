// How a typed search matches a text, for every picker that filters its options: accents and case do not matter
// («mexico» finds «México», «tes» finds «Tesla»), and each word typed must be somewhere in the text, in any order.
// Moved here from the console's JurisdictionPicker so the app's pickers and this library's match alike.

const folded = (text) =>
    String(text ?? '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase();

/**
 * @param {string} text what is searched (a name, or a name with its code and its place)
 * @param {string} query what the person typed; an empty one matches everything
 * @returns {boolean}
 */
export const matchesSearch = (text, query) => {
    const haystack = folded(text);
    return folded(query)
        .split(/\s+/)
        .filter(Boolean)
        .every((word) => haystack.includes(word));
};

export default matchesSearch;
