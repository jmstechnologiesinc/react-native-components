import { appTheme } from '../../Theme/appTheme';
import {
    LAYOUT,
    PANE,
    SIZE_CLASS,
    SUPPORTING_MODE,
    SUPPORTING_PLACEMENT,
    isExpandedOrWider,
    isLargeOrWider,
    paneArrangement,
    paneMetrics,
    sizeClassOf,
    tokenScale,
} from '..';
import { HEIGHT_CLASS, heightClassOf } from '../metrics';

// The pane geometry, the window size classes and the collapse table, as data.

describe('window size classes (MD3 dp)', () => {
    it.each([
        [0, SIZE_CLASS.COMPACT],
        [599, SIZE_CLASS.COMPACT],
        [600, SIZE_CLASS.MEDIUM],
        [839, SIZE_CLASS.MEDIUM],
        [840, SIZE_CLASS.EXPANDED],
        [1199, SIZE_CLASS.EXPANDED],
        [1200, SIZE_CLASS.LARGE],
        [1599, SIZE_CLASS.LARGE],
        [1600, SIZE_CLASS.EXTRA_LARGE],
    ])('%i is %s', (width, sizeClass) => {
        expect(sizeClassOf(width)).toBe(sizeClass);
    });
});

describe('window height classes (developer.android.com window size classes, dp)', () => {
    it.each([
        [0, HEIGHT_CLASS.COMPACT],
        [479, HEIGHT_CLASS.COMPACT],
        [480, HEIGHT_CLASS.MEDIUM],
        [899, HEIGHT_CLASS.MEDIUM],
        [900, HEIGHT_CLASS.EXPANDED],
    ])('%i is %s', (height, heightClass) => {
        expect(heightClassOf(height)).toBe(heightClass);
    });
});

describe('isExpandedOrWider (room for two panes)', () => {
    it.each([
        [SIZE_CLASS.COMPACT, false],
        [SIZE_CLASS.MEDIUM, false],
        [SIZE_CLASS.EXPANDED, true],
        [SIZE_CLASS.LARGE, true],
        [SIZE_CLASS.EXTRA_LARGE, true],
    ])('%s: %s', (sizeClass, expected) => {
        expect(isExpandedOrWider(sizeClass)).toBe(expected);
    });
});

describe('isLargeOrWider (room for a standard drawer beside two panes)', () => {
    it.each([
        [SIZE_CLASS.COMPACT, false],
        [SIZE_CLASS.MEDIUM, false],
        [SIZE_CLASS.EXPANDED, false],
        [SIZE_CLASS.LARGE, true],
        [SIZE_CLASS.EXTRA_LARGE, true],
    ])('%s: %s', (sizeClass, expected) => {
        expect(isLargeOrWider(sizeClass)).toBe(expected);
    });
});

describe('paneMetrics (the theme tokens, never raw pixels)', () => {
    const identity = {
        ...appTheme,
        roundness: 4,
        spacing: Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`x${index + 1}`, 4 * (index + 1)])),
    };
    // A host theme whose tokens are scaled (the library's own theme is plain dp): the panes follow its factor.
    const SCALE = 1.25;
    const scaled = {
        ...identity,
        roundness: 4 * SCALE,
        spacing: Object.fromEntries(Object.entries(identity.spacing).map(([key, value]) => [key, value * SCALE])),
    };

    it('reads the product theme as plain dp (no screen-size scaling)', () => {
        expect(tokenScale(appTheme)).toBe(1);
        expect(paneMetrics(appTheme)).toEqual(paneMetrics(identity));
    });

    it('is MD3 exactly when the theme renders dp 1:1', () => {
        expect(tokenScale(identity)).toBe(1);
        expect(paneMetrics(identity)).toEqual({
            rail: 80,
            margin: 16,
            spacer: 24,
            // A Daxir decision (owner, 2026-12-02, spacing audit §7): MD3 list items' 16 dp leading inset.
            paneInset: 16,
            fixedPane: 360,
            feedColumnMinWidth: 360,
            paneRadius: 16,
            sideSheetWidth: 360,
            drawerWidth: 360,
            sideSheetRadius: 16,
            bottomSheetMaxWidth: 640,
            bottomSheetRadius: 28,
            dragHandle: { width: 32, height: 4 },
            // androidx compose material3 SheetDefaults.kt: DragHandleVerticalPadding, SheetPeekHeight.
            dragHandleVerticalPadding: 22,
            bottomSheetPeekHeight: 56,
            documentStage: 560,
            // androidx compose material3 tokens at e49881f8 (VERSION 41.1.19), WideNavigationRail.kt.
            expressiveRail: {
                collapsedWidth: 96,
                expandedWidth: 220,
                topSpace: 44,
                headerSpace: 40,
                itemHeight: 64,
                // m3.material.io rail tokens and Measurements figure (owner R-3, 2026-12-01).
                itemContainerVerticalSpace: 6,
                itemHorizontalPadding: 20,
                itemVerticalSpace: 4,
                collapsedIndicatorWidth: 56,
                collapsedIndicatorHeight: 32,
                collapsedIconLabelSpace: 4,
                expandedIndicatorHeight: 56,
                expandedIconLabelSpace: 8,
                indicatorHorizontalSpace: 16,
                iconSize: 24,
                sectionHeaderTopSpace: 12,
                sectionHeaderBottomSpace: 8,
            },
        });
    });

    it('widens the fixed pane to MD3 412 on large and extra-large windows, the side sheet staying 360', () => {
        [SIZE_CLASS.COMPACT, SIZE_CLASS.MEDIUM, SIZE_CLASS.EXPANDED].forEach((sizeClass) =>
            expect(paneMetrics(identity, sizeClass).fixedPane).toBe(360)
        );
        [SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE].forEach((sizeClass) => {
            expect(paneMetrics(identity, sizeClass).fixedPane).toBe(412);
            expect(paneMetrics(identity, sizeClass).sideSheetWidth).toBe(360);
        });
    });

    it('keeps the feed column minimum at 360 on every window', () => {
        Object.values(SIZE_CLASS).forEach((sizeClass) =>
            expect(paneMetrics(identity, sizeClass).feedColumnMinWidth).toBe(360)
        );
    });

    it('gives the MD3 window margin: 16 on a compact window, 24 from medium up', () => {
        expect(paneMetrics(identity, SIZE_CLASS.COMPACT).margin).toBe(16);
        [SIZE_CLASS.MEDIUM, SIZE_CLASS.EXPANDED, SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE].forEach((sizeClass) =>
            expect(paneMetrics(identity, sizeClass).margin).toBe(24)
        );
    });

    it('scales with the theme, keeping the panes proportionate to Paper components', () => {
        const theme = scaled;
        const scale = tokenScale(theme);
        expect(scale).toBe(SCALE);
        const metrics = paneMetrics(theme);
        // The panes carry the same factor as the theme's spacing.
        expect(theme.spacing.x6).toBeCloseTo(24 * scale);
        expect(metrics.fixedPane).toBeCloseTo(360 * scale);
        expect(metrics.rail).toBe(theme.spacing.x20);
        expect(metrics.bottomSheetRadius).toBe(theme.roundness * 7);
    });

    // Audit 2026-11-29 (owner order): the space around and between panes is MD3's exact dp, whatever the token scale.
    it('keeps the window margins and the spacer at MD3 exact dp on a scaled theme', () => {
        const theme = scaled;
        expect(tokenScale(theme)).not.toBe(1);
        expect(paneMetrics(theme, SIZE_CLASS.COMPACT).margin).toBe(16);
        [SIZE_CLASS.MEDIUM, SIZE_CLASS.EXPANDED, SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE].forEach((sizeClass) => {
            expect(paneMetrics(theme, sizeClass).margin).toBe(24);
            expect(paneMetrics(theme, sizeClass).spacer).toBe(24);
        });
    });
});

describe('paneArrangement (the MD3 collapse table)', () => {
    it.each([
        [LAYOUT.L3, SIZE_CLASS.EXTRA_LARGE, ['list', 'detail', 'supporting'], SUPPORTING_MODE.INLINE],
        [LAYOUT.L3, SIZE_CLASS.LARGE, ['list', 'detail'], SUPPORTING_MODE.SIDE_SHEET],
        [LAYOUT.L3, SIZE_CLASS.EXPANDED, ['list', 'detail'], SUPPORTING_MODE.SIDE_SHEET],
        [LAYOUT.L3, SIZE_CLASS.MEDIUM, ['list'], SUPPORTING_MODE.SIDE_SHEET],
        [LAYOUT.L3, SIZE_CLASS.COMPACT, ['list'], SUPPORTING_MODE.SIDE_SHEET],
        [LAYOUT.L2A, SIZE_CLASS.EXTRA_LARGE, ['list', 'detail'], SUPPORTING_MODE.NONE],
        [LAYOUT.L2A, SIZE_CLASS.EXPANDED, ['list', 'detail'], SUPPORTING_MODE.NONE],
        [LAYOUT.L2A, SIZE_CLASS.MEDIUM, ['list'], SUPPORTING_MODE.NONE],
        [LAYOUT.L2B, SIZE_CLASS.LARGE, ['primary', 'supporting'], SUPPORTING_MODE.INLINE],
        [LAYOUT.L2B, SIZE_CLASS.EXPANDED, ['primary', 'supporting'], SUPPORTING_MODE.INLINE],
        // MD3 canonical supporting pane: below the focus pane on medium (stacked), in a bottom sheet on compact.
        [LAYOUT.L2B, SIZE_CLASS.MEDIUM, ['primary', 'supporting'], SUPPORTING_MODE.BELOW],
        [LAYOUT.L2B, SIZE_CLASS.COMPACT, ['primary'], SUPPORTING_MODE.BOTTOM_SHEET],
        [LAYOUT.L1, SIZE_CLASS.EXTRA_LARGE, ['primary'], SUPPORTING_MODE.NONE],
        [LAYOUT.L1, SIZE_CLASS.COMPACT, ['primary'], SUPPORTING_MODE.NONE],
    ])('%s at %s → %j, supporting %s', (layout, sizeClass, panes, supporting) => {
        expect(paneArrangement(layout, sizeClass)).toEqual(expect.objectContaining({ panes, supporting }));
    });

    it('shows the detail alone on a single-pane window when it is the active pane', () => {
        expect(paneArrangement(LAYOUT.L2A, SIZE_CLASS.MEDIUM, PANE.DETAIL)).toEqual({
            panes: ['detail'],
            single: true,
            supporting: SUPPORTING_MODE.NONE,
            stacked: false,
        });
    });

    it('stacks L2B on medium only', () => {
        expect(paneArrangement(LAYOUT.L2B, SIZE_CLASS.MEDIUM).stacked).toBe(true);
        [SIZE_CLASS.COMPACT, SIZE_CLASS.EXPANDED, SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE].forEach((sizeClass) => {
            expect(paneArrangement(LAYOUT.L2B, sizeClass).stacked).toBe(false);
        });
    });

    it('puts L2B’s supporting pane below the primary one on compact windows too with supportingBelow', () => {
        const below = { supportingBelow: true };
        [SIZE_CLASS.COMPACT, SIZE_CLASS.MEDIUM].forEach((sizeClass) => {
            expect(paneArrangement(LAYOUT.L2B, sizeClass, undefined, below)).toEqual({
                panes: ['primary', 'supporting'],
                single: false,
                supporting: SUPPORTING_MODE.BELOW,
                stacked: true,
            });
        });
        expect(paneArrangement(LAYOUT.L2B, SIZE_CLASS.EXPANDED, undefined, below).supporting).toBe(
            SUPPORTING_MODE.INLINE
        );
    });

    it('puts L2B’s supporting pane on the leading or trailing side from expanded up, trailing by default', () => {
        const leading = { supportingPlacement: SUPPORTING_PLACEMENT.LEADING };
        [SIZE_CLASS.EXPANDED, SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE].forEach((sizeClass) => {
            expect(paneArrangement(LAYOUT.L2B, sizeClass).panes).toEqual(['primary', 'supporting']);
            expect(paneArrangement(LAYOUT.L2B, sizeClass, undefined, leading).panes).toEqual(['supporting', 'primary']);
        });
        // Below and in the sheet the placement has no side: the primary pane stays first.
        expect(paneArrangement(LAYOUT.L2B, SIZE_CLASS.MEDIUM, undefined, leading).panes).toEqual([
            'primary',
            'supporting',
        ]);
    });

    it('refuses an unknown layout', () => {
        expect(() => paneArrangement('L4', SIZE_CLASS.LARGE)).toThrow(/Unknown pane layout L4/);
    });
});
