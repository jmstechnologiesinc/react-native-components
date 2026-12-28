import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { List, Text } from 'react-native-paper';

import { isWeb } from '../accessibility';
import { listIcon } from '../Landing/listLeading';
import ListItem from '../List/ListItem';
import { listItemSizeStyle, multilineItemStyles } from '../List/listItemSize';
import { localized } from '../Localization/Localization';
import MutedText from '../MutedText/MutedText';
import ScreenWrapperSection from '../ScreenWrapper/ScreenWrapperSection';
import { appTheme, useAppTheme } from '../Theme/appTheme';
import DocumentCaptureSlots from './DocumentCaptureSlots';
import { isCaptureComplete, isPdfCapture } from './documentCapture';
import { ruleText } from './viewModel';

/**
 * Contract request #117: a document requirement to send, as the content of its screen (owner, 2026-12-01: no card of
 * its own; the screen's app bar carries the requirement's title, `requirementTitle`). First a list item led by `icon`
 * (owner, 2026-12-28): `subtitle` (what the host names it by besides its title, its vehicle) over `status` (where it
 * stands, in the host's words), or the one of them the host gives; then the rule's explanation for the market, as the
 * server words it, as body text; then its pages to upload (DocumentCaptureSlots), as the server says one version
 * is taken (`item.capture`, K-32), each with `icon` until its photo is there, with the note under them (what stands now, announced by a screen reader when it
 * changes); then how to take a good photo of it, in an accordion. It never sends:
 * the screen sends `pages` with its submit button at the bottom once `isCaptureComplete(item.capture, pages)`.
 *
 * Controlled: the host owns `pages` and gets each change through `onPagesChange(pages)`. While `isSending`, the pages
 * are disabled. The note is that nothing is sent yet once every page is there (owner, 2026-11-04: uploading sends
 * nothing). `readOnly` (a read-only session) offers no pages; the host's `note` says why. `ref` gets the pages'
 * `pick(index)`, which opens that page's source sheet (the photo warning's «Retake», daxir-qa #151).
 *
 * @param {{item: object, subtitle?: ?string, status?: ?string, icon?: string, pages?: Array<?object>,
 *     onPagesChange?: (pages: Array<?object>) => void, isSending?: boolean, readOnly?: boolean, note?: ?string,
 *     testID?: string}} props
 */
const DocumentUpload = ({
    item,
    subtitle,
    status,
    icon,
    pages = [],
    onPagesChange,
    isSending = false,
    readOnly = false,
    note: hostNote = null,
    testID = 'document-requirement',
    ref,
}) => {
    const theme = useAppTheme();
    // Open until she closes it (owner, 2026-12-28).
    const [isAdviceOpen, setIsAdviceOpen] = useState(true);
    const explanation = ruleText(item.explanation);
    const headline = subtitle ?? status;
    const isComplete = isCaptureComplete(item.capture, pages);
    const notSent =
        !readOnly && !isSending && isComplete
            ? localized(isPdfCapture(pages) ? 'documentFileNotSent' : 'documentNotSent')
            : null;
    const note = readOnly ? hostNote : notSent;

    // Laid out as the app's screens are (owner, 2026-12-01): its description first, then its pages and their line, then
    // how to take a good photo (owner, 2026-12-28). The text and the pages sit in sections with the screen's 16 dp
    // margins (ScreenWrapper.Section); the list items go across the width, which keeps Paper's own 16 dp before their
    // icon, in line with the text. The host renders it straight in its screen, with no container around it.
    return (
        <View style={styles.content} testID={testID}>
            {headline ? (
                <ListItem
                    title={headline}
                    description={subtitle && status ? status : undefined}
                    titleNumberOfLines={0}
                    descriptionNumberOfLines={0}
                    left={icon ? listIcon(icon) : undefined}
                    {...multilineItemStyles(theme)}
                    testID={`${testID}-status`}
                />
            ) : null}
            {explanation ? (
                <ScreenWrapperSection withPaddingHorizontal>
                    {/* What is asked of her, so body text and not a hint (owner, 2026-12-28), as DocumentRequirementCard. */}
                    <Text variant="bodyMedium" testID={`${testID}-explanation`}>
                        {explanation}
                    </Text>
                </ScreenWrapperSection>
            ) : null}
            <ScreenWrapperSection withPaddingHorizontal>
                {readOnly ? null : (
                    <DocumentCaptureSlots
                        ref={ref}
                        capture={item.capture}
                        icon={icon}
                        pages={pages}
                        onPagesChange={onPagesChange}
                        isDisabled={isSending}
                        testID={testID}
                    />
                )}
                {/* A polite live region (Android's, and `aria-live` on the web) announces the next step. It stays
                    mounted, empty without a note: a region that appears together with its text is not announced on
                    the web. */}
                <View aria-live="polite">
                    {note ? (
                        <MutedText style={styles.note} testID={`${testID}-note`}>
                            {note}
                        </MutedText>
                    ) : null}
                </View>
            </ScreenWrapperSection>
            {/* How to take a good photo of it (owner, 2026-12-01), under the pages and open at first (owner,
                2026-12-28): Paper's accordion led by the info icon, composed as FaqAccordion does (MD3's 56 dp one-line
                item, the words in the system's ListItem, which Paper puts under the headline), the advice in MD3's
                supporting text size. On the web the partner picks a file, often on a computer, so the advice does not
                speak of holding a phone (daxir-qa #150; the web's own text, as LocationRefused.js words it apart,
                `…Browser`). */}
            {readOnly ? null : (
                <List.Accordion
                    title={localized('photoTips')}
                    titleNumberOfLines={0}
                    left={listIcon('information-outline')}
                    style={listItemSizeStyle(false)}
                    expanded={isAdviceOpen}
                    onPress={() => setIsAdviceOpen((isOpen) => !isOpen)}
                    testID={`${testID}-quality`}
                >
                    <ListItem
                        title={localized(isWeb() ? 'imageQualityRequirementsBrowser' : 'imageQualityRequirements')}
                        titleNumberOfLines={0}
                        titleVariant="bodyMedium"
                        testID={`${testID}-quality-advice`}
                    />
                </List.Accordion>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    // 24 dp between the text, the pages and the advice, as the system parts a screen's pieces (SectionStack): these 8
    // with the 8 dp each section keeps above and below it, and Paper's own 8 dp over the accordion's row.
    content: {
        gap: appTheme.spacing.x2,
    },
    // The theme's 8 dp between the pages and the note, on the note: without one there is no space.
    note: {
        paddingTop: appTheme.spacing.x2,
    },
});

export default DocumentUpload;
