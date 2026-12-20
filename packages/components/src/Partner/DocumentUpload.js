import React from 'react';
import { StyleSheet, View } from 'react-native';

import { List, Text } from 'react-native-paper';

import { isWeb } from '../accessibility';
import ListItem from '../List/ListItem';
import { localized } from '../Localization/Localization';
import ScreenWrapperSection from '../ScreenWrapper/ScreenWrapperSection';
import { appTheme } from '../Theme/appTheme';
import DocumentCaptureSlots from './DocumentCaptureSlots';
import { isCaptureComplete, isPdfCapture } from './documentCapture';
import { ruleText } from './viewModel';

// The advice's leading icon, in the list item's own leading slot.
const infoIcon = (props) => <List.Icon {...props} icon="information-outline" />;

/**
 * Contract request #117: a document requirement to send, as the content of its screen (owner, 2026-12-01: no card of
 * its own; the screen's app bar carries the requirement's title, `requirementTitle`). Its description first, as plain
 * text: `subtitle` (what the host names it by besides its title, its vehicle) and the rule's explanation for the
 * market, as the server words it; then its pages to upload (DocumentCaptureSlots), as the server says one version is
 * taken (`item.capture`, K-32); then how to take a good photo of it; then a note (what stands now, announced by a
 * screen reader when it changes). It never sends: the screen sends `pages` with its submit button at the bottom once
 * `isCaptureComplete(item.capture, pages)`.
 *
 * Controlled: the host owns `pages` and gets each change through `onPagesChange(pages)`. While `isSending`, the pages
 * are disabled. The note is that nothing is sent yet once every page is there (owner, 2026-11-04: uploading sends
 * nothing). `readOnly` (a read-only session) offers no pages; the host's `note` says why. `ref` gets the pages'
 * `pick(index)`, which opens that page's source sheet (the photo warning's «Retake», daxir-qa #151).
 *
 * @param {{item: object, subtitle?: ?string, pages?: Array<?object>, onPagesChange?: (pages: Array<?object>) => void,
 *     isSending?: boolean, readOnly?: boolean, note?: ?string, testID?: string}} props
 */
const DocumentUpload = ({
    item,
    subtitle,
    pages = [],
    onPagesChange,
    isSending = false,
    readOnly = false,
    note: hostNote = null,
    testID = 'document-requirement',
    ref,
}) => {
    const explanation = ruleText(item.explanation);
    const notSent =
        !readOnly && !isSending && isCaptureComplete(item.capture, pages)
            ? localized(isPdfCapture(pages) ? 'documentFileNotSent' : 'documentNotSent')
            : null;
    const note = readOnly ? hostNote : notSent;

    // Laid out as the app's screens are (owner, 2026-12-01): its description first, then its pages, then how to take a
    // good photo, then the note. The text and the pages sit in sections with the screen's 16 dp margins
    // (ScreenWrapper.Section), in the page's default text style; the advice is a list item across the width, which
    // keeps Paper's own 16 dp before its icon, in line with the text. The host renders it straight in its screen, with
    // no container around it.
    return (
        <View testID={testID}>
            {subtitle || explanation ? (
                <ScreenWrapperSection withPaddingHorizontal style={styles.description}>
                    {subtitle ? <Text testID={`${testID}-subtitle`}>{subtitle}</Text> : null}
                    {explanation ? <Text testID={`${testID}-explanation`}>{explanation}</Text> : null}
                </ScreenWrapperSection>
            ) : null}
            {readOnly ? null : (
                <>
                    <ScreenWrapperSection withPaddingHorizontal>
                        <DocumentCaptureSlots
                            ref={ref}
                            capture={item.capture}
                            pages={pages}
                            onPagesChange={onPagesChange}
                            isDisabled={isSending}
                            testID={testID}
                        />
                    </ScreenWrapperSection>
                    {/* How to take a good photo of it (owner, 2026-12-01): a list item led by the info icon, after the
                        pages; a short headline with the advice as its supporting text (MD3 list item). On the web the
                        partner picks a file, often on a computer, so the advice does not speak of holding a phone
                        (daxir-qa #150; the web's own text, as LocationRefused.js words it apart, `…Browser`). */}
                    <ListItem
                        title={localized('photoTips')}
                        description={localized(
                            isWeb() ? 'imageQualityRequirementsBrowser' : 'imageQualityRequirements'
                        )}
                        descriptionNumberOfLines={0}
                        left={infoIcon}
                        testID={`${testID}-quality`}
                    />
                </>
            )}
            <ScreenWrapperSection withPaddingHorizontal>
                {/* A polite live region (Android's, and `aria-live` on the web) announces the next step. It stays
                    mounted, empty without a note: a region that appears together with its text is not announced on
                    the web. */}
                <View aria-live="polite">{note ? <Text testID={`${testID}-note`}>{note}</Text> : null}</View>
            </ScreenWrapperSection>
        </View>
    );
};

const styles = StyleSheet.create({
    // The theme's 8 dp between the description's paragraphs.
    description: {
        gap: appTheme.spacing.x2,
    },
});

export default DocumentUpload;
