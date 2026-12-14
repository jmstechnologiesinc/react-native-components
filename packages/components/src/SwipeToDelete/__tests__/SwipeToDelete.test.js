import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import RNSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Icon, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import SwipeToDelete from '../SwipeToDelete';

jest.useFakeTimers();

const render = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <GestureHandlerRootView>
                <Provider theme={appTheme}>
                    <SwipeToDelete {...props}>
                        <Text>Fries</Text>
                    </SwipeToDelete>
                </Provider>
            </GestureHandlerRootView>
        );
    });
    return tree;
};

describe('SwipeToDelete', () => {
    it("is Material's swipe to dismiss: past 56 dp the row leaves and is removed, with no button in between", () => {
        const onSwipeableRightOpen = jest.fn();
        const handleSwipeChange = jest.fn();
        const tree = render({ onSwipeableRightOpen, handleSwipeChange });
        const swipeable = tree.root.findByType(RNSwipeable);

        expect(swipeable.props.rightThreshold).toBe(56);
        expect(swipeable.props.friction).toBeUndefined();

        let background;
        act(() => {
            background = renderer.create(swipeable.props.renderRightActions());
        });
        expect(background.root.findByType(Icon).props.source).toBe('delete-outline');
        expect(background.root.findAll((node) => node.props.onPress)).toHaveLength(0);

        act(() => swipeable.props.onSwipeableOpen('left'));
        expect(onSwipeableRightOpen).toHaveBeenCalledTimes(1);
        expect(handleSwipeChange).toHaveBeenCalledWith(true);

        act(() => {
            background.unmount();
            tree.unmount();
        });
    });
});
