import { createContext, useContext } from 'react';

/**
 * @typedef {object} PaneContextValue
 * @property {?string} role the PANE this subtree renders (null outside a PaneLayout)
 * @property {boolean} inSheet the pane is shown inside a sheet (L3's side sheet, L2B's compact bottom sheet): it draws
 *     no surface of its own, the sheet's container shows
 * @property {boolean} single the window shows one pane (compact/medium, or too narrow for two)
 * @property {boolean} fullBleed the pane is the whole screen (the only pane a `flush` layout draws): it draws no
 *     surface of its own
 * @property {boolean} visible this pane is drawn (false: kept mounted while another one shows, `keepMounted`)
 * @property {?(() => void)} onBack back to the list (single-pane windows, detail pane only)
 * @property {?(() => void)} onShowSupporting opens L3's collapsed supporting pane (detail pane only)
 * @property {?(() => void)} onCloseSheet closes the modal side sheet this pane lives in
 * @property {?string} supportingMode a SUPPORTING_MODE
 */

/** @type {PaneContextValue} */
export const NO_PANE = Object.freeze({
    role: null,
    inSheet: false,
    single: false,
    fullBleed: false,
    visible: true,
    onBack: null,
    onShowSupporting: null,
    onCloseSheet: null,
    supportingMode: null,
});

export const PaneContext = createContext(NO_PANE);

/** What the enclosing PaneLayout expects of this pane (PaneHeader reads it to add back/toggle/close). */
export const usePaneContext = () => useContext(PaneContext);
