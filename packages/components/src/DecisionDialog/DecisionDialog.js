import React, { useId, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Button, Dialog, HelperText, Portal, Text } from 'react-native-paper';

import { isWeb } from '../accessibility';
import FormField from '../Form/FormField';
import { PaneSurfaceProvider } from '../Layout/Pane';
import LinearProgress from '../LinearProgress/LinearProgress';
import { localized } from '../Localization/Localization';
import NestedOptionPicker from '../OptionPicker/NestedOptionPicker';
import { useAppTheme } from '../Theme/appTheme';
import { useInstantWait } from '../useInstantWait';
import { useModalFocus } from '../useModalFocus';
import { useScrollDividers } from './useScrollDividers';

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
 * the decision is adverse (`danger`). The confirm is drawn alike in every tone: MD3's dialog actions are text
 * buttons in `primary` (Material Web v0.192 `dialog-action-label-text-color`), with no colour for an adverse
 * decision (MD3 has no destructive role; owner, 2026-12-14). Its label names what happens.
 *
 * The dialog decides nothing (K-32): which options exist, whether the note is
 * required and the error to show come from the host, which has them from the
 * server. Disabling confirm while a required choice or note is empty is a UX
 * courtesy; the server still refuses (`note_required`) and the host shows that
 * in `note.error`.
 *
 * `busy` locks the dialog while the command is in flight: it cannot be
 * dismissed, and confirm shows its progress. When the wait is drawn elsewhere (a progress bar in the body, for a
 * wait the confirm button did not start), `waitInConfirm={false}` keeps the lock without the button's progress
 * (m3.material.io, Loading indicator › Placement: the wait is in the control that started it). `waitOnEdge` (the
 * indicator's accessible name, e.g. «Verifying code») draws the wait as a linear indicator along the dialog's top edge instead (Progress indicators › Placement: «along the
 * edge of a container that's loading»), spanning its width, with no space of its own in the body. `confirmDisabled`
 * is the host's own reason to leave confirm unavailable.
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
 *
 * A choice is a list in the dialog (m3.material.io, Dialogs › Guidelines: basic dialogs «most often appear as alerts or
 * lists»), drawn as Material Components for Android draws a dialog's choice list (`mtrl_alert_select_dialog_*.xml`):
 * each row the dialog's width and pressable edge to edge, its control at the start, its content brought to the
 * dialog's 24 dp edge by the row's own insets (NestedOptionPicker; owner 2026-12-13: «100 % Material Design 3»). The
 * rows are `options` (one choice, radio buttons) or, for a host's own choice, `list` (`{data, renderItem, choiceMade}`:
 * FlatList's data and row, and whether a choice is made, without which confirm stays disabled, «Disable confirming
 * actions until a choice is made»). The description stands above them; the note, the summary and `children` below,
 * inside the dialog's 24 dp edge.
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
    waitInConfirm = true,
    waitOnEdge,
    confirmDisabled = false,
    onConfirm,
    onDismiss,
    list,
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
    const missingChoice =
        (hasOptions && optionRequired && isUnset(currentOption)) || (!hasOptions && list?.choiceMade === false);
    // The dialog's options and a host's `list` are the same rows: MD3 list items of the dialog's width, their control
    // leading (NestedOptionPicker).
    const rows = hasOptions
        ? options.map((option) => ({
              id: option.value,
              title: option.label,
              description: option.description,
              testID: testID ? `${testID}-option-${option.value}` : undefined,
          }))
        : list?.data ?? [];
    const chosen = isUnset(currentOption) ? [] : [{ id: currentOption }];
    const renderRow = hasOptions
        ? ({ item }) => (
              <NestedOptionPicker
                  option={item}
                  selectedOptions={chosen}
                  multiple={false}
                  isDisabled={busy}
                  controlPosition="leading"
                  onOptionPress={(row) => selectOption(row.id)}
              />
          )
        : list?.renderItem;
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
    const dividers = useScrollDividers();
    // Paper's dialog container radius (MD3 extra-large shape: 7 × the theme's roundness).
    const dialogRadius = theme.roundness * 7;

    // MD3's headline is optional (Dialogs › Anatomy); without one the supporting text names the dialog.
    const descriptionId = `${titleId}-description`;
    // Above the rows, the description; below them, the rest. Both inside the dialog's 24 dp edge.
    // Something stands below the description only when there are rows, a note, a summary or children; when nothing does,
    // the space to the actions is the scroll area's own 24 dp (Paper), as MD3 draws it (supporting text to actions: 24).
    const hasContentBelow = rows.length > 0 || Boolean(note) || Boolean(summary) || Boolean(children);
    const header = description ? (
        <Text
            nativeID={web ? descriptionId : undefined}
            variant="bodyMedium"
            style={{
                color: theme.colors.onSurfaceVariant,
                marginBottom: hasContentBelow ? theme.spacing.x4 : 0,
                marginHorizontal: theme.spacing.x6,
            }}
        >
            {description}
        </Text>
    ) : null;
    const footer = (
        <View style={{ paddingHorizontal: theme.spacing.x6 }}>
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
        </View>
    );
    const content = [
        // MD3's optional hero icon, above a centred headline (Dialogs › Anatomy); Paper's own `Dialog.Icon`.
        icon ? <Dialog.Icon key="icon" icon={icon} /> : null,
        title ? (
            <Dialog.Title
                key="title"
                nativeID={web ? titleId : undefined}
                style={icon ? styles.centredTitle : web ? styles.titleInFrame : undefined}
                testID={testID ? `${testID}-title` : undefined}
            >
                {title}
            </Dialog.Title>
        ) : null,
        // Paper's Dialog.ScrollArea, its scroller as Paper documents it, «`ScrollView`, `FlatList` etc. depending on
        // your requirement»: a host's list, as long as its data, a FlatList laid out as it scrolls; the dialog's own
        // options, a few fixed ones, with the rest in one ScrollView.
        <Dialog.ScrollArea
            key="body"
            style={[
                styles.scrollArea,
                { borderTopWidth: dividers.top ? 1 : 0, borderBottomWidth: dividers.bottom ? 1 : 0 },
            ]}
        >
            {list ? (
                <FlatList
                    {...dividers.scrollProps}
                    data={rows}
                    renderItem={renderRow}
                    keyExtractor={(row) => String(row.id)}
                    ListHeaderComponent={header}
                    ListFooterComponent={footer}
                />
            ) : (
                <ScrollView {...dividers.scrollProps}>
                    {header}
                    {rows.map((row) => (
                        <React.Fragment key={String(row.id)}>{renderRow({ item: row })}</React.Fragment>
                    ))}
                    {footer}
                </ScrollView>
            )}
        </Dialog.ScrollArea>,
        <Dialog.Actions key="actions">
            <Button onPress={onDismiss} disabled={busy} testID={testID ? `${testID}-cancel` : undefined}>
                {dismissLabel ?? localized(isAcknowledgement ? 'ok' : 'global.cancel')}
            </Button>
            {isAcknowledgement ? null : (
                <Button
                    loading={waitInConfirm && isPastInstant}
                    disabled={busy || confirmDisabled || missingChoice || missingNote}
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
                    {/* After the content: Paper's Dialog styles its children by position (icon, title, first). */}
                    {waitOnEdge ? (
                        <View
                            style={[
                                styles.waitEdge,
                                { borderTopLeftRadius: dialogRadius, borderTopRightRadius: dialogRadius },
                            ]}
                        >
                            <LinearProgress
                                indeterminate
                                visible={busy}
                                accessibilityLabel={waitOnEdge}
                                testID={testID ? `${testID}-progress` : undefined}
                            />
                        </View>
                    ) : null}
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
    // On the web the frame, not the title, is Paper's first child and gets its 24 dp top margin, so the title drops its
    // own 16 dp as Paper drops it when the title is first (MD3: 24 dp above the headline).
    titleInFrame: {
        marginTop: 0,
    },
    // The web frame sits between Paper's Dialog and its sections: it must
    // shrink like them so a long dialog still scrolls in its ScrollArea.
    // Over the dialog's top edge, clipped to its rounded corners so the bar never leaves the container.
    waitEdge: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        overflow: 'hidden',
    },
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
});

export default DecisionDialog;
