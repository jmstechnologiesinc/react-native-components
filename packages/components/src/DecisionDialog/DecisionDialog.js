import React, { useId, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Button, Dialog, HelperText, Portal, RadioButton, Text } from 'react-native-paper';

import { isWeb } from '../accessibility';
import FormField from '../Form/FormField';
import { PaneSurfaceProvider } from '../Layout/Pane';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { useInstantWait } from '../useInstantWait';
import { useModalFocus } from '../useModalFocus';

export const CONFIRM_TONES = Object.freeze({ primary: 'primary', danger: 'danger' });

// MD3 caps a basic dialog at 560dp. Only a window wide enough to leave room
// around it gets the cap: on a phone the dialog keeps Paper's own margins, so
// the mobile layout is unchanged.
const MAX_DIALOG_WIDTH = 560;

const isBlank = (value) => !value || !String(value).trim();

// A choice of `0` or `false` is a choice.
const isUnset = (value) => value === undefined || value === null || value === '';

/**
 * A decision confirmed in a dialog: an optional choice among `options` (a
 * reason, say), an optional note, and a confirm button whose tone says whether
 * the decision is adverse (`danger`).
 *
 * The dialog decides nothing (K-32): which options exist, whether the note is
 * required and the error to show come from the host, which has them from the
 * server. Disabling confirm while a required choice or note is empty is a UX
 * courtesy; the server still refuses (`note_required`) and the host shows that
 * in `note.error`.
 *
 * `busy` locks the dialog while the command is in flight: it cannot be
 * dismissed, and confirm shows its progress.
 *
 * On the web it is a real modal dialog (WAI-ARIA): `role="dialog"`,
 * `aria-modal` and `aria-labelledby` its title; focus moves into it when it
 * opens, Tab stays inside, Esc dismisses it unless `busy`, and focus returns
 * to what opened it (`useModalFocus`). Native renders exactly as before.
 *
 * It is the app's one basic dialog (messaging program, 2026-12-11), so its actions are MD3's (m3.material.io,
 * Dialogs › Guidelines): at most two text buttons, the dismissive one first and the confirming one closest to the
 * edge («Display two text buttons next to one another»); without `confirmLabel` it is an acknowledgement, its one
 * button `dismissLabel` («A single action may be provided only if it's an acknowledgement»). `optionRequired={false}`
 * lets the confirmation go with no option chosen (an optional answer); `dismissable={false}` keeps the dialog until
 * one of its buttons is pressed. `icon` (a Paper icon source) is MD3's optional hero icon.
 */
const DecisionDialog = ({
    visible,
    icon,
    title,
    description,
    options,
    selectedOption,
    onSelectOption,
    optionRequired = true,
    note,
    summary,
    confirmLabel,
    confirmTone = CONFIRM_TONES.primary,
    dismissLabel,
    dismissable = true,
    busy = false,
    onConfirm,
    onDismiss,
    children,
    testID,
}) => {
    const theme = useAppTheme();
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();
    const isWide = windowWidth > MAX_DIALOG_WIDTH + 2 * theme.spacing.x12;
    // On the web nothing above the frame bounds its height: without this a long dialog is cut by the window, and its
    // ScrollArea, with room for all, never scrolls (daxir-qa #316).
    const maxHeight = windowHeight - 2 * theme.spacing.x12;
    // Uncontrolled when the host passes no `onSelectOption`: Paper's
    // RadioButton.Group throws on press without a handler.
    const [ownOption, setOwnOption] = useState(selectedOption);
    const isControlled = typeof onSelectOption === 'function';
    const currentOption = isControlled ? selectedOption : ownOption;
    const selectOption = isControlled ? onSelectOption : setOwnOption;
    const hasOptions = Array.isArray(options) && options.length > 0;
    const isDanger = confirmTone === CONFIRM_TONES.danger;
    const missingChoice = hasOptions && optionRequired && isUnset(currentOption);
    const missingNote = Boolean(note?.required) && isBlank(note?.value);
    const isAcknowledgement = !confirmLabel;
    const web = isWeb();
    const titleId = `decision-dialog-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
    // Only one of its buttons closes a dialog that is not dismissable, or one whose decision is on its way.
    const dismiss = busy || !dismissable ? undefined : onDismiss;
    const frameRef = useModalFocus({ visible: Boolean(visible) && web, onDismiss: dismiss });
    // The confirm button's wait is drawn only past MD3's instant wait (m3.material.io, Loading indicator › Usage:
    // «Instant (under 200ms) No indicator»); `busy` locks the dialog from its first frame.
    const isPastInstant = useInstantWait(busy);

    // MD3's headline is optional (Dialogs › Anatomy); without one the supporting text names the dialog.
    const descriptionId = `${titleId}-description`;
    const content = [
        // MD3's optional hero icon, above a centred headline (Dialogs › Anatomy); Paper's own `Dialog.Icon`.
        icon ? <Dialog.Icon key="icon" icon={icon} /> : null,
        title ? (
            <Dialog.Title
                key="title"
                nativeID={web ? titleId : undefined}
                style={icon ? styles.centredTitle : undefined}
                testID={testID ? `${testID}-title` : undefined}
            >
                {title}
            </Dialog.Title>
        ) : null,
        <Dialog.ScrollArea key="body" style={styles.scrollArea}>
            <ScrollView contentContainerStyle={{ paddingHorizontal: theme.spacing.x6 }}>
                {description ? (
                    <Text
                        nativeID={web ? descriptionId : undefined}
                        variant="bodyMedium"
                        style={{ color: theme.colors.onSurfaceVariant, marginBottom: theme.spacing.x4 }}
                    >
                        {description}
                    </Text>
                ) : null}

                {hasOptions ? (
                    <RadioButton.Group value={currentOption} onValueChange={selectOption}>
                        {options.map((option) => (
                            <React.Fragment key={option.value}>
                                <RadioButton.Item
                                    mode="android"
                                    position="leading"
                                    label={option.label}
                                    value={option.value}
                                    disabled={busy}
                                    accessibilityLabel={
                                        option.description ? `${option.label}, ${option.description}` : option.label
                                    }
                                    labelStyle={styles.optionLabel}
                                    style={styles.option}
                                    testID={testID ? `${testID}-option-${option.value}` : undefined}
                                />
                                {option.description ? (
                                    <Text
                                        variant="bodySmall"
                                        style={{
                                            color: theme.colors.onSurfaceVariant,
                                            paddingLeft: theme.spacing.x12,
                                            marginBottom: theme.spacing.x2,
                                        }}
                                    >
                                        {option.description}
                                    </Text>
                                ) : null}
                            </React.Fragment>
                        ))}
                    </RadioButton.Group>
                ) : null}

                {note ? (
                    <>
                        {/* The form's common field: in error it gets MD3's error state and icon (messaging C5). */}
                        <FormField
                            mode="outlined"
                            multiline
                            label={note.label}
                            value={note.value}
                            onChangeText={note.onChangeText}
                            error={Boolean(note.error)}
                            disabled={busy}
                            accessibilityLabel={note.label}
                            style={{ marginTop: theme.spacing.x2 }}
                            testID={testID ? `${testID}-note` : undefined}
                        />
                        <HelperText
                            type={note.error ? 'error' : 'info'}
                            visible={Boolean(note.error || note.required)}
                            padding="none"
                        >
                            {note.error || localized('global.required')}
                        </HelperText>
                    </>
                ) : null}

                {typeof summary === 'string' ? <Text variant="bodyMedium">{summary}</Text> : summary}

                {children}
            </ScrollView>
        </Dialog.ScrollArea>,
        <Dialog.Actions key="actions">
            <Button onPress={onDismiss} disabled={busy} testID={testID ? `${testID}-cancel` : undefined}>
                {dismissLabel ?? localized(isAcknowledgement ? 'ok' : 'global.cancel')}
            </Button>
            {isAcknowledgement ? null : (
                <Button
                    textColor={isDanger ? theme.colors.error : undefined}
                    loading={isPastInstant}
                    disabled={busy || missingChoice || missingNote}
                    onPress={() => onConfirm?.(currentOption)}
                    testID={testID ? `${testID}-confirm` : undefined}
                >
                    {confirmLabel}
                </Button>
            )}
        </Dialog.Actions>,
    ];

    // Its content stands on the dialog, not on the screen that opened it: Paper's MD3 dialog container is level 3.
    return (
        <Portal>
            <PaneSurfaceProvider color={theme.colors.elevation.level3}>
                <Dialog
                    visible={visible}
                    dismissable={!busy && dismissable}
                    onDismiss={dismiss}
                    style={[isWide ? styles.wideDialog : null, web ? { maxHeight } : null]}
                >
                    {web ? (
                        <View
                            ref={frameRef}
                            role="dialog"
                            aria-modal
                            aria-labelledby={title ? titleId : descriptionId}
                            style={styles.webFrame}
                            testID={testID ? `${testID}-frame` : undefined}
                        >
                            {content}
                        </View>
                    ) : (
                        content
                    )}
                </Dialog>
            </PaneSurfaceProvider>
        </Portal>
    );
};

const styles = StyleSheet.create({
    // Under a hero icon the headline is centred (MD3 Dialogs › Anatomy; Paper's `Dialog.Icon` example).
    centredTitle: {
        textAlign: 'center',
    },
    // The web frame sits between Paper's Dialog and its sections: it must
    // shrink like them so a long dialog still scrolls in its ScrollArea.
    webFrame: {
        flexShrink: 1,
        minHeight: 0,
    },
    wideDialog: {
        alignSelf: 'center',
        width: MAX_DIALOG_WIDTH,
    },
    scrollArea: {
        paddingHorizontal: 0,
    },
    option: {
        paddingHorizontal: 0,
    },
    optionLabel: {
        textAlign: 'left',
    },
});

export default DecisionDialog;
