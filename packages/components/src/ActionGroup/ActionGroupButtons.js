import React from 'react';

import { View } from 'react-native';

import { Button, FAB } from 'react-native-paper';
import { appTheme } from '../Theme/appTheme';
import { itemSeparator } from '../utils';

const isPrimaryButton = (buttonLength, index) => index === buttonLength - 1;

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
                        {variant === 'fab' ? (
                            <FAB
                                loading={button.isLoading}
                                disabled={isLoading || button.isLoading || button.isDisabled}
                                variant={
                                    button.variant
                                        ? button.variant
                                        : isPrimaryButton(buttons.length, index)
                                        ? 'primary'
                                        : 'secondary'
                                }
                                label={button.title}
                                onPress={() => onPress?.(button)}
                                icon={button.icon}
                                style={style}
                            />
                        ) : (
                            <Button
                                compact={button.compact}
                                theme={button.theme}
                                loading={button.isLoading}
                                textColor={button.textColor}
                                disabled={isLoading || button.isLoading || button.isDisabled}
                                mode={
                                    button.mode
                                        ? button.mode
                                        : isPrimaryButton(buttons.length, index)
                                        ? 'contained'
                                        : 'outlined'
                                }
                                icon={button.icon}
                                onPress={() => onPress?.(button)}
                            >
                                {button.title}
                            </Button>
                        )}
                    </View>
                );
            })}
        </View>
    );
};

export default ActionGroupButtons;
