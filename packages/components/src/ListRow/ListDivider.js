import React from 'react';

import { Divider } from 'react-native-paper';

import { useListInsets } from '../List/listInsets';

/**
 * The divider between two rows of a list, for the lists MD3 gives one: «Limit dividers to uncontained or complex
 * lists, only when a stronger visual separation is necessary» (m3.material.io/components/lists/guidelines). It is
 * Paper's MD3 Divider (`outlineVariant`, its own thickness), inset as the list's items are (listInsets.js): MD3's 16 dp
 * leading and 24 dp trailing, none inside a Layout `Body`. `inset={false}` lines it up with rows drawn flush (a
 * ListRow with `inset={false}`, a card's content), as ListRow's own `inset` does.
 *
 * Usable as a list's `ItemSeparatorComponent`; it ignores the props a list hands its separators.
 *
 * @param {{inset?: boolean, testID?: string}} props
 */
const ListDivider = ({ inset = true, testID }) => {
    const insets = useListInsets();
    return <Divider style={inset ? insets.divider : null} testID={testID} />;
};

export default ListDivider;
