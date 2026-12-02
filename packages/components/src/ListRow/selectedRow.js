/**
 * What marks a list row as the selected one, and announces it as the current item (`aria-current`): for a ListRow,
 * or a Paper `List.Item` spread with these props.
 *
 * MD3's selected list item (Compose ListTokens; owner 2026-12-02 closed B1 with the whole set, an Expressive
 * exception: the Baseline list has no selected state, the list-detail requires one): ItemSelectedContainerColor
 * `secondaryContainer`, and its label, supporting text, trailing supporting text and leading/trailing icons
 * `onSecondaryContainer` (ItemSelectedLabelTextColor, …SupportingTextColor, …TrailingSupportingTextColor,
 * …LeadingIconColor, …TrailingIconColor). Paper's `List.Item` draws its title in `onSurface` and hands
 * `onSurfaceVariant` to its description and its `left`/`right` slots, so its own `theme` prop maps both to
 * `onSecondaryContainer` within the row; a slot given its own colour (a status icon) keeps it.
 *
 * @param {boolean} selected
 * @param {{secondaryContainer: string, onSecondaryContainer: string}} colors the theme's colours
 * @returns {{'aria-current'?: 'true', style?: {backgroundColor: string}, theme?: object}}
 */
export const selectedRowProps = (selected, colors) =>
    selected
        ? {
              'aria-current': 'true',
              style: { backgroundColor: colors.secondaryContainer },
              theme: { colors: { onSurface: colors.onSecondaryContainer, onSurfaceVariant: colors.onSecondaryContainer } },
          }
        : {};
