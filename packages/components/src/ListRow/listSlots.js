import React from 'react';

import { List } from 'react-native-paper';

// Render props for Paper `List.Item` slots (`left`, `right`, `description`),
// built outside the component so a row does not define a new component on
// every render (react/no-unstable-nested-components). Paper calls a slot as a
// function (`left(props)`), so the element it returns keeps its type across
// renders and nothing remounts; icon slots are cached, so a row's props stay
// equal from one render to the next.

const iconSlots = new Map();

/**
 * A `List.Icon` in a slot, in the colour `List.Item` passes it: MD3's list icon (`list-item-leading-icon-color` /
 * `list-item-trailing-icon-color`, on-surface-variant), which a row does not override (owner, 2026-12-14). One
 * function per icon.
 *
 * @param {string} icon
 */
export const iconSlot = (icon) => {
    if (!iconSlots.has(icon)) {
        iconSlots.set(icon, function IconSlot(props) {
            return <List.Icon {...props} icon={icon} />;
        });
    }
    return iconSlots.get(icon);
};

/** A ready-made node in a slot. @param {React.ReactNode} node */
export const nodeSlot = (node) => () => node;
