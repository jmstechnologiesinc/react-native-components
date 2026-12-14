import React from 'react';
import { StyleSheet } from 'react-native';

import { Button, Card, Icon, Text } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';
import { STATUS_TONES, TONE_ICONS, toneColors } from '../tones';
import { useInstantWait } from '../useInstantWait';

// One action, so each counts its own wait: Paper's wait is drawn only past MD3's instant wait (`useInstantWait`;
// m3.material.io, Loading indicator › Usage: «Instant (under 200ms) No indicator»), the button disabled from its first
// frame. The rest of its props (Card.Actions' `mode`, `compact`, `style` among them) go to Paper's Button as they are.
const BannerAction = ({ loading, disabled, children, ...rest }) => {
    const isPastInstant = useInstantWait(loading);
    return (
        <Button {...rest} loading={isPastInstant} disabled={disabled || loading}>
            {children}
        </Button>
    );
};

/**
 * A prominent message with its actions, toned like a status. MD3 has no banner (m3.material.io/components lists none;
 * Material 2's banner is the only spec), so it is MD3's card, the component for «content and actions on a single
 * topic» (m3 cards guidelines): Paper's filled card (`contained`, no shadow, 12dp corners) on the tone's container
 * (`tones.js`: success, warning, danger, neutral, info; the host theme's `success`/`warning` roles when it declares
 * them), the message in body medium after the tone's icon, the actions as text buttons at the end. Paper's own parts
 * at their own spaces: `Card.Content` alone is 16dp on every side (so the message has as much room under it as above
 * it), `Card.Actions` keeps 8dp around its buttons. The message and icon are drawn in the tone's `onContainer` colour;
 * the actions are MD3's text buttons as they are, in `primary` on every tone (Material Web v0.192 text button
 * `label-text-color`; owner, 2026-12-14), and the icon defaults to the tone's (`TONE_ICONS`), so the meaning never rests on colour
 * alone. It is announced as an alert (polite live region); `visible={false}` draws nothing.
 *
 * `tone={null}` is the UNTONED banner: MD3's filled card as is (`surfaceContainerHighest`, text in `onSurface`,
 * actions in `primary`), only the icon it is given.
 *
 * Where it sits is the host's: it fills the width it is given and adds no margin around it.
 *
 * An action's `loading` is its request on its way: Paper's own wait inside that button, which is disabled meanwhile
 * (m3.material.io, Loading indicator › Placement: inside the button of the action in progress; owner, 2026-12-06), drawn
 * only past MD3's instant wait (`BannerAction`). An action's other props (its `testID` among them) go to its button,
 * as Paper's Banner gave them (`actions.map(({ label, ...others }) => <Button {...others}>)`) before the card.
 *
 * @param {{message: React.ReactNode, tone?: string|null, icon?: string|null, actions?: Array<{label: string,
 *     onPress: () => void, disabled?: boolean, loading?: boolean, testID?: string}>, visible?: boolean, style?: any,
 *     testID?: string}} props
 *     `tone` defaults to `info`; `icon={null}` draws none
 */
const StatusBanner = ({ message, tone = STATUS_TONES.info, icon, actions = [], visible = true, style, testID }) => {
    const theme = useAppTheme();
    if (!visible) {
        return null;
    }

    const untoned = tone === null;
    const colors = toneColors(theme, untoned ? STATUS_TONES.neutral : tone);
    const container = colors.container;
    const onContainer = untoned ? theme.colors.onSurface : colors.onContainer;
    // Untoned, the banner is a plain card, whose icon MD3 draws in primary (Material Web v0.192 card icon colour;
    // owner, 2026-12-14); a tone's icon is its container's «on» colour.
    const iconColor = untoned ? theme.colors.primary : colors.onContainer;
    const iconSource = icon === undefined && !untoned ? TONE_ICONS[tone] ?? TONE_ICONS[STATUS_TONES.neutral] : icon;

    // Only the parts it has: Paper's Card counts every child, an empty one too, and spaces Card.Content by its place
    // among them (alone: 16 above and below; first of two: 16 above only).
    const parts = [
        <Card.Content key="message" style={[styles.message, { gap: theme.spacing.x4 }]}>
            {iconSource ? <Icon source={iconSource} size={theme.spacing.x6} color={iconColor} /> : null}
            <Text variant="bodyMedium" style={[styles.text, { color: onContainer }]}>
                {message}
            </Text>
        </Card.Content>,
    ];
    if (actions.length > 0) {
        parts.push(
            <Card.Actions key="actions">
                {actions.map(({ label, ...action }) => (
                    <BannerAction key={label} mode="text" {...action}>
                        {label}
                    </BannerAction>
                ))}
            </Card.Actions>
        );
    }

    return (
        <Card
            mode="contained"
            style={[{ backgroundColor: container }, style]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            testID={testID}
        >
            {parts}
        </Card>
    );
};

const styles = StyleSheet.create({
    message: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    text: {
        flex: 1,
    },
});

export default StatusBanner;
