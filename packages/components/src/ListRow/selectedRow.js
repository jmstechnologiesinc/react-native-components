/**
 * What marks a list row as the selected one (MD3 ListTokens ItemSelectedContainerColor: `secondaryContainer`), and
 * announces it as the current item (`aria-current`): for a ListRow, or a Paper `List.Item` spread with these props.
 *
 * @param {boolean} selected
 * @param {{secondaryContainer: string}} colors the theme's colours
 * @returns {{'aria-current'?: 'true', style?: {backgroundColor: string}}}
 */
export const selectedRowProps = (selected, colors) =>
    selected ? { 'aria-current': 'true', style: { backgroundColor: colors.secondaryContainer } } : {};
