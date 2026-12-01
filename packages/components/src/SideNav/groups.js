// Consecutive items that name the same `section` form one group, in order; items without a section form
// their own group. The index of an item in `menuItems` never changes: the groups only decide where a
// section title (expanded) or a divider (collapsed) is drawn.
export const groupsOf = (menuItems) =>
    menuItems.reduce((groups, item, index) => {
        const last = groups[groups.length - 1];
        if (last && last.section === item.section) {
            last.entries.push({ item, index });
        } else {
            groups.push({ section: item.section, entries: [{ item, index }] });
        }
        return groups;
    }, []);
