import React from 'react';

import { View } from 'react-native';

import { Button, FAB } from 'react-native-paper';
import { appTheme } from '../Theme/appTheme';
import { useInstantWait } from '../useInstantWait';
import { itemSeparator } from '../utils';

const isPrimaryButton = (buttonLength, index) => index === buttonLength - 1;

// One button of the group, so each counts its own wait: its indicator is drawn only past MD3's instant wait
// (`useInstantWait`; m3.material.io, Loading indicator › Usage: «Instant (under 200ms) No indicator»), while the button
// is disabled from the wait's first frame.
const ActionButton = ({ button, isPrimary, isLoading, variant, style, onPress }) => {
    const isPastInstant = useInstantWait(button.isLoading);
    // The host's own value while nothing of this button is on its way.
    const loading = button.isLoading && isPastInstant;
    const disabled = isLoading || button.isLoading || button.isDisabled;

    return variant === 'fab' ? (
        <FAB
            loading={loading}
            disabled={disabled}
            variant={button.variant ? button.variant : isPrimary ? 'primary' : 'secondary'}
            label={button.title}
            onPress={() => onPress?.(button)}
            icon={button.icon}
            style={style}
        />
    ) : (
        <Button
            compact={button.compact}
            theme={button.theme}
            loading={loading}
            textColor={button.textColor}
            disabled={disabled}
            mode={button.mode ? button.mode : isPrimary ? 'contained' : 'outlined'}
            icon={button.icon}
            onPress={() => onPress?.(button)}
        >
            {button.title}
        </Button>
    );
};

/**
 * A row of buttons, the last one the primary. `containerStyle` overrides the row's own (a host that stacks the group
 * under its text gives it no flex).
 *
 * A wait has one indicator (m3.material.io, Progress indicators › Usage: «use a single progress indicator… Don't add
 * progress indicators to every activity»), in the button whose action is on its way (Loading indicator › Placement):
 * `button.isLoading` draws it there. `isLoading` says an action of the group is on its way: every button is disabled
 * meanwhile, so a second one cannot start (owner, 2026-12-05).
 *
 * @param {{buttons: object[], isLoading?: boolean, isStretched?: boolean, style?: object, containerStyle?: object,
 *     onPress?: (button: object) => void, variant?: 'button'|'fab'}} props each button `{title, icon?, isDisabled?,
 *     isLoading?, mode?, variant?, …}`
 */
const ActionGroupButtons = ({
    buttons,
    isLoading,
    isStretched = false,
    style,
    containerStyle,
    onPress,
    variant = 'button',
}) => {
    if (!buttons.length) {
        return null;
    }

    return (
        <View style={[{ flexDirection: 'row', justifyContent: 'flex-end', flex: 1.2 }, containerStyle]}>
            {buttons.map((button, index) => {
                return (
                    <View
                        // Buttons are a short static list; a host-provided `key` wins when it reorders them.
                        key={button.key ?? index}
                        style={[
                            {
                                ...(isStretched ? { flex: 1 } : null),
                                marginRight: itemSeparator(index, buttons.length) ? appTheme.spacing.x2 : 0,
                            },
                            button.contentStyle,
                        ]}
                    >
                        <ActionButton
                            button={button}
                            isPrimary={isPrimaryButton(buttons.length, index)}
                            isLoading={isLoading}
                            variant={variant}
                            style={style}
                            onPress={onPress}
                        />
                    </View>
                );
            })}
        </View>
    );
};

export default ActionGroupButtons;
