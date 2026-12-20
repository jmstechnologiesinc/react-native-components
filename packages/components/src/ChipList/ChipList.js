import React from 'react';

import { Chip } from 'react-native-paper';
import { localized } from '../Localization/Localization';
import * as Tabs from '../Tabs/Tabs';
import { useAppTheme } from '../Theme/appTheme';

const ChipList = ({
    options = [],
    icons,
    compact,
    mode = 'outlined',
    currentIndex,
    onPress,
    onClose,
    isDisabled,
    chipStyle,
    listSectionStyle,
    style,
}) => {
    // MD3 keeps 8dp between the chips of a row, from the theme in use (a host may scale its tokens).
    const { spacing } = useAppTheme();
    // `icons` (one per option, optional) are the chips' leading icons, kept when selected (owner, 2026-12-04): Paper
    // shows a chip's `icon` «regardless of `selected`» and then draws no checkmark (Chip `showSelectedCheck`), so a
    // selected chip with an icon is told apart by Paper's own selected state alone (`selected`, `showSelectedOverlay`).
    // A chip without an icon keeps Paper's checkmark when selected.
    // Chips are not tabs: no `tablist` role and no tab keyboard navigation on the row.
    return (
        <Tabs.Scrollable
            currentIndex={currentIndex}
            listSectionStyle={listSectionStyle}
            style={style}
            accessibilityRole={null}
        >
            {options.map((item, index) => (
                <Chip
                    key={item?.toString()}
                    mode={mode}
                    selected={currentIndex === index}
                    icon={icons?.[index]}
                    showSelectedOverlay
                    compact={compact}
                    onPress={onPress ? () => onPress(index) : null}
                    onClose={onClose ? () => onClose(index) : null}
                    // The × names what it does in the app's language, not by Paper's English «Close» (daxir-qa #173;
                    // Material Web input chip: its remove button is labelled «Remove <label>»), as MenuFilterChip does.
                    closeIconAccessibilityLabel={
                        typeof item === 'string' ? localized('global.removeItem', { label: item }) : undefined
                    }
                    style={[index !== 0 && { marginLeft: spacing.x2 }, chipStyle]}
                    disabled={isDisabled}
                >
                    {item}
                </Chip>
            ))}
        </Tabs.Scrollable>
    );
};

export default ChipList;
