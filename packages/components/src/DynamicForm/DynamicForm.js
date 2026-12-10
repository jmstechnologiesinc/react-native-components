import React, { useRef } from 'react';

import { AccessibilityInfo, FlatList, Animated, View } from 'react-native';

const { dinero, toDecimal } = require('dinero.js');
import I18n from 'i18n-js';

import { List } from 'react-native-paper';
import {
    dynamicFormInitializeGroup,
    dynamicFormToggleCheckRadioValue,
    dynamicFormValidateGroup,
} from '@jmstechnologiesinc/commons';
import DynamicFormSwitch from './DynamicFormSwitch';
import ListDivider from '../ListRow/ListDivider';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);
const animatedValue = new Animated.Value(0);

const areAllFormValid = (sections, initialState = {}) => {
    let valid = true;
    // Declared: the web bundle runs this module in strict mode, where an undeclared loop variable throws.
    for (const section of sections) {
        let isValid = initialState[section.id]?.isValid;

        if (isValid === undefined) {
            isValid = section.isValid;
        }

        if (isValid === false) {
            valid = false;
        }
    }

    return valid;
};

const keyExtractor = (item) => item.id;

/**
 * A product's option groups, each with the rule it must meet, and the host's actions pinned under them.
 *
 * `listBottomComponent(isValid, revealFirstInvalid)`: whether every group meets its rule, and a function that brings the
 * first group that does not into view and announces its rule, for an action pressed before the options are complete.
 */
const DynamicForm = ({
    parentId,
    initialState = {},
    isOutofStock,
    sections,
    listHeaderComponent,
    listFooterComponent,
    listBottomComponent,
    onChange,
    onContentOffsetYScroll,
    contentOffsetY,
}) => {
    const { colors } = useAppTheme();
    const contentOffsetYRangeRef = useRef(false);
    const scrollY = useRef(animatedValue).current;
    const listRef = useRef(null);

    const onCheckRadioPress = (data, item, value) => {
        let alteredForm = dynamicFormInitializeGroup(item, initialState);

        const calculateQuantityByValue = (value) => {
            let quantity = alteredForm[item.id].quantity;

            if (value === true && quantity <= item.maxQuantity) {
                quantity += 1;
            } else if (quantity > 0) {
                quantity -= 1;
            }

            return {
                ...alteredForm,
                [item.id]: {
                    ...alteredForm[item.id],
                    quantity,
                },
            };
        };

        if (item.maxQuantity === 1) {
            item.data.forEach((thisData) => {
                if (thisData.id === data.id) {
                    alteredForm = dynamicFormToggleCheckRadioValue(thisData, value, alteredForm);
                    alteredForm = calculateQuantityByValue(value);
                } else if ((alteredForm[thisData.id] || thisData)?.value === true) {
                    alteredForm = dynamicFormToggleCheckRadioValue(thisData, false, alteredForm);
                    alteredForm = calculateQuantityByValue(false);
                }
            });
        } else {
            alteredForm = dynamicFormToggleCheckRadioValue(data, value, alteredForm);
            alteredForm = calculateQuantityByValue(value);
        }

        if (!alteredForm[parentId]) {
            alteredForm = {
                ...alteredForm,
                [parentId]: {},
            };
        }

        alteredForm = dynamicFormValidateGroup(item, alteredForm, localized);

        alteredForm = {
            ...alteredForm,
            [parentId]: {
                ...alteredForm[parentId],
                isValid: areAllFormValid(sections, alteredForm),
            },
        };

        onChange?.(alteredForm);
    };

    const getValue = (item) => {
        if (initialState?.[item.id]) {
            return initialState[item.id].value;
        }

        return item.value;
    };

    const validateMaxSelection = (value, quantity, maxQuantity) => {
        if (!value && maxQuantity > 1 && quantity >= maxQuantity) {
            return true;
        }

        return false;
    };

    const renderItem = ({ item }) => (
        <View style={{ marginTop: 1 }}>
            <List.Accordion
                title={item.title}
                description={initialState[item.id]?.formattedQuantity || item.formattedQuantity}
                descriptionStyle={{
                    ...((initialState[item.id] || item)?.isValid ? null : { color: colors.error }),
                }}
            >
                {item.data?.map((data) => {
                    const value = Boolean(getValue(data));
                    const isMaxSelection = validateMaxSelection(
                        value,
                        initialState[item.id]?.quantity,
                        item.maxQuantity
                    );
                    const isDisabled = data.isDisabled || isOutofStock || isMaxSelection;

                    return (
                        <DynamicFormSwitch
                            key={`dymamic-form-switch-${data.id}`}
                            type={data.type}
                            title={data.title}
                            description={data.description}
                            metaTitle={I18n.l('currency', toDecimal(dinero(data.price)))}
                            isChecked={value}
                            isDisabled={isDisabled}
                            onPress={(value) => onCheckRadioPress(data, item, value)}
                        />
                    );
                })}
            </List.Accordion>
        </View>
    );

    // The first group whose rule is not met (the one whose rule is drawn in the error colour above) brought to the top
    // of the list and announced, so a press that cannot go on says where and why instead of a disabled button that
    // says neither (plan 2026-12-08, item 47; Baymard 2024). The groups stay as they are drawn (owner, 2026-12-09:
    // «ignora el acordeón por ahora»).
    const revealFirstInvalid = () => {
        const index = sections.findIndex((section) => !(initialState[section.id] || section)?.isValid);
        if (index < 0) return;

        const section = sections[index];
        listRef.current?.scrollToIndex({ index, viewPosition: 0, animated: true });
        AccessibilityInfo.announceForAccessibility(
            `${section.title}. ${initialState[section.id]?.formattedQuantity || section.formattedQuantity}`
        );
    };

    const listBottomComponentWrapper = () => {
        let isValid = initialState[parentId]?.isValid;

        if (isValid === undefined) {
            isValid = areAllFormValid(sections);
        }

        return listBottomComponent(isValid, revealFirstInvalid);
    };

    return (
        <>
            <AnimatedFlatList
                ref={listRef}
                data={sections}
                // A group not drawn yet has no measured place to scroll to: the list's estimate brings it into view
                // (React Native, VirtualizedList › onScrollToIndexFailed).
                onScrollToIndexFailed={({ index, averageItemLength }) =>
                    listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: true })
                }
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                // Between two of its rows, the system's list divider (MD3 list insets), as the app's accordions
                // (DraggableAccordion); a full-width Divider stays between sections.
                ItemSeparatorComponent={ListDivider}
                ListHeaderComponent={listHeaderComponent}
                ListFooterComponent={listFooterComponent}
                showsVerticalScrollIndicator={false}
                showsHorizontalScrollIndicator={false}
                scrollEventThrottle={16}
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
                    useNativeDriver: true,
                    listener: onContentOffsetYScroll
                        ? (event) => {
                              if (
                                  event.nativeEvent.contentOffset.y > contentOffsetY &&
                                  contentOffsetYRangeRef.current === false
                              ) {
                                  onContentOffsetYScroll(event.nativeEvent.contentOffset.y);
                                  contentOffsetYRangeRef.current = true;
                              } else if (
                                  event.nativeEvent.contentOffset.y < contentOffsetY &&
                                  contentOffsetYRangeRef.current === true
                              ) {
                                  onContentOffsetYScroll(event.nativeEvent.contentOffset.y);
                                  contentOffsetYRangeRef.current = false;
                              }
                          }
                        : null,
                })}
            />
            {listBottomComponentWrapper()}
        </>
    );
};

export default DynamicForm;
