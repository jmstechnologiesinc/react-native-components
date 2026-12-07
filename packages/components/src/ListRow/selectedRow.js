/**
 * What marks a list row as the selected one, and announces it as the current item (`aria-current`): for a ListRow,
 * or a Paper `List.Item` spread with these props.
 *
 * Filled `surfaceContainerHigh`: the selection of the menu item cards (MediaCard, ProductList.Card), owner 2026-12-04
 * «the color of highlight, selected of the list must be taken from the list card of the menu items». Its content keeps
 * its roles, as the card's does. Listed deviation: MD3's list token is `secondaryContainer` with `onSecondaryContainer`
 * content (ListTokens ItemSelected*), which the owner had kept on 2026-12-02 (B1). Its shape is the item container's,
 * the same 16 dp in every filled state (listItemSize.js), on the row's own width, so selecting never moves its content.
 *
 * @param {boolean} selected
 * @param {{surfaceContainerHigh: string}} colors the theme's colours
 * @returns {{'aria-current'?: 'true', style?: {backgroundColor: string}}}
 */
export const selectedRowProps = (selected, colors) =>
    selected ? { 'aria-current': 'true', style: { backgroundColor: colors.surfaceContainerHigh } } : {};
