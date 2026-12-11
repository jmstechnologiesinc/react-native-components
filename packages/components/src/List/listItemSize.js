/**
 * MD3's list item container, in dp: at least 56 tall with a headline alone and 72 with supporting text (androidx
 * compose material3 tokens/ListTokens.kt: ItemOneLineContainerHeight, ItemTwoLineContainerHeight), 8 above and below
 * its content (m3.material.io/components/lists/specs, Baseline: leading element top padding 8), its content centred.
 * Owner, 2026-12-02 (spacing audit §7, C4).
 */
export const MD3_LIST_ITEM = Object.freeze({
    oneLineHeight: 56,
    twoLineHeight: 72,
    verticalPadding: 8,
    threeLineVerticalPadding: 12,
});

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
 * minimum instead. A list whose supporting text is meant to wrap takes `multilineItemStyles`.
 *
 * @param {boolean} hasSupportingText the item shows supporting text (a description, details) under its headline
 * @returns {object}
 */
export const listItemSizeStyle = (hasSupportingText) => (hasSupportingText ? WITH_SUPPORTING_TEXT : ONE_LINE);

/**
 * The ListItem props of a list whose supporting text shows every line (owner, 2026-12-10), over `listItemSizeStyle`:
 * MD3's 12 dp above and below a three-line item (androidx compose material3 ListItem.kt,
 * ListItemThreeLineVerticalPadding) and the line heights of its text (ListTokens.kt: headline body large, supporting
 * text body medium). Every height is then MD3's with nothing measured: 12 + 24 + 2 × 20 + 12 = 88 with two lines of
 * supporting text, and with one, 68, the container's 72. For a leading icon or avatar (40 dp at most): 72 holds no
 * taller element within 12 dp.
 *
 * @param {object} theme
 * @returns {{style: object, titleStyle: object, descriptionStyle: object}}
 */
export const multilineItemStyles = ({ fonts }) => ({
    style: { paddingVertical: MD3_LIST_ITEM.threeLineVerticalPadding - PAPER_ROW_MARGIN },
    titleStyle: { lineHeight: fonts.bodyLarge.lineHeight },
    descriptionStyle: { lineHeight: fonts.bodyMedium.lineHeight },
});

/**
 * A receipt's line above its total (an order summary's charges), over `listItemSizeStyle` through the item's `style`:
 * MD3's 8 dp above and below its content, without the list item's 56/72 dp minimum (owner, 2026-12-04: «reduce the
 * space between the list item of order summary», «only reduce on the item above the total»; 2026-12-08, after seeing
 * MD3's 56 dp: «opción 2», this again); the total keeps the list item's default size. Listed deviation: MD3's lists
 * define no denser item (Compose ListTokens 41.1.19: 56/72/88 dp, no dense variant), though Compose's ListItem keeps a
 * smaller minimum height its caller sets.
 */
export const RECEIPT_ROW = Object.freeze({ minHeight: 0 });