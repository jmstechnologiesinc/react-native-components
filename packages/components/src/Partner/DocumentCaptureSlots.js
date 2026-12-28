import React, { useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Icon } from 'react-native-paper';

import { SIZE_CLASS } from '../Layout/metrics';
import useWindowSizeClass from '../Layout/useWindowSizeClass';
import ImagePickerAvatar from '../ImagePicker/ImagePickerAvatar';
import { PDF_MIME_TYPE } from '../ImagePicker/utils';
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

// The page's icon: half of Paper's Card.Cover (195 dp; owner, 2026-12-28), over MD3's largest, 48 dp.
const PAGE_ICON_SIZE = 195 / 2;

// What each page of a capture is called: one page is the document; two are the front and the back.
const PAGE_NAMES = Object.freeze({
    single: ['global.document'],
    sides: ['documentFront', 'documentBack'],
});

/**
 * One page of the document, as the zone it is uploaded to (owner, 2026-12-28): Paper's filled Card (`contained`) on a
 * soft surface with a dashed outline, which MD3's cards do not have (Paper's `outlined` mode draws its own solid line
 * and takes no other style); that and its icon's size are its deviations from MD3. It is laid out as Paper lays out a
 * card (owner, 2026-12-28): its picture, its Card.Title under it, the page's name, and its Card.Actions. Empty, the
 * picture is the document's `icon` in a Card.Content, with no frame or fill of its own, so the card is as tall as its content;
 * the files taken are the subtitle, and the action is «Upload file». Once taken, the picture is the page
 * (DocumentCovers: it opens full screen to check it) and the actions «Remove» and «Replace»; a PDF's cover already says
 * its name. The actions are text buttons (owner, 2026-12-28), since «Send to review» is the screen's one filled button.
 */
const PageCard = ({ name, formats, icon, page, style, onUpload, onRemove, isDisabled, testID }) => {
    const { colors } = useAppTheme();
    // The scheme's quiet roles: at this size `primary` and the darker surfaces were too strong (owner, 2026-12-28).
    const zone = [
        styles.zone,
        { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outlineVariant },
        style,
    ];
    if (page) {
        return (
            <Card mode="contained" style={zone} testID={testID}>
                <DocumentCovers
                    covers={[{ uri: page.uri, label: name, mimeType: page.type, name: page.fileName }]}
                    testID={testID}
                />
                {page.type === PDF_MIME_TYPE ? null : <Card.Title title={name} />}
                <Card.Actions style={styles.takenActions}>
                    <Button
                        mode="text"
                        onPress={onRemove}
                        disabled={isDisabled}
                        accessibilityLabel={`${localized('remove')}, ${name}`}
                        testID={`${testID}-remove`}
                    >
                        {localized('remove')}
                    </Button>
                    <Button
                        mode="text"
                        onPress={onUpload}
                        disabled={isDisabled}
                        accessibilityLabel={`${localized('documentReplace')}, ${name}`}
                        testID={`${testID}-replace`}
                    >
                        {localized('documentReplace')}
                    </Button>
                </Card.Actions>
            </Card>
        );
    }
    return (
        <Card mode="contained" style={zone} contentStyle={styles.empty} testID={testID}>
            <Card.Content style={styles.picture}>
                <Icon source={icon} size={PAGE_ICON_SIZE} color={colors.outline} />
            </Card.Content>
            <Card.Title title={name} subtitle={formats} />
            <Card.Actions>
                <Button
                    mode="text"
                    onPress={onUpload}
                    disabled={isDisabled}
                    accessibilityLabel={`${localized('documentUploadFile')}, ${name}`}
                    testID={`${testID}-upload`}
                >
                    {localized('documentUploadFile')}
                </Button>
            </Card.Actions>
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
 * @param {{capture?: {pages?: number, pdf?: boolean}, icon?: string, pages?: Array<?object>,
 *     onPagesChange: (pages: Array<?object>) => void, isDisabled?: boolean, testID?: string}} props
 */
const DocumentCaptureSlots = ({
    capture,
    icon = 'image-outline',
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
    const names = isPdfCapture(pages) || pageCountOf(capture) === 1 ? PAGE_NAMES.single : PAGE_NAMES.sides;
    const isCompact = sizeClass === SIZE_CLASS.COMPACT;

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
                if (isDisabled || !Number.isInteger(index) || index < 0 || index >= names.length) return;
                open(index);
            },
        }),
        [isDisabled, names.length]
    );

    return (
        <View style={[isCompact ? styles.stacked : styles.sideBySide, styles.pageGap]}>
            {names.map((name, index) => (
                <PageCard
                    key={name}
                    name={localized(name)}
                    icon={icon}
                    formats={localized(pdf ? 'documentFormatsWithPdf' : 'documentFormats')}
                    page={pages[index] ?? null}
                    style={isCompact ? undefined : styles.shared}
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
    // The sides share the width, both as tall as the tallest: an empty one beside a photo keeps its zone.
    sideBySide: {
        flexDirection: 'row',
    },
    // Side by side, the cards share the row.
    shared: {
        flex: 1,
    },
    // 8 dp between the cards, MD3's most (m3.material.io, Cards › Specs: «Padding between cards: 8dp max»).
    pageGap: {
        gap: appTheme.spacing.x2,
    },
    zone: {
        borderWidth: 1,
        borderStyle: 'dashed',
    },
    // Beside a taller one, the empty card's picture takes the room, so their titles and actions stay in line.
    empty: {
        flexGrow: 1,
    },
    picture: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // In a pane beside a list the two sides can be narrower than their two actions: the second goes below, as
    // DocumentRequirementCard's.
    takenActions: {
        flexWrap: 'wrap',
        rowGap: appTheme.spacing.x2,
    },
});

export default DocumentCaptureSlots;
