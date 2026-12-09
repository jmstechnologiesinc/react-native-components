import QuantityButton from '../QuantityButton/QuantityButton';

/**
 * A cart line's quantity control on the phone: the product view's selector, as it is. The web's collapses into its
 * count (CartLineQuantityControl.web.js); the phone keeps this one for now (owner, 2026-12-08: «just make it for web at
 * this moment»). Cart.LineQuantity binds it to its line.
 */
export default QuantityButton;
