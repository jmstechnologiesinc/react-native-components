import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, StyleSheet } from 'react-native';

import { Divider } from 'react-native-paper';

import * as Tabs from '../Tabs/Tabs';
import { TABS_ITEM_VARIANTS } from '../Tabs/TabsItem';
import Feed, { useFeedColumns } from '../Layout/Feed';
import { usePaneSurfaceColor } from '../Layout/Pane';
import ScreenWrapperContainer from '../ScreenWrapper/ScreenWrapperContainer';
import { useAppTheme } from '../Theme/appTheme';

// This used to be a SectionList driven by getItemLayout, but rows wrap to a
// variable number of lines so every height was an estimate: tapping a tab landed
// in the wrong section and the wrong render window left blank areas on screen.
// Here each section reports its real position through onLayout, so a tab press
// scrolls to a measured offset instead of a guessed one. The trade-off is that
// the whole catalog renders at once, which is fine for a menu-sized list.

// While a tab press is travelling to its target we ignore the offsets it passes
// through, otherwise the sections crossed on the way would each move the
// selected tab and the tab strip would animate several times per press. The
// release is driven by the position itself; the timeout is only a safety net for
// a target the list cannot reach, such as the last section.
const SCROLL_SETTLED_THRESHOLD = 2;
const TAB_SCROLL_TIMEOUT = 1500;

// How close to the top edge a section header has to be to count as the current
// one. It has to stay above SCROLL_SETTLED_THRESHOLD: Android rounds the target
// of a programmatic scroll to whole pixels and lands a little short, so a
// tolerance below the one that accepts the arrival would read that landing as
// "the section has not reached the top yet" and select the previous tab.
const SECTION_SELECTION_TOLERANCE = SCROLL_SETTLED_THRESHOLD + 2;

/**
 * A section's items as MD3's feed (Layout `Feed`): the system's columns (`useFeedColumns`), at least `minWidth` wide,
 * inside the system's side inset (`ScreenWrapperContainer`: a pane's 16, else the window's margin) and with the feed's
 * gap under the last row. `renderItem` also gets `width`, the column's, which a card fetches its photo at.
 */
const SectionFeed = ({ section, sectionIndex, minWidth, renderItem, keyExtractor }) => {
    const { spacing } = useAppTheme();
    return (
        <ScreenWrapperContainer paddingBottom={spacing.x2}>
            <SectionFeedCells
                section={section}
                sectionIndex={sectionIndex}
                minWidth={minWidth}
                renderItem={renderItem}
                keyExtractor={keyExtractor}
            />
        </ScreenWrapperContainer>
    );
};

// Inside the container, so its columns and the Feed's are taken from the same width.
const SectionFeedCells = ({ section, sectionIndex, minWidth, renderItem, keyExtractor }) => {
    const { itemWidth } = useFeedColumns(0, { minWidth });
    return (
        <Feed minWidth={minWidth}>
            {(section.data || []).map((item, index) => (
                <React.Fragment key={keyExtractor ? keyExtractor(item, index) : `${sectionIndex}-${index}`}>
                    {renderItem({ item, index, section, width: itemWidth })}
                </React.Fragment>
            ))}
        </Feed>
    );
};

/**
 * The catalog in sections, the section tabs sticking at the top once the header scrolls away. Each section's items
 * are a list (`renderItem`, `ItemSeparatorComponent`), or with `columnMinWidth` a feed of cards (SectionFeed:
 * columns at least that wide, `renderItem` given the column's `width`).
 */
const StickyList = ({
    title,
    sections,
    listHeaderComponent,
    renderItem,
    renderSectionHeader,
    renderSectionFooter,
    ItemSeparatorComponent,
    keyExtractor,
    columnMinWidth,
    onItemPress,
    onContentOffsetYScroll,
    contentOffsetY,
    ...props
}) => {
    const surfaceColor = usePaneSurfaceColor();
    const scrollY = useRef(new Animated.Value(0)).current;
    const scrollViewRef = useRef();
    const sectionOffsetsRef = useRef([]);
    const tabBarHeightRef = useRef(0);
    const blockUpdateIndexRef = useRef(false);
    const blockTimeoutRef = useRef(null);
    const pendingScrollRef = useRef(null);
    const contentOffsetYRangeRef = useRef(false);

    const [currentIndex, setCurrentIdex] = useState(0);
    const [layoutHeight, setLayoutHeight] = useState(0);
    const maxHeight = layoutHeight + 1;

    const tabBarOpacity = scrollY.interpolate({
        inputRange: [layoutHeight, maxHeight],
        outputRange: [0, 1],
        extrapolate: 'clamp',
    });

    // onLayout only fires again for nodes whose layout actually changed, so
    // wiping the offsets here would leave a section that happened to keep its
    // position with no measurement at all. Positions that did not move are still
    // valid, so we only drop the tail when the catalog got shorter.
    useEffect(() => {
        sectionOffsetsRef.current.length = sections.length;
        setCurrentIdex(0);
    }, [sections]);

    useEffect(
        () => () => {
            if (blockTimeoutRef.current) {
                clearTimeout(blockTimeoutRef.current);
            }
        },
        []
    );

    // The tab bar floats over the top of the list, so a section scrolled to its
    // own offset would sit underneath it
    const getScrollTargetY = (sectionIndex) => {
        const offset = sectionOffsetsRef.current[sectionIndex];

        return offset === undefined ? undefined : Math.max(0, offset - tabBarHeightRef.current);
    };

    const updateCurrentIndex = (offsetY) => {
        if (blockUpdateIndexRef.current) {
            return;
        }

        const offsets = sectionOffsetsRef.current;
        const probe = offsetY + tabBarHeightRef.current + SECTION_SELECTION_TOLERANCE;

        let index = 0;

        for (let i = 0; i < offsets.length; i += 1) {
            if (offsets[i] !== undefined && offsets[i] <= probe) {
                index = i;
            }
        }

        setCurrentIdex((previousIndex) => (previousIndex === index ? previousIndex : index));
    };

    const releaseIndexUpdates = () => {
        if (blockTimeoutRef.current) {
            clearTimeout(blockTimeoutRef.current);
            blockTimeoutRef.current = null;
        }

        pendingScrollRef.current = null;
        blockUpdateIndexRef.current = false;
    };

    const onPressTab = (index) => {
        const targetY = getScrollTargetY(index);

        setCurrentIdex(index);

        if (targetY === undefined || !scrollViewRef.current) {
            return;
        }

        releaseIndexUpdates();

        pendingScrollRef.current = targetY;
        blockUpdateIndexRef.current = true;
        blockTimeoutRef.current = setTimeout(releaseIndexUpdates, TAB_SCROLL_TIMEOUT);

        scrollViewRef.current.scrollTo({ y: targetY, animated: true });
    };

    const renderTab = (
        <>
            {/* MD3 tabs are flat (Level0) and one surface with their pane (Compose PrimaryNavigationTabTokens
                ContainerColor, here the pane's own color, not a lighter band over it), as wide as the pane. */}
            <Tabs.Scrollable
                title={title}
                currentIndex={currentIndex}
                style={[styles.tabs, { backgroundColor: surfaceColor }]}
            >
                {sections.map((item, index) => (
                    <Tabs.Item
                        key={`sticky-section-${item.id}`}
                        title={item.title}
                        isSelected={currentIndex === index}
                        // MD3's primary tab (48 dp, 3 dp indicator under the label), no fill of its own.
                        variant={TABS_ITEM_VARIANTS.primary}
                        onPress={() => onPressTab(index)}
                    />
                ))}
            </Tabs.Scrollable>
            <Divider />
        </>
    );

    return (
        <>
            <Animated.ScrollView
                {...props}
                ref={scrollViewRef}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={true}
                showsHorizontalScrollIndicator={false}
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
                    useNativeDriver: true,
                    listener: (event) => {
                        const offsetY = event.nativeEvent.contentOffset.y;
                        const pendingY = pendingScrollRef.current;

                        // The tab press arrived where it was going, hand tracking
                        // back. The pressed tab is already the selected one, so
                        // this position does not need to be read again.
                        if (pendingY !== null && Math.abs(offsetY - pendingY) <= SCROLL_SETTLED_THRESHOLD) {
                            releaseIndexUpdates();
                        } else {
                            updateCurrentIndex(offsetY);
                        }

                        if (!onContentOffsetYScroll) {
                            return;
                        }

                        if (offsetY > contentOffsetY && contentOffsetYRangeRef.current === false) {
                            onContentOffsetYScroll(offsetY);
                            contentOffsetYRangeRef.current = true;
                        } else if (offsetY < contentOffsetY && contentOffsetYRangeRef.current === true) {
                            onContentOffsetYScroll(offsetY);
                            contentOffsetYRangeRef.current = false;
                        }
                    },
                })}
                onScrollBeginDrag={releaseIndexUpdates}
                onMomentumScrollEnd={() => {
                    // A tab press releases on arrival, not here: Android reports
                    // momentum for programmatic scrolls before they finish
                    if (pendingScrollRef.current === null) {
                        releaseIndexUpdates();
                    }
                }}
            >
                {listHeaderComponent}
                <View onLayout={(ev) => setLayoutHeight(ev.nativeEvent.layout.y)}></View>

                {sections.map((section, sectionIndex) => (
                    <View
                        key={`sticky-section-content-${section.id ?? sectionIndex}`}
                        onLayout={(ev) => {
                            sectionOffsetsRef.current[sectionIndex] = ev.nativeEvent.layout.y;
                        }}
                    >
                        {renderSectionHeader ? renderSectionHeader({ section }) : null}

                        {columnMinWidth ? (
                            <SectionFeed
                                section={section}
                                sectionIndex={sectionIndex}
                                minWidth={columnMinWidth}
                                renderItem={renderItem}
                                keyExtractor={keyExtractor}
                            />
                        ) : (
                            (section.data || []).map((item, index) => (
                                <React.Fragment
                                    key={keyExtractor ? keyExtractor(item, index) : `${sectionIndex}-${index}`}
                                >
                                    {index > 0 && ItemSeparatorComponent ? <ItemSeparatorComponent /> : null}
                                    {renderItem({ item, index, section })}
                                </React.Fragment>
                            ))
                        )}

                        {renderSectionFooter ? renderSectionFooter({ section }) : null}
                    </View>
                ))}
            </Animated.ScrollView>

            <Animated.View
                collapsable={false}
                onLayout={(ev) => (tabBarHeightRef.current = ev.nativeEvent.layout.height)}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    // Android needs the overlay to form its own stacking context or
                    // it can end up behind the list for hit testing
                    zIndex: 1,
                    opacity: tabBarOpacity,
                }}
            >
                {renderTab}
            </Animated.View>
        </>
    );
};

const styles = StyleSheet.create({
    // The pane's width: the bar spans its container, never the window (beside a detail it once ran over it).
    tabs: { width: '100%' },
});

export default StickyList;
