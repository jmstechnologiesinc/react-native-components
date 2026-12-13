// An item's icon: `focusedIcon` while it is the active destination, `icon` otherwise (MD3 navigation rail and bar:
// a filled icon for the active destination, outlined ones for the rest; Paper's own `focusedIcon`/`unfocusedIcon`
// pair). An item without `focusedIcon` keeps one icon in both states.
export const itemIconOf = (item, active) => (active && item.focusedIcon) || item.icon;
