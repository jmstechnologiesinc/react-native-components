/**
 * MD3's list item container, in dp: at least 56 tall with a headline alone and 72 with supporting text (androidx
 * compose material3 tokens/ListTokens.kt: ItemOneLineContainerHeight, ItemTwoLineContainerHeight), 8 above and below
 * its content (m3.material.io/components/lists/specs, Baseline: leading element top padding 8), its content centred.
 * Owner, 2026-12-02 (spacing audit §7, C4).
 */
export const MD3_LIST_ITEM = Object.freeze({ oneLineHeight: 56, twoLineHeight: 72, verticalPadding: 8 });

/**
 * The space Paper's `List.Item` keeps above and below its row itself (react-native-paper 5.15.5,
 * src/components/List/ListItem.tsx, `rowV3: { marginVertical: 6 }`), which no prop reaches: the container adds only
 * the rest of MD3's 8.
 */
const PAPER_ROW_MARGIN = 6;

const ONE_LINE = Object.freeze({
    minHeight: MD3_LIST_ITEM.oneLineHeight,
    paddingVertical: MD3_LIST_ITEM.verticalPadding - PAPER_ROW_MARGIN,
    justifyContent: 'center',
});

const WITH_SUPPORTING_TEXT = Object.freeze({ ...ONE_LINE, minHeight: MD3_LIST_ITEM.twoLineHeight });

/**
 * The `style` that gives a Paper `List.Item` MD3's container: through its public `style` prop, Paper untouched.
 *
 * MD3's three-line item (88, 12 above and below) is chosen by how many lines its supporting text takes once laid out
 * (Compose measures it); nothing here measures, so a row whose supporting text wraps grows with it from the two-line
 * minimum instead.
 *
 * @param {boolean} hasSupportingText the item shows supporting text (a description, details) under its headline
 * @returns {object}
 */
export const listItemSizeStyle = (hasSupportingText) => (hasSupportingText ? WITH_SUPPORTING_TEXT : ONE_LINE);
