import { useLayoutContext } from '../Layout/LayoutContext';

/**
 * Who owns a list item's side insets. Paper's List.Item keeps MD3's own for a list that spans the window: 16 dp before
 * its leading element (the `style` it hands its `left` render prop) and 24 dp after its content (its container). Inside
 * a Layout `Body` the body owns the window's margin, as it does for ScreenWrapper.Container (owner, 2026-11-30: one rule
 * for the whole system), so an item there adds none of its own and its leading element lines up with the page's other
 * content. Outside a Body nothing changes.
 *
 * Through Paper's public props only: an item without a leading element keeps the 16 dp Paper gives its text.
 */
const BODY_INSETS = Object.freeze({
    item: Object.freeze({ paddingLeft: 0, paddingRight: 0 }),
    leading: Object.freeze({ marginLeft: 0 }),
});

const OWN_INSETS = Object.freeze({ item: null, leading: null });

/**
 * The insets a list item takes where it is rendered: `item` for its `style`, `leading` for its leading element.
 *
 * @returns {{item: object|null, leading: object|null}}
 */
export const useListInsets = () => (useLayoutContext().inBody ? BODY_INSETS : OWN_INSETS);

/**
 * A List.Item `left` render prop with `leading` (from useListInsets) over the style Paper hands it.
 *
 * @param {((props: {color: string, style: object}) => React.ReactNode) | undefined} left
 * @param {object|null} leading
 */
export const withLeadingInset = (left, leading) =>
    left && leading ? (props) => left({ ...props, style: [props.style, leading] }) : left;
