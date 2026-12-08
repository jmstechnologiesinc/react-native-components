import CartList from './CartList';
import CartStore from './CartStore';
import CartLine from './CartLine';
import CartAddItem from './CartAddItem';
import CartCheckoutButton from './CartCheckoutButton';

export { chosenOptions, formatCurrency, lineTotal, lineSupportingText, lineHasProblem } from './cartLineModel';

/**
 * The cart's pieces, composed as the library's other compound components are (Order, List): `Cart.List` draws a cart
 * as its stores; a host that arranges a store otherwise composes `Cart.Store`, `Cart.Line` and `Cart.AddItem` in
 * `Cart.List`'s `renderStore`.
 */
export default Object.assign(
    {},
    {
        List: CartList,
        Store: CartStore,
        Line: CartLine,
        AddItem: CartAddItem,
        CheckoutButton: CartCheckoutButton,
    }
);
