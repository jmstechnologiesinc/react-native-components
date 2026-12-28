import React, { useState } from 'react';
import { Dimensions, Platform, ScrollView, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import {
    EN,
    ES,
    REQUIREMENT_BUCKET,
    REQUIREMENT_CAUSE,
    REQUIREMENT_GROUP,
    REQUIREMENT_KEYS,
} from '@jmstechnologiesinc/partner';
import { Button, Card, Provider, Text } from 'react-native-paper';

import { LayoutContext, NO_LAYOUT } from '../../Layout/LayoutContext';
import { paneMetrics } from '../../Layout/metrics';
import { registerFlatCatalog, setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import DocumentUpload from '../DocumentUpload';
import { isCaptureComplete, pagesWith, pagesWithout } from '../documentCapture';
import DocumentRequirementCard from '../DocumentRequirementCard';
import DocumentVersionList from '../DocumentVersionList';
import { checklistRows, requirementTitle } from '../viewModel';

// The photo sheet is the native picker; here it is a stand-in that records being opened and the capture options it was
// given, and hands back the photo a test gives it, through the same ref and `onChange` the card uses.
const mockPicker = { shown: 0, take: null, captureOptions: null, pdf: null };
jest.mock('../../ImagePicker/ImagePickerAvatar', () => {
    const React = require('react');
    const Sheet = React.forwardRef(({ onChange, captureOptions, pdf }, ref) => {
        React.useImperativeHandle(ref, () => ({
            show: () => {
                mockPicker.shown += 1;
            },
        }));
        mockPicker.take = onChange;
        mockPicker.captureOptions = captureOptions;
        mockPicker.pdf = pdf;
        return null;
    });
    return { __esModule: true, default: Sheet };
});

// Paper animates on timers; fake ones, and unmounting after each test, keep those animations from firing after the
// environment is torn down.
jest.useFakeTimers();

const mounted = [];
const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};

beforeAll(() => {
    setI18nConfig();
    registerFlatCatalog({ en: EN, es: ES });
});

beforeEach(() => {
    mockPicker.shown = 0;
    mockPicker.take = null;
    mockPicker.captureOptions = null;
    mockPicker.pdf = null;
});

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
    jest.restoreAllMocks();
});

// Every string a host Text renders, in order.
const textsOf = (tree) =>
    tree.root
        .findAll((node) => node.type === 'Text' && typeof node.props.children === 'string')
        .map((node) => node.props.children);
const buttonOf = (tree, testID) =>
    tree.root.findAll((node) => node.props.testID === testID && typeof node.props.onPress === 'function')[0];
const hasTestID = (tree, testID) => tree.root.findAll((node) => node.props.testID === testID).length > 0;
const propsOf = (tree, testID) => tree.root.findAll((node) => node.props.testID === testID)[0].props;
const press = (tree, testID) => act(() => buttonOf(tree, testID).props.onPress());
const take = (photo) => act(() => mockPicker.take(photo));

const INSPECTION = {
    id: 'car1.vehicle_inspection',
    requirementKey: 'vehicle_inspection',
    vehicleId: 'car1',
    bucket: 'eventually_due',
    cause: 'expiring_within_notice',
    evidence: 'document',
    label: { en: 'Annual vehicle safety inspection', es: 'Inspección anual de seguridad del vehículo' },
    explanation: { en: 'The current Massachusetts safety inspection.', es: 'La inspección de seguridad vigente.' },
    documentType: 'state_safety_inspection_report',
    capture: { pages: 1, pdf: true },
    versions: [],
};
const LICENCE = {
    id: 'driver_license',
    requirementKey: 'driver_license',
    bucket: 'currently_due',
    cause: 'missing',
    evidence: 'document',
    documentType: 'driver_licence',
    // As the server says it (documentTypes.js DOCUMENT_CAPTURE): the licence is a photo only.
    capture: { pages: 2, pdf: false },
    versions: [],
};
const AT = 1793249082020;
const BOTH_SIDES = [
    { uri: 'file:///front.jpg', label: 'Front' },
    { uri: 'file:///back.jpg', label: 'Back' },
];
// Both sides' covers in a card whose content is `width` wide. The renderer lays nothing out, so the width the covers
// read before the first paint (Layout `useLayoutWidth`) is the one their parents give them.
const coversIn = (width) => (
    <Provider theme={appTheme}>
        <LayoutContext.Provider value={{ ...NO_LAYOUT, width }}>
            <DocumentRequirementCard item={LICENCE} covers={BOTH_SIDES} />
        </LayoutContext.Provider>
    </Provider>
);
const renderCovers = (width) => {
    let tree;
    act(() => {
        tree = renderer.create(coversIn(width));
    });
    mounted.push(tree);
    return tree;
};
// A new width for the covers (a resized window, a rotated phone).
const layOut = (tree, width) => act(() => tree.update(coversIn(width)));
// A column of MD3's feed: the narrowest a cover is shown whole, side by side (the theme's tokens are scaled under jest).
const { fixedPane: FEED_COLUMN } = paneMetrics(appTheme);

describe('requirementTitle', () => {
    it("is the rule's own name for the market, in the reader's language", () => {
        expect(requirementTitle(INSPECTION)).toBe('Annual vehicle safety inspection');
    });

    it("is the catalogue's name when the rule has none", () => {
        expect(requirementTitle(LICENCE)).toBe(EN['partner.requirement.driver_license']);
        expect(requirementTitle({ requirementKey: 'car1.vehicle_insurance' })).toBe(
            EN['partner.requirement.vehicle_insurance']
        );
    });
});

// daxir-qa #353 (owner 2026-12-21, sheet B3): the store's phone and its legal entity, which the server puts in one
// group, as the hub lists them. `urgencyOf` stands for the caller's order of its rows, the most urgent first (the
// app's RequirementsChecklistView BUCKET_ORDER).
describe('checklistRows', () => {
    const URGENCY = [
        REQUIREMENT_BUCKET.PAST_DUE,
        REQUIREMENT_BUCKET.CURRENTLY_DUE,
        REQUIREMENT_BUCKET.PENDING_VERIFICATION,
        REQUIREMENT_BUCKET.EVENTUALLY_DUE,
    ];
    const urgencyOf = (bucket) => (URGENCY.includes(bucket) ? URGENCY.indexOf(bucket) : URGENCY.length);
    const itemOf = (requirementKey, bucket, cause, group) => ({
        id: requirementKey,
        requirementKey,
        bucket,
        cause,
        ...(group ? { group } : {}),
    });
    const PHONE = itemOf(
        REQUIREMENT_KEYS.BUSINESS_PHONE,
        REQUIREMENT_BUCKET.PENDING_VERIFICATION,
        REQUIREMENT_CAUSE.PENDING_REVIEW,
        REQUIREMENT_GROUP.BUSINESS_INFO
    );
    const ENTITY = itemOf(
        REQUIREMENT_KEYS.LEGAL_ENTITY,
        REQUIREMENT_BUCKET.CURRENTLY_DUE,
        REQUIREMENT_CAUSE.MISSING,
        REQUIREMENT_GROUP.BUSINESS_INFO
    );
    const STORE_LICENSE = itemOf(
        REQUIREMENT_KEYS.BUSINESS_LICENSE,
        REQUIREMENT_BUCKET.CURRENTLY_DUE,
        REQUIREMENT_CAUSE.MISSING
    );

    it("#353: two items of one group are one row, named by the group, with the most urgent one's state", () => {
        const rows = checklistRows([PHONE, STORE_LICENSE, ENTITY], urgencyOf);

        expect(rows).toHaveLength(2);
        expect(rows[0]).toEqual({ ...ENTITY, members: [PHONE, ENTITY] });
        expect(rows[1]).toBe(STORE_LICENSE);
        expect(requirementTitle(rows[0])).toBe(EN['partner.requirement_group.business_info']);
        expect(rows.map(requirementTitle)).not.toContain(EN['partner.requirement.business_phone']);
    });

    it('#353: on a tie the first of the group stands; one item of a group alone is still its row', () => {
        const dueEntity = { ...ENTITY, bucket: PHONE.bucket };
        expect(checklistRows([PHONE, dueEntity], urgencyOf)).toEqual([{ ...PHONE, members: [PHONE, dueEntity] }]);

        const [row] = checklistRows([ENTITY], urgencyOf);
        expect(row).toEqual({ ...ENTITY, members: [ENTITY] });
        expect(requirementTitle(row)).toBe(EN['partner.requirement_group.business_info']);
    });

    it('#353: an item with no group, and an item named outside the rows, keep their own names', () => {
        expect(checklistRows([STORE_LICENSE, LICENCE], urgencyOf)).toEqual([STORE_LICENSE, LICENCE]);
        expect(requirementTitle(PHONE)).toBe(EN['partner.requirement.business_phone']);
        expect(checklistRows(undefined, urgencyOf)).toEqual([]);
    });
});

describe('DocumentRequirementCard', () => {
    it("reads the rule's name, the host's subtitle and the rule's explanation, and offers nothing by itself", () => {
        const tree = render(<DocumentRequirementCard item={INSPECTION} subtitle="Black Honda Accord · 123456" />);
        expect(textsOf(tree)).toEqual([
            'Annual vehicle safety inspection',
            'Black Honda Accord · 123456',
            'The current Massachusetts safety inspection.',
        ]);
        expect(hasTestID(tree, 'document-requirement-cover-0')).toBe(false);
        expect(tree.root.findAll((node) => typeof node.props.onPress === 'function')).toHaveLength(0);
    });

    it('shows a photo taken, named for a screen reader, what to do next, and the actions the host gives it', () => {
        const onPress = jest.fn();
        const tree = render(
            <DocumentRequirementCard
                item={LICENCE}
                covers={[{ uri: 'file:///front.jpg', label: 'Front' }]}
                note="Now take a photo of the back of your licence."
                actions={[{ label: 'Cancel', onPress, testID: 'cancel' }]}
            />
        );
        expect(propsOf(tree, 'document-requirement-cover-0')).toEqual(
            expect.objectContaining({ accessibilityRole: 'imagebutton', accessibilityLabel: 'Front' })
        );
        // One photo is the cover, not a carousel.
        expect(hasTestID(tree, 'document-requirement-covers')).toBe(false);
        expect(textsOf(tree)).toContain('Now take a photo of the back of your licence.');
        press(tree, 'cancel');
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('keeps a polite live region for the note, so a screen reader announces each next step', () => {
        const liveRegionOf = (tree) => tree.root.findAll((node) => node.props['aria-live'] === 'polite')[0];
        // Mounted before there is anything to say: a region that appears together with its text is not announced.
        const empty = render(<DocumentRequirementCard item={INSPECTION} />);
        expect(liveRegionOf(empty)).toBeDefined();
        expect(hasTestID(empty, 'document-requirement-note')).toBe(false);

        const tree = render(<DocumentRequirementCard item={INSPECTION} note="Now take a photo of the back." />);
        const note = liveRegionOf(tree).findAll((node) => node.props.testID === 'document-requirement-note');
        expect(note.length).toBeGreaterThan(0);
    });

    it("lets its actions wrap, keeping Card.Actions' own alignment, and shows an action in progress", () => {
        const tree = render(
            <DocumentRequirementCard
                item={INSPECTION}
                actions={[
                    { label: 'Retake', onPress: jest.fn(), mode: 'text', isDisabled: true, testID: 'retake' },
                    { label: 'Send to review', onPress: jest.fn(), isDisabled: true, loading: true, testID: 'send' },
                ]}
            />
        );
        expect(tree.root.findByType(Card.Actions).props.style).toEqual({
            flexWrap: 'wrap',
            rowGap: appTheme.spacing.x2,
        });
        expect(buttonOf(tree, 'send').props).toEqual(expect.objectContaining({ loading: true, disabled: true }));
    });

    it('shows both sides as a carousel that snaps item by item, the next one peeking (Material 3 hero)', () => {
        const { spacing } = appTheme;
        // In a card 400 wide: the covers are drawn at that width from the first render, never at 0 first.
        const tree = renderCovers(400);
        expect(propsOf(tree, 'document-requirement-carousel')).toEqual(
            expect.objectContaining({
                horizontal: true,
                pagingEnabled: true,
                decelerationRate: 'fast',
                showsHorizontalScrollIndicator: false,
            })
        );
        expect(propsOf(tree, 'document-requirement-cover-0').accessibilityLabel).toBe('Front');
        expect(propsOf(tree, 'document-requirement-cover-1').accessibilityLabel).toBe('Back');
        expect(propsOf(tree, 'document-requirement-covers').onLayout).toBeUndefined();

        // The large item is what the width leaves after the small item that peeks (56 dp) and the gap (8 dp).
        const itemWidth = 400 - spacing.x14 - spacing.x2;
        expect(propsOf(tree, 'document-requirement-cover-0').style).toEqual({ width: itemWidth });
        expect(propsOf(tree, 'document-requirement-carousel').snapToInterval).toBe(itemWidth + spacing.x2);
        expect(propsOf(tree, 'document-requirement-carousel').contentContainerStyle).toEqual({ gap: spacing.x2 });
    });

    it('scrolls back to the item it rested on when its width changes', () => {
        const { spacing } = appTheme;
        const tree = renderCovers(400);
        // At its end the carousel rests with the back whole and the front peeking.
        const interval = 400 - spacing.x14;
        act(() =>
            propsOf(tree, 'document-requirement-carousel').onScroll({
                nativeEvent: { contentOffset: { x: 2 * interval - spacing.x2 - 400 } },
            })
        );
        const { scrollTo } = tree.root.findAllByType(ScrollView)[0].instance;
        scrollTo.mockClear();

        layOut(tree, 600);
        const wider = 600 - spacing.x14;
        expect(scrollTo).toHaveBeenCalledWith({ x: 2 * wider - spacing.x2 - 600, animated: false });
    });

    it('shows both sides whole, side by side and sharing the width, where each one fits a feed column', () => {
        const { spacing } = appTheme;
        const width = 2 * FEED_COLUMN + spacing.x2 + 100;
        const tree = renderCovers(width);
        expect(hasTestID(tree, 'document-requirement-carousel')).toBe(false);
        const share = Math.floor((width - spacing.x2) / 2);
        expect(propsOf(tree, 'document-requirement-cover-0').style).toEqual({ width: share });
        expect(propsOf(tree, 'document-requirement-cover-1').style).toEqual({ width: share });
    });

    it('keeps the carousel where a side by side cover would be narrower than a feed column', () => {
        const { spacing } = appTheme;
        const tree = renderCovers(2 * FEED_COLUMN + spacing.x2 - 1);
        expect(hasTestID(tree, 'document-requirement-carousel')).toBe(true);
        layOut(tree, 2 * FEED_COLUMN + spacing.x2);
        expect(hasTestID(tree, 'document-requirement-carousel')).toBe(false);
    });

    it('on the web, shows the scrollbar and makes each photo a button named by its label', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        const tree = renderCovers(400);
        expect(propsOf(tree, 'document-requirement-carousel').showsHorizontalScrollIndicator).toBe(true);
        expect(propsOf(tree, 'document-requirement-cover-1')).toEqual(
            expect.objectContaining({ role: 'button', 'aria-label': 'Back' })
        );
    });

    it('opens a photo full screen in the document viewer, on its side, before anything is sent', () => {
        const tree = render(<DocumentRequirementCard item={LICENCE} covers={BOTH_SIDES} />);
        expect(propsOf(tree, 'document-requirement-viewer').visible).toBe(false);

        press(tree, 'document-requirement-cover-1');
        expect(propsOf(tree, 'document-requirement-viewer').visible).toBe(true);
        const viewer = propsOf(tree, 'document-requirement-viewer-document');
        expect(viewer.source).toEqual({ uri: 'file:///back.jpg' });
        expect(viewer.sides.map(({ label }) => label)).toEqual(['Front', 'Back']);

        act(() => viewer.onSideChange(viewer.sides[0].value));
        expect(propsOf(tree, 'document-requirement-viewer-document').source).toEqual({ uri: 'file:///front.jpg' });

        press(tree, 'document-requirement-viewer-header-close');
        expect(propsOf(tree, 'document-requirement-viewer').visible).toBe(false);
    });

    it('opens a one-page document with no sides to choose', () => {
        const tree = render(
            <DocumentRequirementCard item={INSPECTION} covers={[{ uri: 'file:///page.jpg', label: 'Document' }]} />
        );
        press(tree, 'document-requirement-cover-0');
        const viewer = propsOf(tree, 'document-requirement-viewer-document');
        expect(viewer.source).toEqual({ uri: 'file:///page.jpg' });
        expect(viewer.sides).toBeUndefined();
    });
});

describe('DocumentVersionList', () => {
    it('lists one row per version, and nothing without versions', () => {
        const versions = [{ versionId: 'v1', verification: { status: 'verified' }, submittedTime: AT }];
        const tree = render(<DocumentVersionList versions={versions} accessibilityLabel="Driver's license" />);
        expect(hasTestID(tree, 'document-versions-v1')).toBe(true);
        expect(
            hasTestID(render(<DocumentVersionList versions={[]} accessibilityLabel="x" />), 'document-versions')
        ).toBe(false);
    });
});

// A host as the app is one: it owns the pages, and sends them with its own submit button once they are complete.
const host = { pages: null };
const Host = ({ item, isSending = false }) => {
    const [pages, setPages] = useState([]);
    host.pages = pages;
    return <DocumentUpload item={item} pages={pages} onPagesChange={setPages} isSending={isSending} />;
};
const NOT_SENT = 'These photos haven\'t been sent yet. Tap "Submit for review".';
const PAGE = (index) => `document-requirement-page-${index}`;
// Opens the photo sheet from a page, and takes what the sheet hands back.
const takeFor = (tree, index, photo) => {
    press(tree, `${PAGE(index)}-upload`);
    take(photo);
};

describe('documentCapture', () => {
    const FRONT = { uri: 'file:///front.jpg' };
    const BACK = { uri: 'file:///back.jpg' };
    const PDF_FILE = { uri: 'file:///doc.pdf', type: 'application/pdf' };

    it('keeps each page in its place, a gap before a later one, and nothing when none is left', () => {
        expect(pagesWith([], 1, BACK)).toEqual([null, BACK]);
        expect(pagesWith([null, BACK], 0, FRONT)).toEqual([FRONT, BACK]);
        expect(pagesWithout([FRONT, BACK], 0)).toEqual([null, BACK]);
        expect(pagesWithout([FRONT, BACK], 1)).toEqual([FRONT]);
        expect(pagesWithout([null, BACK], 1)).toEqual([]);
    });

    it('a PDF is the document alone, and a photo after it starts over', () => {
        expect(pagesWith([FRONT, BACK], 0, PDF_FILE)).toEqual([PDF_FILE]);
        expect(pagesWith([PDF_FILE], 1, BACK)).toEqual([null, BACK]);
    });

    it('is complete with every page the capture asks for, or a PDF', () => {
        expect(isCaptureComplete({ pages: 2 }, [FRONT])).toBe(false);
        expect(isCaptureComplete({ pages: 2 }, [null, BACK])).toBe(false);
        expect(isCaptureComplete({ pages: 2 }, [FRONT, BACK])).toBe(true);
        expect(isCaptureComplete({ pages: 1 }, [FRONT])).toBe(true);
        expect(isCaptureComplete({ pages: 2, pdf: true }, [PDF_FILE])).toBe(true);
        expect(isCaptureComplete({ pages: 1 }, [])).toBe(false);
    });
});

describe('DocumentUpload', () => {
    it('is plain text and its pages, with no card or title of its own (owner, 2026-12-01)', () => {
        const tree = render(
            <DocumentUpload
                item={INSPECTION}
                subtitle="Honda Accord"
                status="Due now"
                icon="car-outline"
                onPagesChange={jest.fn()}
            />
        );
        // The title is the screen's app bar's; the subtitle and the rule's explanation are the screen's text.
        expect(textsOf(tree)).not.toContain('Annual vehicle safety inspection');
        expect(textsOf(tree)).toEqual(
            expect.arrayContaining(['Honda Accord', 'The current Massachusetts safety inspection.'])
        );
        // Body text, not a hint (owner, 2026-12-28).
        const [explanation] = tree.root.findAllByProps({ testID: 'document-requirement-explanation' });
        expect(explanation.props.variant).toBe('bodyMedium');
        expect(explanation.type).toBe(Text);
        // One card: the page's own.
        expect(tree.root.findAllByType(Card)).toHaveLength(1);
        // The description first, then the files taken and the upload, then the advice.
        const texts = textsOf(tree);
        const order = ['Honda Accord', 'The current Massachusetts', 'JPEG, PNG, or PDF', 'Upload file', 'Photo tips'];
        const places = [...order, 'Hold your phone sideways'].map((text) =>
            texts.findIndex((found) => found.startsWith(text))
        );
        expect(places).not.toContain(-1);
        expect(places).toEqual([...places].sort((a, b) => a - b));
        // How to take a good photo is open at first, and closes when pressed (owner, 2026-12-28).
        press(tree, 'document-requirement-quality');
        expect(textsOf(tree).some((text) => text.startsWith('Hold your phone sideways'))).toBe(false);
        // Its vehicle over where it stands, one list item led by the icon (owner, 2026-12-28).
        const status = propsOf(tree, 'document-requirement-status');
        expect([status.title, status.description]).toEqual(['Honda Accord', 'Due now']);
        expect(status.left({}).props.icon).toBe('car-outline');
        // A read-only session reads the host's note, and is offered no page and no advice.
        const readOnly = render(<DocumentUpload item={INSPECTION} readOnly note="Not available" />);
        expect(textsOf(readOnly)).toContain('Not available');
        // Neither a vehicle nor a state given: no list item.
        expect(hasTestID(readOnly, 'document-requirement-status')).toBe(false);
        expect(hasTestID(readOnly, PAGE(0))).toBe(false);
        expect(hasTestID(readOnly, 'document-requirement-quality')).toBe(false);
    });

    it('says where it stands as the headline when there is no vehicle, and the vehicle alone without a state', () => {
        const stateOnly = render(<DocumentUpload item={LICENCE} status="Due now" onPagesChange={jest.fn()} />);
        const vehicleOnly = render(<DocumentUpload item={INSPECTION} subtitle="Honda" onPagesChange={jest.fn()} />);
        const rowOf = (tree) => {
            const { title, description } = propsOf(tree, 'document-requirement-status');
            return [title, description];
        };
        expect(rowOf(stateOnly)).toEqual(['Due now', undefined]);
        expect(rowOf(vehicleOnly)).toEqual(['Honda', undefined]);
    });

    // The modes of the first card's actions, in their order.
    const modesOf = (tree) =>
        tree.root
            .findAllByType(Card.Actions)[0]
            .findAllByType(Button)
            .map(({ props }) => props.mode);

    it('offers one upload for a one-page document, and never sends by itself (owner, 2026-12-01)', () => {
        const tree = render(<Host item={INSPECTION} />);
        // The page's name and the card's own action, a text button; the files taken are its subtitle (owner,
        // 2026-12-28).
        expect(textsOf(tree)).toEqual(expect.arrayContaining(['Document', 'JPEG, PNG, or PDF', 'Upload file']));
        expect(modesOf(tree)).toEqual(['text']);
        expect(propsOf(tree, `${PAGE(0)}-upload`).accessibilityLabel).toBe('Upload file, Document');
        // The send is the screen's submit button, at the bottom: the card has none.
        expect(textsOf(tree)).not.toContain('Submit for review');
        expect(hasTestID(tree, PAGE(1))).toBe(false);
        press(tree, `${PAGE(0)}-upload`);
        expect(mockPicker.shown).toBe(1);

        take({ uri: 'file:///page.jpg' });
        expect(host.pages).toEqual([{ uri: 'file:///page.jpg' }]);
        expect(propsOf(tree, `${PAGE(0)}-cover-0`).accessibilityLabel).toBe('Document');
        expect(modesOf(tree)).toEqual(['text', 'text']);
        // Taken, the preview with «Remove» and «Replace», its name under it; the note, under them, says
        // nothing is sent yet.
        expect(textsOf(tree)).toContain('Document');
        expect(textsOf(tree)).not.toContain('JPEG, PNG, or PDF');
        expect(propsOf(tree, `${PAGE(0)}-replace`).accessibilityLabel).toBe('Replace, Document');
        expect(propsOf(tree, `${PAGE(0)}-remove`).accessibilityLabel).toBe('Remove, Document');
        expect(textsOf(tree)).toContain(NOT_SENT);
    });

    it('stacks the two sides on a compact window, and sets them side by side from medium up', () => {
        const layoutOf = (width) => {
            act(() => Dimensions.set({ window: { ...Dimensions.get('window'), width } }));
            const tree = render(<Host item={LICENCE} />);
            return StyleSheet.flatten(propsOf(tree, PAGE(0)).style)?.flex;
        };
        const initial = Dimensions.get('window');
        expect(layoutOf(390)).toBeUndefined();
        expect(layoutOf(700)).toBe(1);
        act(() => Dimensions.set({ window: initial }));
    });

    it('offers the front and the back, each uploaded, replaced or removed on its own', () => {
        const tree = render(<Host item={LICENCE} />);
        expect(textsOf(tree)).toEqual(expect.arrayContaining(['Front', 'Back', 'Upload file']));
        // Each card says the files it takes, as its subtitle (owner, 2026-12-28).
        expect(textsOf(tree).filter((text) => text === 'JPEG or PNG')).toHaveLength(2);

        // The back first: it stays the back.
        takeFor(tree, 1, { uri: 'file:///back.jpg' });
        expect(host.pages).toEqual([null, { uri: 'file:///back.jpg' }]);
        expect(textsOf(tree)).not.toContain(NOT_SENT);
        takeFor(tree, 0, { uri: 'file:///front.jpg' });
        expect(host.pages).toEqual([{ uri: 'file:///front.jpg' }, { uri: 'file:///back.jpg' }]);
        expect(propsOf(tree, `${PAGE(1)}-cover-0`).accessibilityLabel).toBe('Back');
        // Two previews are named by their side.
        expect(textsOf(tree)).toEqual(expect.arrayContaining(['Front', 'Back', NOT_SENT]));

        // Replaced, a page replaces only itself; removed, it asks to be uploaded again.
        press(tree, `${PAGE(0)}-replace`);
        take({ uri: 'file:///front-again.jpg' });
        expect(host.pages).toEqual([{ uri: 'file:///front-again.jpg' }, { uri: 'file:///back.jpg' }]);
        press(tree, `${PAGE(0)}-remove`);
        expect(host.pages).toEqual([null, { uri: 'file:///back.jpg' }]);
        expect(hasTestID(tree, `${PAGE(0)}-upload`)).toBe(true);
    });

    it('offers «Upload PDF» in the photo sheet only where the server says the document takes one (capture.pdf)', () => {
        render(<Host item={INSPECTION} />);
        expect(mockPicker.pdf).toBe(true);
        render(<Host item={LICENCE} />);
        expect(mockPicker.pdf).toBe(false);
    });

    it('a PDF is the whole document: one page shows the file, and it replaces any photo taken', () => {
        const PDF = {
            uri: 'file:///caches/inspection.pdf',
            base64: 'JVBERi0=',
            type: 'application/pdf',
            fileName: 'inspection.pdf',
        };
        const tree = render(<Host item={{ ...INSPECTION, capture: { pages: 2, pdf: true } }} />);
        takeFor(tree, 0, { uri: 'file:///front.jpg' });
        takeFor(tree, 1, PDF);
        expect(host.pages).toEqual([PDF]);
        // One page, the file: «not sent yet» and «Replace» say so.
        expect(hasTestID(tree, PAGE(1))).toBe(false);
        expect(textsOf(tree)).toEqual(
            expect.arrayContaining(['inspection.pdf', 'This file hasn\'t been sent yet. Tap "Submit for review".'])
        );
        expect(propsOf(tree, `${PAGE(0)}-replace`).accessibilityLabel).toBe('Replace, Document');
        expect(tree.root.findAllByType(Card.Cover)).toHaveLength(0);

        // A photo after the PDF starts the document again, front and back.
        press(tree, `${PAGE(0)}-replace`);
        take({ uri: 'file:///front.jpg' });
        expect(host.pages).toEqual([{ uri: 'file:///front.jpg' }]);
        expect(hasTestID(tree, `${PAGE(1)}-upload`)).toBe(true);
    });

    it('while the host sends, disables every page and keeps the photos', () => {
        const tree = render(
            <DocumentUpload item={LICENCE} pages={[{ uri: 'file:///front.jpg' }]} onPagesChange={jest.fn()} isSending />
        );
        expect(propsOf(tree, `${PAGE(0)}-replace`).disabled).toBe(true);
        expect(propsOf(tree, `${PAGE(0)}-remove`).disabled).toBe(true);
        expect(propsOf(tree, `${PAGE(1)}-upload`).disabled).toBe(true);
        expect(hasTestID(tree, `${PAGE(0)}-cover-0`)).toBe(true);
        expect(textsOf(tree)).not.toContain(NOT_SENT);
    });

    it('takes every document at the resolution its standards need, at full quality, as JPEG', () => {
        render(<Host item={INSPECTION} />);
        expect(mockPicker.captureOptions).toEqual({
            maxWidth: 5120,
            maxHeight: 5120,
            quality: 1,
            assetRepresentationMode: 'compatible',
            conversionQuality: 1,
        });
    });

    // daxir-qa #151: the server's photo warning names the side to take again; its «Retake» opens that side's sheet, and
    // what is taken replaces that side alone.
    it('#151 opens the sheet of the page the host names, and puts the photo taken on that page', () => {
        const ref = React.createRef();
        const onPagesChange = jest.fn();
        const FRONT = { uri: 'file:///front.jpg' };
        const BACK = { uri: 'file:///back-blurred.jpg' };
        render(<DocumentUpload ref={ref} item={LICENCE} pages={[FRONT, BACK]} onPagesChange={onPagesChange} />);

        act(() => ref.current.pick(1));
        expect(mockPicker.shown).toBe(1);

        take({ uri: 'file:///back.jpg' });
        expect(onPagesChange).toHaveBeenLastCalledWith([FRONT, { uri: 'file:///back.jpg' }]);
    });

    // Review P6 of wave 3: the host's `pick` does only what a page's own button could: nothing while a send is on its
    // way (the pages are disabled), nothing for a page the document does not have.
    it('#151 opens nothing while sending, nor for a page the document does not have', () => {
        const sending = React.createRef();
        render(<DocumentUpload ref={sending} item={LICENCE} isSending onPagesChange={jest.fn()} />);
        act(() => sending.current.pick(0));
        expect(mockPicker.shown).toBe(0);

        const single = React.createRef();
        render(<DocumentUpload ref={single} item={INSPECTION} onPagesChange={jest.fn()} />);
        act(() => {
            single.current.pick(1);
            single.current.pick(-1);
            single.current.pick(undefined);
        });
        expect(mockPicker.shown).toBe(0);
        act(() => single.current.pick(0));
        expect(mockPicker.shown).toBe(1);
    });

    // daxir-qa #150: on the web the partner picks a file, often on a computer: the photo advice does not
    // tell them to hold a phone (as LocationRefused.js already words the web's case apart, `…Browser`).
    it('#150 on the web, gives photo advice that does not speak of holding a phone', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        const tree = render(<DocumentUpload item={INSPECTION} onPagesChange={jest.fn()} />);
        const advice = propsOf(tree, 'document-requirement-quality-advice').title;
        expect(advice).not.toMatch(/phone/i);
        // The owner's text (TEXTOS-PENDIENTES-DUENO-2026-12-20 T68), not the phone's.
        expect(advice).toMatch(/^Choose a photo or scan/);
    });
});
