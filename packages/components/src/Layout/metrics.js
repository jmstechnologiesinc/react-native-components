import { useAppTheme } from '../Theme/appTheme';

import { useWindowSnapshot } from './useWindowSize';

// MD3 pane geometry (canvas «MD3 layouts v1»), expressed in the Paper theme's tokens.
//
// Every size is a token of the theme in use, never a raw pixel: derived from the tokens, the panes scale with the
// components they hold. With `appTheme`'s plain dp tokens the values are MD3's exactly (80, 24, 360…).
//
// The window's margins and the spacer between panes are the exception: they are the space around and between the
// panes, not a component's size, so they stay MD3's exact dp on every device (16 compact, 24 from medium up, spacer
// 24; audit 2026-11-29, owner order). A scaled token made them 16 × the scale on a phone (about 17 dp).

/** The MD3 spacing unit, in dp: `theme.spacing.x1` is this, scaled. */
const MD3_SPACING_UNIT = 4;

/** MD3's window margins (compact, medium and wider) and the spacer between panes, in exact dp (grid units × 4). */
const MD3_COMPACT_MARGIN = MD3_SPACING_UNIT * 4;
const MD3_MARGIN = MD3_SPACING_UNIT * 6;
const MD3_SPACER = MD3_SPACING_UNIT * 6;

/**
 * The side inset of a pane's own content (a heading, chips, a feed): 16 dp, exact as the margins. A **Daxir decision**
 * (owner, 2026-12-02, spacing audit §7): MD3 sets none; 16 is the leading inset of its list items
 * (m3.material.io/components/lists/specs), so loose content lines up with a pane's rows.
 */
const PANE_CONTENT_INSET = MD3_SPACING_UNIT * 4;

/**
 * How much the theme scales MD3's dp (`theme.spacing.x1 / 4`): 1 when the host renders dp 1:1.
 * It assumes a theme scales every token by the same factor.
 *
 * @param {object} theme a Paper theme
 * @returns {number}
 */
export const tokenScale = (theme) => theme.spacing.x1 / MD3_SPACING_UNIT;

/** MD3's fixed pane on large and extra-large windows (m3.material.io breakpoints, large & extra-large), in dp. */
const MD3_LARGE_FIXED_PANE = 412;

/**
 * The MD3 standard bottom sheet, in dp: androidx compose material3 BottomSheetDefaults (SheetDefaults.kt) — the height
 * a collapsed sheet keeps on screen (`SheetPeekHeight` 56) — and the drag handle's vertical padding
 * (`DragHandleVerticalPadding` 22: with its 4 dp, a 48 dp touch target).
 */
const MD3_STANDARD_BOTTOM_SHEET = Object.freeze({ peekHeight: 56, dragHandleVerticalPadding: 22 });

/**
 * The MD3 Expressive navigation rail, in dp: androidx compose material3 tokens at e49881f8 (VERSION 41.1.19) —
 * NavigationRailCollapsedTokens (width 96, top space 44, item vertical space 4), NavigationRailExpandedTokens (width
 * 220 to 360), NavigationRailVerticalItemTokens (indicator 56 × 32, icon-label space 4),
 * NavigationRailHorizontalItemTokens (indicator height 56, icon-label space 8) and NavigationRailBaselineItemTokens
 * (icon 24, indicator leading and trailing space 16, item height 64, space under the header 40); the items' horizontal
 * padding, 20, is WideNavigationRail.kt's own (WNRItemHorizontalPadding), not a token. The space above and below a
 * collapsed item's content inside its 64 (md.comp.nav-rail.item.container.vertical-space, 6) is m3.material.io's rail
 * token; a section header's 12 above and 8 below are its Measurements figure's (no token; owner R-3, 2026-12-01).
 */
const MD3_EXPRESSIVE_RAIL = Object.freeze({
    collapsedWidth: 96,
    expandedWidth: 220,
    topSpace: 44,
    headerSpace: 40,
    itemHeight: 64,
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
});

/**
 * The pane geometry of a theme, for a window `sizeClass` (compact by default):
 * - `rail` 80 (`x20`), `spacer` 24 (exact dp, never scaled);
 * - `margin`: the window's margin, MD3's 16 on a compact window and 24 from medium up (exact dp, never scaled);
 * - `paneInset`: the side inset of a pane's own content, 16 on every window (PANE_CONTENT_INSET, exact dp);
 * - `fixedPane`: MD3's fixed pane, 360 (`x20 × 4.5`), and 412 on large and extra-large windows: a canonical
 *   pane's width (PaneLayout's list and supporting panes);
 * - `feedColumnMinWidth` 360 (`x20 × 4.5`) on every window: the narrowest column of a feed (Feed, DocumentCovers).
 *   MD3's feed sets no column minimum; this is the library's convention, the compact fixed pane's width;
 * - `paneRadius` 16 (MD3 shape «large», `roundness × 4`);
 * - `sideSheetWidth` 360 on every window (MD3: a side sheet is at most 400 wide) and `sideSheetRadius` 16;
 * - `drawerWidth` 360: MD3's navigation drawer (standard and modal);
 * - `bottomSheetMaxWidth` 640 (`x20 × 8`), `bottomSheetRadius` 28 (MD3 «extra large», `roundness × 7`);
 * - `dragHandle` 32 × 4 (`x8` × `x1`), `dragHandleVerticalPadding` 22 and a standard bottom sheet's
 *   `bottomSheetPeekHeight` 56 (MD3_STANDARD_BOTTOM_SHEET, scaled as the theme's tokens);
 * - `expressiveRail`: the MD3 Expressive navigation rail's sizes (MD3_EXPRESSIVE_RAIL), scaled as the theme's tokens;
 * - `documentStage` 560 (`x20 × 7`): the fixed height of a document viewer inside a scrolling pane, a
 *   letter page at the fixed pane's width (360 × 11/8.5 ≈ 466) plus the viewer's own bar.
 *
 * @param {object} theme a Paper theme
 * @param {string} [sizeClass] the window's SIZE_CLASS
 */
export const paneMetrics = (theme, sizeClass = SIZE_CLASS.COMPACT) => {
    const { spacing, roundness } = theme;
    const pane = spacing.x20 * 4.5;
    const fixedPane = isLargeOrWider(sizeClass) ? MD3_LARGE_FIXED_PANE * tokenScale(theme) : pane;
    const paneRadius = roundness * 4;
    return Object.freeze({
        rail: spacing.x20,
        margin: sizeClass === SIZE_CLASS.COMPACT ? MD3_COMPACT_MARGIN : MD3_MARGIN,
        spacer: MD3_SPACER,
        paneInset: PANE_CONTENT_INSET,
        fixedPane,
        feedColumnMinWidth: pane,
        paneRadius,
        sideSheetWidth: pane,
        drawerWidth: pane,
        sideSheetRadius: paneRadius,
        bottomSheetMaxWidth: spacing.x20 * 8,
        bottomSheetRadius: roundness * 7,
        dragHandle: Object.freeze({ width: spacing.x8, height: spacing.x1 }),
        dragHandleVerticalPadding: MD3_STANDARD_BOTTOM_SHEET.dragHandleVerticalPadding * tokenScale(theme),
        bottomSheetPeekHeight: MD3_STANDARD_BOTTOM_SHEET.peekHeight * tokenScale(theme),
        documentStage: spacing.x20 * 7,
        // The Expressive rail scales with the components it holds; its expanded width is the tokens' minimum, which
        // holds a menu's labels and leaves the panes their room.
        expressiveRail: Object.freeze(
            Object.fromEntries(
                Object.entries(MD3_EXPRESSIVE_RAIL).map(([name, dp]) => [name, dp * tokenScale(theme)])
            )
        ),
    });
};

/**
 * `paneMetrics` of the theme in use, for the current window's size class (live, as `useSizeClass`: it renders when the
 * class or the theme changes, never on a resize within the class or on a height-only change).
 */
export const usePaneMetrics = () => {
    const sizeClass = useWindowSnapshot((window) => sizeClassOf(window.width));
    return paneMetrics(useAppTheme(), sizeClass);
};

/**
 * The widest a form gets, in dp (theme-scaled where used): 412 from MD3's medium window up, stacked too; on a phone
 * (compact) the landing's sign-in takes the column's whole width instead (owner, 2026-11-30). A **Daxir decision**
 * (owner, 2026-11-29, D3): a content limit, never a pane's or a feed column's minimum (`fixedPane`,
 * `feedColumnMinWidth`), though it shares the large fixed pane's value. Internal until the console round.
 */
export const FORM_MAX_WIDTH = 412;

/**
 * The readable width, in dp (theme-scaled where used): 640, a paragraph of about 60 characters (the adaptive Material
 * codelab asks for a line of at most 60 characters; MD3 has no token for it). The landing's text width and a
 * screen form's single column (owner, 2026-11-29: «B», a long form reads too narrow at 412).
 */
export const READABLE_WIDTH = 640;

/**
 * The widest a `Body` gets, in dp (theme-scaled where used, as every size here): `full` spans the window, `contained`
 * stops at 1440 and is centred, `form` is a screen form's single column (`READABLE_WIDTH`), meant inside another body,
 * which owns the window's margins. 1440 is a **Daxir decision** (owner, 2026-11-29): MD3 sets no maximum body width,
 * nor a form width. Not exported from `Layout/index.js`.
 */
export const BODY_WIDTH = Object.freeze({ full: null, contained: 1440, form: READABLE_WIDTH });

/** A modal bottom sheet never covers more than this share of the window's height. */
export const BOTTOM_SHEET_MAX_HEIGHT = 0.85;

/** MD3 window size classes. */
export const SIZE_CLASS = Object.freeze({
    COMPACT: 'compact',
    MEDIUM: 'medium',
    EXPANDED: 'expanded',
    LARGE: 'large',
    EXTRA_LARGE: 'extraLarge',
});

/** The lower bound (inclusive, MD3 dp) of each class, widest first. */
export const SIZE_CLASS_BREAKPOINTS = Object.freeze([
    Object.freeze([1600, SIZE_CLASS.EXTRA_LARGE]),
    Object.freeze([1200, SIZE_CLASS.LARGE]),
    Object.freeze([840, SIZE_CLASS.EXPANDED]),
    Object.freeze([600, SIZE_CLASS.MEDIUM]),
]);

/**
 * The size class of a width in MD3 dp: compact `<600`, medium `600–839`, expanded `840–1199`,
 * large `1200–1599`, extraLarge `>=1600`.
 *
 * @param {number} width
 * @returns {string} a SIZE_CLASS
 */
export const sizeClassOf = (width) => SIZE_CLASS_BREAKPOINTS.find(([min]) => width >= min)?.[1] ?? SIZE_CLASS.COMPACT;

/**
 * Window height classes, separate from the width's (developer.android.com «Use window size classes»: compact height
 * `<480` dp, «99.78% of phones in landscape»; medium `480–899`; expanded `>=900`; androidx.window
 * `WindowSizeClass.HEIGHT_DP_MEDIUM_LOWER_BOUND` / `HEIGHT_DP_EXPANDED_LOWER_BOUND`). MD3 decides by the width; the
 * height class only qualifies a decision a short window cannot hold (a phone on its side).
 */
export const HEIGHT_CLASS = Object.freeze({
    COMPACT: 'compact',
    MEDIUM: 'medium',
    EXPANDED: 'expanded',
});

/** The lower bound (inclusive, dp) of each height class, tallest first. */
const HEIGHT_CLASS_BREAKPOINTS = Object.freeze([
    Object.freeze([900, HEIGHT_CLASS.EXPANDED]),
    Object.freeze([480, HEIGHT_CLASS.MEDIUM]),
]);

/**
 * The height class of a height in dp: compact `<480`, medium `480–899`, expanded `>=900`.
 *
 * @param {number} height
 * @returns {string} a HEIGHT_CLASS
 */
export const heightClassOf = (height) =>
    HEIGHT_CLASS_BREAKPOINTS.find(([min]) => height >= min)?.[1] ?? HEIGHT_CLASS.COMPACT;

const EXPANDED_OR_WIDER = new Set([SIZE_CLASS.EXPANDED, SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE]);

/**
 * Whether a window class has room for two panes side by side (MD3: expanded and wider).
 *
 * @param {string} sizeClass a SIZE_CLASS
 * @returns {boolean}
 */
export const isExpandedOrWider = (sizeClass) => EXPANDED_OR_WIDER.has(sizeClass);

const LARGE_OR_WIDER = new Set([SIZE_CLASS.LARGE, SIZE_CLASS.EXTRA_LARGE]);

/**
 * Whether a window class is large or wider (MD3: 1200 dp and up), where a fixed pane takes MD3's large-window
 * width and a standard navigation drawer still leaves two panes their room.
 *
 * @param {string} sizeClass a SIZE_CLASS
 * @returns {boolean}
 */
export const isLargeOrWider = (sizeClass) => LARGE_OR_WIDER.has(sizeClass);

/** The layouts a screen may declare. */
export const LAYOUT = Object.freeze({
    /** primary alone, the window's width (a table, a feed) */
    L1: 'L1',
    /** list 360 · detail flex · supporting 360 */
    L3: 'L3',
    /** list 360 · detail flex */
    L2A: 'L2A',
    /** primary flex · supporting 360 */
    L2B: 'L2B',
});

/** The panes of a layout. */
export const PANE = Object.freeze({
    LIST: 'list',
    DETAIL: 'detail',
    PRIMARY: 'primary',
    SUPPORTING: 'supporting',
});

/**
 * How the supporting pane shows: beside the others (`INLINE`), below the primary pane (`BELOW`, L2B on medium
 * windows), in a modal side sheet opened from the detail pane (`SIDE_SHEET`, L3), or in a standard bottom sheet over
 * the primary pane (`BOTTOM_SHEET`, L2B on compact windows: MD3's supporting pane «below the focus pane», in a bottom
 * sheet that keeps the focus on the primary pane).
 */
export const SUPPORTING_MODE = Object.freeze({
    NONE: 'none',
    INLINE: 'inline',
    BELOW: 'below',
    SIDE_SHEET: 'sideSheet',
    BOTTOM_SHEET: 'bottomSheet',
});

/**
 * The side of the primary pane an L2B supporting pane stands on when it is beside it (expanded windows and wider):
 * MD3's supporting pane layout puts it «on the leading or trailing side of the focus pane».
 */
export const SUPPORTING_PLACEMENT = Object.freeze({
    LEADING: 'leading',
    TRAILING: 'trailing',
});
