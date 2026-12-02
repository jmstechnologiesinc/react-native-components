import * as React from 'react';

import { View, ScrollView } from 'react-native';

import { PaneSurfaceContext } from '../Layout/Pane';
import { appTheme } from '../Theme/appTheme';

import * as Tabs from './Tabs';

// The bar spans its container (a horizontal ScrollView stretches across its parent), never the window: inside a pane
// it is the pane's width, and a resized window or a rotated tablet resizes it in the same layout pass. Only the scroll
// maths read a measurement, the width the bar was laid out at, to centre the current tab. `style` lets a host size
// the bar otherwise.
// `accessibilityRole` (default `tablist`, `null` for none), `accessibilityLabel` and `testID` go to the
// `Tabs.List` inside, which carries the tab semantics and the web keyboard navigation.
export default class TabsScrollable extends React.PureComponent {
    // MD3 tabs and chip rows are flat (Level0), one surface with their pane (Compose PrimaryNavigationTabTokens
    // ContainerColor): the row takes the pane's color (`usePaneSurfaceColor`'s), not a band of `surface` over it.
    static contextType = PaneSurfaceContext;

    constructor(props) {
        super(props);
        this.scrollViewRef = React.createRef();
        this._tabContainerMeasurements;
        this._tabsMeasurements = {};
        this._scrollViewWidth = 0;
    }

    componentDidUpdate(prevProps) {
        if (this.props.currentIndex !== prevProps.currentIndex) {
            if (this.scrollViewRef.current) {
                this.scrollViewRef.current.scrollTo({
                    x: this.getScrollAmount(),
                    animated: true,
                });
            }
        }
    }

    getScrollAmount = () => {
        const { currentIndex } = this.props;
        const position = currentIndex;
        const pageOffset = 0;

        if (!this._tabsMeasurements[position]?.width) {
            return pageOffset;
        }

        const containerWidth = this._scrollViewWidth;
        const tabWidth = this._tabsMeasurements[position].width;
        const nextTabMeasurements = this._tabsMeasurements[position + 1];
        const nextTabWidth = (nextTabMeasurements && nextTabMeasurements.width) || 0;
        const tabOffset = this._tabsMeasurements[position].left;
        const absolutePageOffset = pageOffset * tabWidth;
        let newScrollX = tabOffset + absolutePageOffset;

        newScrollX -= (containerWidth - (1 - pageOffset) * tabWidth - pageOffset * nextTabWidth) / 2;
        newScrollX = newScrollX >= 0 ? newScrollX : 0;

        const rightBoundScroll = Math.max(this._tabContainerMeasurements.width - containerWidth, 0);

        newScrollX = newScrollX > rightBoundScroll ? rightBoundScroll : newScrollX;
        return newScrollX;
    };

    onScrollViewLayout = (e) => {
        this._scrollViewWidth = e.nativeEvent.layout.width;
    };

    onTabsContainerLayout = (e) => {
        this._tabContainerMeasurements = e.nativeEvent.layout;
    };

    onTabsItemLayout = (key) => (ev) => {
        const { x, width, height } = ev.nativeEvent.layout;
        this._tabsMeasurements[key] = {
            left: x,
            right: x + width,
            width,
            height,
        };
    };

    render() {
        return (
            <ScrollView
                style={[
                    {
                        flexDirection: 'row',
                        backgroundColor: this.context ?? appTheme.colors.surface,
                    },
                    this.props.style,
                ]}
                onLayout={this.onScrollViewLayout}
                ref={this.scrollViewRef}
                showsHorizontalScrollIndicator={false}
                horizontal
            >
                <View onLayout={this.onTabsContainerLayout}>
                    <Tabs.List
                        style={this.props.tabsListStyle}
                        accessibilityRole={this.props.accessibilityRole}
                        accessibilityLabel={this.props.accessibilityLabel}
                        testID={this.props.testID}
                    >
                        {React.Children.toArray(this.props.children).map((child, index) => (
                            <View key={`scrollable-${child.key}`} onLayout={this.onTabsItemLayout(index)}>
                                {child}
                            </View>
                        ))}
                    </Tabs.List>
                </View>
            </ScrollView>
        );
    }
}
