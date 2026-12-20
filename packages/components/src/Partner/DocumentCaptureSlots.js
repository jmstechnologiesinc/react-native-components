import React, { useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Icon, Text } from 'react-native-paper';

import { SIZE_CLASS } from '../Layout/metrics';
import useWindowSizeClass from '../Layout/useWindowSizeClass';
import ImagePickerAvatar from '../ImagePicker/ImagePickerAvatar';
import { localized } from '../Localization/Localization';
import { appTheme, useAppTheme } from '../Theme/appTheme';
import DocumentCovers from './DocumentCovers';
import { isPdfCapture, pageCountOf, pagesWith, pagesWithout } from './documentCapture';

/**
 * How every document photo is taken (react-native-image-picker options), whatever the document: the highest
 * resolution any of them needs, at full quality, as JPEG.
 * - 5,120 px on the long side at most. A barcode on an ID-1 card (the AAMVA driver's licence PDF417) reads at
 *   ISO/IEC 15415's 5 px per module over AAMVA's minimum module of 0.170 mm: 3,597 px for a card filling 70% of the
 *   frame; an A4 or Letter page at 300 ppi needs 5,011 px. The highest applies. The picker resizes only when both
 *   bounds are set, and never enlarges.
 * - quality 1: no standard backs a lower one, and ICAO asks for no visible compression artefacts.
 * - `compatible`: iOS hands a JPEG instead of a HEIC, which the server does not take (JPEG and PNG only);
 *   `conversionQuality` 1: Android converts a HEIC to JPEG at full quality.
 */
export const DOCUMENT_CAPTURE_OPTIONS = Object.freeze({
    maxWidth: 5120,
    maxHeight: 5120,
    quality: 1,
    assetRepresentationMode: 'compatible',
    conversionQuality: 1,
});

// The upload icon's size (owner's spec, 2026-12-01): 32 dp, between MD3's 24 dp icon and its 40 dp avatar.
const UPLOAD_ICON_SIZE = 32;

// What each page of a capture is called, and what its upload asks: one page is the document; two are the front and
// the back.
const PAGE_WORDS = Object.freeze({
    single: [{ name: 'global.document', prompt: 'documentUpload' }],
    sides: [
        { name: 'documentFront', prompt: 'documentUploadFront' },
        { name: 'documentBack', prompt: 'documentUploadBack' },
    ],
});

/**
 * One page of the document (owner, 2026-12-01, MD3 Baseline with Paper's own components and their defaults): an
 * outlined Paper Card whose Card.Content (Paper's 16 dp padding) holds, centred, the upload icon in the theme's
 * primary, what to upload (titleMedium), the files the server takes (bodySmall, onSurfaceVariant) and «Upload file»
 * (contained), 8 dp between the texts and 16 dp before the button; its height is its content's. Once taken, the card
 * shows the page (DocumentCovers: it opens full screen to check it), named by its side when there are two, and
 * Card.Actions with «Replace» and «Remove».
 */
const PageCard = ({ name, prompt, formats, page, named, style, onUpload, onRemove, isDisabled, testID }) => {
    const { colors } = useAppTheme();
    if (page) {
        return (
            <Card mode="outlined" style={style} testID={testID}>
                <Card.Content style={styles.textGap}>
                    {named ? <Text variant="titleMedium">{name}</Text> : null}
                    <DocumentCovers
                        covers={[{ uri: page.uri, label: name, mimeType: page.type, name: page.fileName }]}
                        testID={testID}
                    />
                </Card.Content>
                <Card.Actions>
                    <Button
                        mode="text"
                        onPress={onUpload}
                        disabled={isDisabled}
                        accessibilityLabel={`${localized('documentReplace')}, ${name}`}
                        testID={`${testID}-replace`}
                    >
                        {localized('documentReplace')}
                    </Button>
                    <Button
                        mode="text"
                        onPress={onRemove}
                        disabled={isDisabled}
                        accessibilityLabel={`${localized('remove')}, ${name}`}
                        testID={`${testID}-remove`}
                    >
                        {localized('remove')}
                    </Button>
                </Card.Actions>
            </Card>
        );
    }
    return (
        <Card mode="outlined" style={style} testID={testID}>
            <Card.Content style={styles.centered}>
                <View style={[styles.centered, styles.textGap]}>
                    <Icon source="file-upload-outline" size={UPLOAD_ICON_SIZE} color={colors.primary} />
                    <Text variant="titleMedium">{prompt}</Text>
                    <Text variant="bodySmall" style={styles.formats}>
                        {formats}
                    </Text>
                </View>
                <Button
                    mode="contained"
                    onPress={onUpload}
                    disabled={isDisabled}
                    accessibilityLabel={`${localized('documentUploadFile')}, ${prompt}`}
                    style={styles.action}
                    testID={`${testID}-upload`}
                >
                    {localized('documentUploadFile')}
                </Button>
            </Card.Content>
        </Card>
    );
};

/**
 * The pages of a document to upload (owner, 2026-12-01): one card per page the server asks for (`capture`: one photo,
 * or the front and the back), each uploaded, checked, replaced or removed on its own. The two sides stand side by side
 * from a medium window up and one above the other on a compact one. A PDF, where `capture.pdf` allows one («Upload
 * PDF» in the sheet), is the whole document: its one card shows the file. Uploading a page sends nothing: the host
 * sends `pages` with its own submit button once `isCaptureComplete`.
 *
 * Controlled: the host owns `pages` (the picker's assets, by page; see documentCapture) and gets each change through
 * `onPagesChange(pages)`. `isDisabled` (a send on its way) disables every page. The source sheet is the library's
 * picker (ImagePickerAvatar `variant="sheet"`: camera, photos, and PDF where allowed), opened by the page that asks,
 * or by the host through `ref.current.pick(index)`.
 *
 * @param {{capture?: {pages?: number, pdf?: boolean}, pages?: Array<?object>, onPagesChange: (pages: Array<?object>)
 *     => void, isDisabled?: boolean, testID?: string}} props
 */
const DocumentCaptureSlots = ({
    capture,
    pages = [],
    onPagesChange,
    isDisabled = false,
    testID = 'document-requirement',
    ref,
}) => {
    const { sizeClass } = useWindowSizeClass();
    const pickerRef = useRef();
    // The page the sheet was opened for: what it hands back goes there.
    const target = useRef(0);
    const pdf = capture?.pdf === true;
    const words = isPdfCapture(pages) || pageCountOf(capture) === 1 ? PAGE_WORDS.single : PAGE_WORDS.sides;
    const formats = localized(pdf ? 'documentFormatsWithPdf' : 'documentFormats');
    const sideBySide = sizeClass !== SIZE_CLASS.COMPACT;

    const open = (index) => {
        target.current = index;
        pickerRef.current?.show();
    };
    // The host opens a page's sheet as the page's own button does: the server's photo warning names the side to take
    // again, and its «Retake» opens that side (daxir-qa #151; a retake goes back to the capture of what was flagged).
    // Only what the page's button could do: nothing while the pages are disabled, nothing for a page not offered.
    useImperativeHandle(
        ref,
        () => ({
            pick: (index) => {
                if (isDisabled || !Number.isInteger(index) || index < 0 || index >= words.length) return;
                open(index);
            },
        }),
        [isDisabled, words.length]
    );

    return (
        <View style={[sideBySide ? styles.sideBySide : styles.stacked, styles.pageGap]}>
            {words.map(({ name, prompt }, index) => (
                <PageCard
                    key={name}
                    name={localized(name)}
                    prompt={localized(prompt)}
                    formats={formats}
                    page={pages[index] ?? null}
                    named={words.length > 1}
                    style={sideBySide ? styles.shared : undefined}
                    onUpload={() => open(index)}
                    onRemove={() => onPagesChange(pagesWithout(pages, index))}
                    isDisabled={isDisabled}
                    testID={`${testID}-page-${index}`}
                />
            ))}
            <ImagePickerAvatar
                ref={pickerRef}
                variant="sheet"
                onChange={(asset) => onPagesChange(pagesWith(pages, target.current, asset))}
                captureOptions={DOCUMENT_CAPTURE_OPTIONS}
                pdf={pdf}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    stacked: {
        flexDirection: 'column',
    },
    // The sides share the width, each as tall as its content.
    sideBySide: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    // Side by side, the cards share the row.
    shared: {
        flex: 1,
    },
    centered: {
        alignItems: 'center',
    },
    // The owner's spec (2026-12-01), in the theme's spacing: 8 dp between the texts, 16 dp before the action and
    // between the pages; the files taken in the theme's muted colour.
    textGap: {
        gap: appTheme.spacing.x2,
    },
    action: {
        marginTop: appTheme.spacing.x4,
    },
    pageGap: {
        gap: appTheme.spacing.x4,
    },
    formats: {
        color: appTheme.colors.onSurfaceVariant,
    },
});

export default DocumentCaptureSlots;
