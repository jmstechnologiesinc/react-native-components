import React from 'react';

import SummaryTotal from '../CheckoutSummary/SummaryTotal';
import { localized } from '../Localization/Localization';

/**
 * The cart's order summary, from what the cart holds: its subtotal, as the review's receipt closes (SummaryTotal;
 * CheckoutSummary; owner, 2026-12-04, «Same as Review»). No item count (owner, 2026-12-08: «remueve item from the
 * summary»): the lines beside it show it. Fees, taxes and the total are the server's, shown on the review only.
 *
 * @param {{store: {total: {formattedValue: string}}}} props `store` the cart's one store (one store at a time; owner,
 *     2026-12-04)
 */
const CartSummary = ({ store }) => <SummaryTotal title={localized('subTotal')} value={store.total.formattedValue} />;

export default CartSummary;
