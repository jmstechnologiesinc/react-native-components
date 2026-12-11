import { isExpandedOrWider, paneMetrics, tokenScale, useWindowSizeClass } from '../Layout';
import { READABLE_WIDTH } from '../Layout/metrics';
import { useAppTheme } from '../Theme/appTheme';

// A landing page's editorial values: what every Landing component spaces and shapes itself with, so each one keeps the
// page's gaps wherever it is used.
//
// Contract: the frame and the panes are Layout's. LandingPage and SiteFooter stand in a contained `Body` (1440 at most,
// centred, the window's MD3 margin inside it), so no Landing part adds side padding of its own; the hero and the
// sections stand in `Panes`, which decide side by side or stacked by the room they are given. Only the page's vertical
// rhythm (`gutter`, `sectionGap`, `heroTop`) still follows the window's size class here. Text keeps a readable width
// (`textWidth`); photographs, cards and panes fill what holds them.

// A photograph's frame: Material's 16:9 card media, the library's standard (`CardCoverImage`'s
// `CARD_COVER_ASPECT_RATIO` and utils' ImageKit `CARD_ASPECT_RATIO`). Its height follows its width, so a photograph keeps
// the same framing on every window and scales with its pane.
export const MEDIA_ASPECT_RATIO = 16 / 9;

// A promotional card's picture (PromoCards): m3.material.io's own cards' frame, about 2:1 (584 × 298 measured on
// develop/web, 2026-11-30; owner's choice over the library's 16:9 for these cards), so the card stays short.
export const CARD_MEDIA_ASPECT_RATIO = 2;

// The hero photograph's frames beside the sign-in, tallest first: Material's recommended aspect ratios (m1.material.io
// layout/metrics-keylines; MD3 publishes none of its own) from the square its photographs are taken in to the media
// frame.
const HERO_PHOTO_ASPECT_RATIOS = Object.freeze([1, 4 / 3, 3 / 2, MEDIA_ASPECT_RATIO]);

/**
 * The hero photograph's frame in a pane `width` dp wide: the tallest of Material's that shows whole in `height` dp (a
 * window too short for any keeps the media frame). One of them, never the pane's own shape: ImageKit then cuts the
 * photograph to the frame exactly, around its people's faces, so the frame itself cuts nothing.
 *
 * @param {number} width
 * @param {number} height
 * @returns {number}
 */
export const heroPhotoAspectRatio = (width, height) =>
    HERO_PHOTO_ASPECT_RATIOS.find((ratio) => width / ratio <= height) ?? MEDIA_ASPECT_RATIO;

/**
 * The page's editorial values for the window, every size a theme token:
 * - `gutter`: between a feed's items, 24 dp on an expanded window or wider, 16 dp otherwise;
 * - `textWidth` 640 (Layout's `READABLE_WIDTH`: a paragraph of about 60 characters);
 * - `fixedPane`: Layout's MD3 fixed pane for the window (360, 412 from large up), as Layout gives it;
 * - `mediaRadius`: the corners of a photograph or a large container (Photo, ClosingInvitation): the theme's large
 *   shape (`roundness × 4`, MD3's 16 dp);
 * - `columnGap`: Layout's spacer (MD3's 24 dp), between stacked parts and a feed's columns;
 *   `sectionGap`: between two parts of the page (no rule between them) and under the last, 64 dp (`spacing.x16`)
 *   on an expanded window or wider and 48 dp (`spacing.x12`) narrower; `heroTop`: above the hero, under the header,
 *   the window's MD3 margin (16 dp compact, 24 from medium up), as at the page's sides (LandingPage holds both);
 * - `cardColor`: a landing card's flat surface at elevation 1 (owner, 2026-11-30: as m3.material.io's own cards, no
 *   shadow): `elevation.level1`, the store list's card's (VendorListItem; owner, 2026-12-11), calmer than the scheme's
 *   surface container low.
 */
export const useLandingLayout = () => {
    const theme = useAppTheme();
    const { sizeClass } = useWindowSizeClass();
    const metrics = paneMetrics(theme, sizeClass);
    const wide = isExpandedOrWider(sizeClass);
    // Above the hero, the page's own side margin (owner, 2026-11-30: the same space at the top as at the sides).
    const heroTop = metrics.margin;
    return {
        gutter: wide ? theme.spacing.x6 : theme.spacing.x4,
        textWidth: READABLE_WIDTH * tokenScale(theme),
        fixedPane: metrics.fixedPane,
        mediaRadius: theme.roundness * 4,
        columnGap: metrics.spacer,
        sectionGap: wide ? theme.spacing.x16 : theme.spacing.x12,
        heroTop,
        // The hero's main column (LandingHero.Main): 16 dp between its parts (logo, headline, its title and text);
        // the sign-in stands apart from the words above it, 16 dp more (32 in all); 8 dp between the sign-in's parts.
        heroGap: theme.spacing.x4,
        // The hero's logo: the app icon's 48 dp beside the photograph; in one column, centred at the welcome's own
        // size, 88 dp (`spacing.x20 + spacing.x2`, as the app's main branch draws it).
        heroLogoSize: theme.spacing.x12,
        heroLogoSizeStacked: theme.spacing.x20 + theme.spacing.x2,
        // Between the logo and the headline under it: 32 dp (owner, 2026-11-30).
        heroLogoBottom: theme.spacing.x8,
        heroSignInTop: theme.spacing.x4,
        heroSignInGap: theme.spacing.x2,
        cardColor: theme.colors.elevation.level1,
    };
};
