import React from 'react';

import * as JMSList from '../List/List';
import ContainerAvatar from '../ContainerAvatar/ContainerAvatar';
import PhotoAvatar from '../PhotoAvatar/PhotoAvatar';
import { IMAGE_SIZE, imageKitLogo, imageKitLogoLqip, imageKitStoreAvatar, imageKitStoreAvatarLqip } from '../utils';

import { interpunct, findAccountingItem, ACCOUNTING_ITEMS } from '@jmstechnologiesinc/commons';
import { formatOrderID } from '@jmstechnologiesinc/order';

import { statusLabel } from './viewModel';

// ADR-0017 §5.4 — «deja de localizar dos veces».
//
// The component took a `status` prop and called `localized(status)` on it, but
// every caller was already passing a localized string — the app's
// `` localized(`order.${order.status}`) ``. So a translated phrase went back
// through the catalogue as if it were a key, found nothing, and survived only
// because `localized` returns its argument when the key is missing. It worked
// by accident, and it stopped working the moment a translation happened to
// match a key.
//
// Now the prop is what it says: `statusLabel` is a LABEL, already localized,
// and the component paints it. `status` stays as a deprecated alias for one
// release (D-51), resolved through the canonical label when it really is a
// status and passed through untouched when it is not — which is exactly what
// the old `localized(status)` did for an already-translated string, and is
// why replacing it changes nothing for a caller that has not migrated.
const labelForLegacyStatus = (value) => {
    if (!value) return null;
    return statusLabel(value) ?? value;
};

/**
 * An order row's leading element, the list item's `left`: the store's logo when the order carries one, whole;
 * otherwise the store's photo, cut around its subject; with neither, `icon`. Drawn as MD3's list avatar (40 dp,
 * IMAGE_SIZE.listAvatar). Every order row leads with it, beside the detail or alone (owner 2026-12-04).
 *
 * @param {{logo?: object, photo?: object, icon?: string, size?: number}} leading `size` the avatar's, fetched at it:
 *     MD3's list avatar unless a caller draws a larger one (a cart's store, at Paper's Avatar default AVATAR_SIZE;
 *     owner, 2026-12-08)
 */
export const orderLeadingOf = ({ logo, photo, icon = 'car-clock', size = IMAGE_SIZE.listAvatar }) => {
    const avatarUri = logo ? imageKitLogo(logo, size) : imageKitStoreAvatar(photo, size);
    const lqipUri = logo ? imageKitLogoLqip(logo, size) : imageKitStoreAvatarLqip(photo, size);
    return avatarUri
        ? (props) => <PhotoAvatar uri={avatarUri} lqipUri={lqipUri} size={size} style={props.style} />
        : (props) => <ContainerAvatar icon={icon} size={size} style={props.style} />;
};

const OrderHistoryOrderItem = ({
    id,
    title,
    photo,
    logo,
    icon,
    statusLabel: label,
    status,
    platform,
    formattedTripStatus,
    amount,
    chips = [],
    items,
}) => {
    const renderDescription = [
        interpunct([formatOrderID(id), platform, findAccountingItem(amount, ACCOUNTING_ITEMS.total)?.formattedValue]),
        interpunct([label ?? labelForLegacyStatus(status), formattedTripStatus]),
    ];

    const renderLeft = orderLeadingOf({ logo, photo, icon });

    return (
        <JMSList.Item
            title={title}
            description={renderDescription}
            titleNumberOfLines={0}
            descriptionNumberOfLines={0}
            chips={(chips.length > 0 ? chips : items || []).map(JMSList.Chip)}
            left={renderLeft}
        />
    );
};

export default OrderHistoryOrderItem;
