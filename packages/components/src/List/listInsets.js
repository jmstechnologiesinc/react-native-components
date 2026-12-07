import { useLayoutContext } from '../Layout/LayoutContext';
import { appTheme } from '../Theme/appTheme';
import { MD3_LIST_ITEM } from './listItemSize';

// Paper's List.Subheader side padding (react-native-paper 5.15.5, src/components/List/ListSubheader.tsx).
const PAPER_SUBHEADER_INSET = 16;

// A block in a list group that is not a row (useListContentStyle).
const CONTENT_STYLE = Object.freeze({
    paddingHorizontal: PAPER_SUBHEADER_INSET,
    paddingVertical: MD3_LIST_ITEM.verticalPadding,
});

/**
 * Who owns a list item's side insets. Paper's List.Item keeps MD3's own for a list that spans the window: 16 dp before
 * its leading element (the `style` it hands its `left` render prop) and 24 dp after its content (its container). Inside
 * a Layout `Body` the body owns the window's margin, as it does for ScreenWrapper.Container (owner, 2026-11-30: one rule
 * for the whole system), so an item there adds none of its own and its leading element lines up with the page's other
 * content. Outside a Body nothing changes.
 *
 * Through Paper's public props only: an item without a leading element keeps the 16 dp Paper gives its text.
 *
 * A divider between two rows follows the same rule: outside a Body, MD3's list divider insets (16 dp leading, 24 dp
 * trailing: m3.material.io/components/lists/specs, Baseline measurements), which Paper's `horizontalInset` (16/16)
 * cannot express; inside a Body, none (the body's margin is the list's edge).
 *
 * A group's title (MD3's list subheader, ListSubheader) follows it too, so it starts where its rows' content does:
 * outside a Body, Paper's 16 dp (its rows' 16 before their leading element); inside a Body, none (owner 2026-12-04:
 * one title for every list group).
 *
 * The item's corner follows the same rule (owner 2026-12-04: «hover should round the list», «highlighted and selected
 * … should be consistent. and official», «when there is not space on the side on narrow screen, there is not
 * rounding»). With the window's margin beside it (inside a Body, or a PaneLayout pane within the window's margins:
 * `LayoutContext.inPane`), its filled states (hover, selection) take 16 dp
 * (shape «large», `roundness × 4`): m3 lists › Specs, Expressive, `List list item container {focused, pressed,
 * dragged, selected, selected hovered, selected focused, selected pressed} expressive shape`, all 16 dp. Listed
 * deviation: `…hovered expressive shape` is 12 dp; Paper's item has one style for every state (no shape morph), so
 * hover takes the 16 of the others. Paper's `TouchableRipple` paints its web hover as the item's own background
 * (`state.hovered`) and clips its pressed ripple to the item's corners, so the item carries the corner at rest:
 * unfilled it shows none. An item that spans the window keeps square corners (MD3's Baseline item, 0 dp), and so does
 * an item inside a colored pane or sheet (`inPane` and not `unpaintedPane`; owner 2026-12-04: «los list no pueden ser
 * redondo dentro de una columna colorida»): the pane's own color is the list's container there.
 */
const FILLED_CORNER = appTheme.roundness * 4;

// Inside a Body in a colored pane: the body's insets, square.
const SQUARE_BODY_INSETS = Object.freeze({
    item: Object.freeze({ paddingLeft: 0, paddingRight: 0 }),
    leading: Object.freeze({ marginLeft: 0 }),
    divider: null,
    subheader: Object.freeze({ paddingHorizontal: 0 }),
});

const BODY_INSETS = Object.freeze({
    ...SQUARE_BODY_INSETS,
    item: Object.freeze({ ...SQUARE_BODY_INSETS.item, borderRadius: FILLED_CORNER }),
});

const OWN_INSETS = Object.freeze({
    item: null,
    leading: null,
    divider: Object.freeze({ marginLeft: appTheme.spacing.x4, marginRight: appTheme.spacing.x6 }),
    subheader: null,
});

// A pane with no color of its own within the window's margins: Paper's own insets, beside the margin, so rounded. A
// colored pane keeps Paper's own insets, square (OWN_INSETS).
const PANE_INSETS = Object.freeze({ ...OWN_INSETS, item: Object.freeze({ borderRadius: FILLED_CORNER }) });

/**
 * The insets a list item takes where it is rendered: `item` for its `style`, `leading` for its leading element,
 * `divider` for a divider between its rows, `subheader` for its group's title.
 *
 * @returns {{item: object|null, leading: object|null, divider: object|null, subheader: object|null}}
 */
export const useListInsets = () => {
    const { inBody, inPane, unpaintedPane } = useLayoutContext();
    const colored = inPane && !unpaintedPane;
    if (inBody) {
        return colored ? SQUARE_BODY_INSETS : BODY_INSETS;
    }
    return inPane && !colored ? PANE_INSETS : OWN_INSETS;
};

/**
 * The padding of a block that is not a row inside a list group (segmented buttons, a store's header), so it lines up
 * and spaces as the group's own pieces do (owner, 2026-12-04: «it should use the spaces of the system. do not
 * fabricate»): on the sides, where the group's title starts (Paper's List.Subheader, react-native-paper 5.15.5
 * ListSubheader `paddingHorizontal: 16`, or the Body's none, `useListInsets().subheader`); above and below, a list
 * item's 8 dp (MD3_LIST_ITEM.verticalPadding: m3 lists specs, Baseline).
 *
 * @returns {object} a style
 */
export const useListContentStyle = () => {
    const { subheader } = useListInsets();
    return subheader ? [CONTENT_STYLE, subheader] : CONTENT_STYLE;
};

/**
 * A List.Item `left` render prop with `leading` (from useListInsets) over the style Paper hands it.
 *
 * @param {((props: {color: string, style: object}) => React.ReactNode) | undefined} left
 * @param {object|null} leading
 */
export const withLeadingInset = (left, leading) =>
    left && leading ? (props) => left({ ...props, style: [props.style, leading] }) : left;
