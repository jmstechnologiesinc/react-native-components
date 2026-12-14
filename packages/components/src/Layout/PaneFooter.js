import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Divider, Text } from 'react-native-paper';

import * as ActionGroup from '../ActionGroup/ActionGroup';
import { SNACKBAR_OBSTACLE, useSnackbarObstacle } from '../Messages/MessageCenter';
import { useAppTheme } from '../Theme/appTheme';

export const FOOTER_TONES = Object.freeze({ primary: 'primary', danger: 'danger' });

/**
 * @typedef {object} FooterAction
 * @property {string} key
 * @property {string} label
 * @property {string} [icon]
 * @property {() => void} onPress
 * @property {boolean} [primary] the one contained button; when none says so, the last action that is not
 *     `danger` (an adverse action alone stays outlined: it is never the emphasised default). `primary: false` is never
 *     that default either: an action that ends no flow (a step through a list, leaving it) is not MD3's filled «final
 *     action that completes a flow» (Material Web button.md; owner, 2026-12-14)
 * @property {'primary'|'danger'} [tone] `danger` marks an adverse action: never the contained default. It takes no
 *     colour of its own: MD3 has no destructive role, the button keeps its mode's colours (owner, 2026-12-14)
 * @property {boolean} [disabled]
 * @property {boolean} [loading] this action is on its way: the wait's one indicator, in its button
 */

/**
 * The `ActionGroup.Buttons` entries of a footer's actions: at most one contained button (MD3).
 *
 * @param {FooterAction[]} actions
 */
export const footerButtons = (actions) => {
    const flagged = actions.findIndex((action) => action.primary);
    const lastSafe = actions
        .map((action) => action.tone !== FOOTER_TONES.danger && action.primary !== false)
        .lastIndexOf(true);
    const primaryIndex = flagged >= 0 ? flagged : lastSafe;
    return actions.map((action, index) => ({
        key: action.key,
        title: action.label,
        icon: action.icon,
        isDisabled: action.disabled,
        isLoading: action.loading,
        mode: index === primaryIndex ? 'contained' : 'outlined',
        run: action.onPress,
    }));
};

/**
 * The action bar at the bottom of a pane: an optional caption above the actions, which sit on the trailing
 * side, at most one of them contained. The caption has its own line, as a `Banner`'s text does: beside the
 * buttons a long one ran over them on wide panes. Built on `ActionGroup.Buttons`; `busy` disables every button
 * while an action is on its way; the action's own `loading` draws the wait's one indicator in its button (MD3, owner
 * 2026-12-05). The host decides which actions exist; the footer never does. Renders nothing
 * without a caption or actions.
 *
 * Both opt-in, the defaults as before (the console's footers): `stretched` makes the actions share the footer's
 * whole width (ActionGroup's `isStretched`); `divider={false}` drops the line above it (the cart's checkout, owner
 * 2026-12-04: «the checkout button expand side to side. remove the border»).
 *
 * @param {{caption?: string, actions?: FooterAction[], busy?: boolean, stretched?: boolean, divider?: boolean,
 *     testID?: string}} props
 */
const PaneFooter = ({
    caption,
    actions = [],
    busy = false,
    stretched = false,
    divider = true,
    testID = 'pane-footer',
}) => {
    const { colors, spacing } = useAppTheme();
    // A pinned bar at the bottom of its pane: the one snackbar spot stands above it, never over its actions (MD3
    // Snackbar › Placement, «nudged upwards to avoid … docked toolbars»).
    const obstacle = useSnackbarObstacle(SNACKBAR_OBSTACLE.BOTTOM);
    if (!caption && !actions.length) return null;

    return (
        <View testID={testID} ref={obstacle.ref} onLayout={obstacle.onLayout}>
            {divider ? <Divider /> : null}
            <View style={{ padding: spacing.x4, gap: spacing.x2 }}>
                {caption ? (
                    <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                        {caption}
                    </Text>
                ) : null}
                <ActionGroup.Buttons
                    buttons={footerButtons(actions)}
                    isLoading={busy}
                    isStretched={stretched}
                    containerStyle={styles.actions}
                    onPress={(button) => button.run?.()}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    // Under the caption, the row takes the height of its buttons, not a share of the pane.
    actions: {
        flex: 0,
    },
});

export default PaneFooter;
