import React from 'react';

import { TONES } from '@jmstechnologiesinc/order-narration';
import * as ActionGroup from '../ActionGroup/ActionGroup';
import ScreenWrapper from '../ScreenWrapper';

// ADR-0017 §5.4 — the buttons stop reading the status.
//
// WHAT THIS COMPONENT USED TO DO, and why it was the clearest symptom of the
// whole diagnosis: it inferred a button's appearance from the VALUE the button
// would write. `ORDER_STATUS_CANCELLED(button.value)` asked the domain whether
// a string was a cancellation in order to decide a colour, and the print
// button was recognised by `button.value === ORDER_ACTIONS.print` — a constant
// from a different package that happens to collide, on the literal `'print'`,
// with `ITEM_TYPE.print`, which is what the table actually put there
// (§2.2). Appearance was a function of a status, so a status the table did not
// name produced a button with no shape, and a renamed status silently
// restyled the screen.
//
// Now the narration declares a TONE and this component decides what a tone
// looks like here. `order-narration` ships no colour on purpose — it cannot
// see the theme — so this table is the other half of that contract, and it is
// the only place in the slice where MD3 tokens meet the narration. A destructive
// action is a text button like a neutral one, in the text button's own colour:
// MD3 has no destructive role (its error role is for error states), and the
// order-ending requests are confirmed in a dialog first (useOrderView; owner,
// 2026-12-14).
const styleForTone = (tone) => {
    switch (tone) {
        case TONES.destructive:
        case TONES.neutral:
            // Paper's `compact` is no MD3 button (Material Web v0.192: one padding per button; owner, 2026-12-14).
            return { mode: 'text', contentStyle: { flexGrow: 2 } };
        default:
            return { compact: false, contentStyle: { flexGrow: 3 } };
    }
};

const fromAction = (action) => ({
    ...action,
    // `value` is what `onPress` has always carried to the caller. It is the
    // INTENT now, not a status: nothing downstream can write it by accident.
    value: action.intent,
    icon: action.icon || undefined,
    ...styleForTone(action.tone),
});

// C6 (M96): the legacy `buttons` shape (`[{ title, value }]`, a status or an
// ITEM_TYPE as `value`) went with `whatIsTheOrderStatus`; only the narration's
// actions reach this component.
//
// `pendingIntent` names the command on its way: its button carries the wait and
// the others are disabled meanwhile, while the order stays on screen
// (m3.material.io, Loading indicator › Placement; Progress indicators › Usage:
// one indicator per wait; owner, 2026-12-05).
const OrderTransitionButtons = ({ actions, onPress, pendingIntent = null }) => {
    const rendered = actions?.map((action) => ({
        ...fromAction(action),
        isLoading: pendingIntent !== null && action.intent === pendingIntent,
    }));

    return rendered?.length > 0 ? (
        <ScreenWrapper.Container>
            <ScreenWrapper.Section>
                <ActionGroup.Group>
                    <ActionGroup.Buttons
                        buttons={rendered}
                        isLoading={pendingIntent !== null}
                        onPress={(button) => onPress(button)}
                    />
                </ActionGroup.Group>
            </ScreenWrapper.Section>
        </ScreenWrapper.Container>
    ) : null;
};

export default OrderTransitionButtons;
