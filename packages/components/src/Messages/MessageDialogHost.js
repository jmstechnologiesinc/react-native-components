import React, { useRef } from 'react';

import DecisionDialog, { CONFIRM_TONES } from '../DecisionDialog/DecisionDialog';

import { useMessagesControls, useMessagesState } from './MessageCenter';

/**
 * The window's one dialog: the message center's first dialog, drawn by `DecisionDialog` (MD3's basic dialog: 280–560 dp,
 * at most two text actions, the web's modal keyboard contract). It floats above every pane and the navigation, centred
 * in the window over its scrim, as MD3 floats a dialog («Temporary tasks should remain floating regardless of
 * breakpoint, such as a dialog», m3.material.io, Layout › Scaffold › Panes). Any of its actions closes it, then runs
 * what the screen gave it; `confirm.onPress` receives the chosen option (`null` when none was chosen and none was
 * required). The app mounts it once, above every screen.
 */
const MessageDialogHost = () => {
    const { dialogs } = useMessagesState();
    const { closeDialog } = useMessagesControls();
    const dialog = dialogs[0] ?? null;
    // The dialog just answered stays drawn while Paper's dialog animates out.
    const lastShown = useRef(null);
    if (dialog) lastShown.current = dialog;
    const shown = dialog ?? lastShown.current;
    if (!shown) return null;

    const dismiss = () => {
        closeDialog(shown.id);
        shown.dismiss?.onPress?.();
    };
    const confirm = (option) => {
        closeDialog(shown.id);
        shown.confirm?.onPress?.(option ?? null);
    };

    return (
        <DecisionDialog
            key={shown.id}
            visible={Boolean(dialog)}
            icon={shown.icon}
            title={shown.title}
            description={shown.description}
            options={shown.choices}
            optionRequired={shown.choiceRequired ?? false}
            confirmLabel={shown.confirm?.label}
            confirmTone={shown.confirm?.tone ?? CONFIRM_TONES.primary}
            dismissLabel={shown.dismiss?.label}
            dismissable={shown.dismissable ?? true}
            onConfirm={confirm}
            onDismiss={dismiss}
            testID="message-dialog"
        />
    );
};

export default MessageDialogHost;
