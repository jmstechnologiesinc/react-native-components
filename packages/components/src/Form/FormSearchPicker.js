import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { List, Portal, Searchbar, Surface } from 'react-native-paper';

import { BOTTOM_SHEET_MAX_HEIGHT, paneMetrics, SIZE_CLASS } from '../Layout/metrics';
import { useSheetDismiss } from '../Layout/useSheetDismiss';
import { useWindowSizeClass } from '../Layout/useWindowSizeClass';
import { localized } from '../Localization/Localization';
import { matchesSearch } from '../matchesSearch';
import { useAppTheme } from '../Theme/appTheme';

/**
 * MD3's focused search, as a field's list of many options (a catalogue's makes and models, the plate regions): a
 * Paper `Searchbar` in `bar` mode over the list of matches — the contained style, whose container keeps its rounded
 * shape and its colour (surface container high) focused, with a 12 dp margin, on a surface that is not one (Search ›
 * Anatomy › Search bar container), so the field reads as an input — m3.material.io Search › Guidelines › «Focused
 * search layouts»: full-screen on a compact window (its default there), docked on medium and wider — the list opens below
 * the search bar, a scrim over the content behind it. The window class is the layout engine's (`useWindowSizeClass`);
 * the dismiss contract is the sheets' (`useSheetDismiss`: Esc and focus on the web, the back button on Android).
 *
 * The leading icon is the back arrow that releases the focus and closes the search (Search › Behavior › Focused
 * search); the clear icon is Paper's. The search starts empty each time it opens and narrows as it is typed,
 * accents and case ignored (`matchesSearch`).
 *
 * Deviations, listed as the owner asks: MD3's search is for finding content in a view, and no page of it names a field
 * that picks one of many options with it; the picked option is marked by a trailing check, which Search does not
 * define (its lists are plain results).
 *
 * @param {{visible: boolean, onDismiss: () => void, label: string, options: Array<{value: string, label: string}>,
 *     value?: string, onSelect: (option: {value: string, label: string}) => void,
 *     anchor?: ?{x: number, y: number, width: number}, testID?: string}} props `anchor` is the field's place in the
 *     window, where the docked layout opens; testIDs `<testID>.search`, `<testID>.<value>`
 */
const OpenSearch = ({ onDismiss, label, options, value, onSelect, anchor, testID }) => {
    const theme = useAppTheme();
    const { sizeClass, width, height } = useWindowSizeClass();
    const containerRef = useSheetDismiss({ visible: true, onDismiss });
    const [query, setQuery] = useState('');

    const isDocked = sizeClass !== SIZE_CLASS.COMPACT && Boolean(anchor);
    const { margin } = paneMetrics(theme, sizeClass);
    const listed = options.filter((option) => matchesSearch(option.label, query));
    const dockedHeight = height * BOTTOM_SHEET_MAX_HEIGHT;
    const placement = isDocked
        ? {
              left: Math.min(anchor.x, Math.max(margin, width - anchor.width - margin)),
              top: Math.max(margin, Math.min(anchor.y, height - dockedHeight - margin)),
              width: anchor.width,
              maxHeight: dockedHeight,
          }
        : StyleSheet.absoluteFillObject;
    // The focused search bar's margin (Search › Anatomy › Search bar container: 12 dp), the theme's x3.
    const searchMargin = { margin: theme.spacing.x3 };
    const surface = {
        // Not a surface container: the search bar's own container (surface container high) must stand out from it.
        backgroundColor: theme.colors.surface,
        // The corner Paper gives its own search bar (Searchbar.tsx: roundness × 7); full-screen has none.
        borderRadius: isDocked ? theme.roundness * 7 : 0,
    };

    return (
        <Portal>
            <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={onDismiss}>
                {isDocked ? (
                    <Pressable
                        testID={testID ? `${testID}.scrim` : undefined}
                        focusable={false}
                        aria-hidden
                        onPress={onDismiss}
                        style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.backdrop }]}
                    />
                ) : null}
                <Surface
                    ref={containerRef}
                    role="dialog"
                    aria-modal
                    aria-label={label}
                    elevation={isDocked ? 3 : 0}
                    testID={testID}
                    style={[isDocked ? styles.docked : null, placement, surface]}
                >
                    <Searchbar
                        mode="bar"
                        style={searchMargin}
                        icon="arrow-left"
                        onIconPress={onDismiss}
                        searchAccessibilityLabel={localized('global.back')}
                        clearAccessibilityLabel={localized('clearField')}
                        placeholder={label}
                        accessibilityLabel={`${localized('search')}: ${label}`}
                        value={query}
                        onChangeText={setQuery}
                        autoFocus
                        autoCorrect={false}
                        testID={testID ? `${testID}.search` : undefined}
                    />
                    <FlatList
                        data={listed}
                        keyExtractor={(option) => option.value}
                        keyboardShouldPersistTaps="handled"
                        ListEmptyComponent={<List.Item title={localized('selectFieldNoMatches')} disabled />}
                        renderItem={({ item }) => {
                            const isSelected = item.value === value;
                            return (
                                <List.Item
                                    title={item.label}
                                    onPress={() => onSelect(item)}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: isSelected }}
                                    right={isSelected ? SelectedIcon : undefined}
                                    testID={testID ? `${testID}.${item.value}` : undefined}
                                />
                            );
                        }}
                    />
                </Surface>
            </View>
        </Portal>
    );
};

const SelectedIcon = (props) => <List.Icon {...props} icon="check" />;

// The search lives only while it is open, so its query starts empty each time without being reset by hand.
const FormSearchPicker = ({ visible, ...props }) => (visible ? <OpenSearch {...props} /> : null);

const styles = StyleSheet.create({
    docked: {
        position: 'absolute',
        overflow: 'hidden',
    },
});

export default FormSearchPicker;
