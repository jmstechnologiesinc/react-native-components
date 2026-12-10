import CartProvider from './CartProvider';
import CartList from './CartList';
import CartStore from './CartStore';
import CartStoreSection from './CartStoreSection';
import CartStoreHeader from './CartStoreHeader';
import CartStoreSubheader from './CartStoreSubheader';
import CartLines from './CartLines';
import CartLine from './CartLine';
import CartLineQuantity from './CartLineQuantity';
import CartLineOptions from './CartLineOptions';
import CartAddItem from './CartAddItem';
import CartTips from './CartTips';
import CartSummary from './CartSummary';
import CartEmpty from './CartEmpty';

export { isCartStore } from './cartLineModel';

/**
 * The cart's pieces, composed as the library's other compound components are (Order, List). A screen composes the
 * ones it shows under `Cart.Provider`, which gives them its actions:
 *
 *     <Cart.Provider actions={actions}>
 *         <Cart.List stores={stores} renderStore={(store) => (
 *             <Cart.Store store={store}>
 *                 <Cart.StoreSection>
 *                     <Cart.StoreHeader />
 *                     <Cart.StoreSubheader />
 *                     <Cart.Lines renderLine={(line) => <Cart.Line line={line} trailing={<Cart.LineQuantity />} />} />
 *                 </Cart.StoreSection>
 *                 <Cart.AddItem />
 *                 <Cart.Tips />
 *             </Cart.Store>
 *         )} />
 *     </Cart.Provider>
 *
 * A new function of the cart is a new piece and, where it acts, a new action: the list, the store and the line stay.
 */
export default Object.assign(
    {},
    {
        Provider: CartProvider,
        List: CartList,
        Store: CartStore,
        StoreSection: CartStoreSection,
        StoreHeader: CartStoreHeader,
        StoreSubheader: CartStoreSubheader,
        Lines: CartLines,
        Line: CartLine,
        LineQuantity: CartLineQuantity,
        LineOptions: CartLineOptions,
        AddItem: CartAddItem,
        Tips: CartTips,
        Summary: CartSummary,
        Empty: CartEmpty,
    }
);
