import React from 'react';
import { View } from 'react-native';

import { List } from 'react-native-paper';

import { useSideInset } from '../Layout/LayoutContext';
import ListItem from '../List/ListItem';
import { listItemSizeStyle } from '../List/listItemSize';

// The space Paper's List.Accordion and List.Item keep before their text themselves (react-native-paper 5.15.5,
// `itemV3: { paddingLeft: 16 }`).
const PAPER_TEXT_INSET = 16;

/**
 * Questions and their answers: Paper's accordion group keeps one answer open at a time (RoleLandingSections). Each
 * answer is a list item inside its accordion, as Paper composes one (owner, 2026-11-30: Paper's defaults, no space of
 * our own): the system's ListItem (Paper's List.Item), every line shown, so its words stand under the question's.
 *
 * Outside a page's frame the rows span the window, and their text and chevrons keep its margin (`useSideInset`), in
 * line with the rest of the page (owner, 2026-12-10); inside one, the frame has the margin and Paper's defaults stay.
 *
 * @param {{items: {key: string, question: string, answer: string}[], testID?: string}} props testIDs
 *     `<testID>` and `<testID>-<key>` (a question)
 */
const FaqAccordion = ({ items, testID }) => {
    const inset = useSideInset();
    const insetStyle = inset > 0 ? { paddingLeft: inset - PAPER_TEXT_INSET, paddingRight: inset } : undefined;
    return (
        // One block, as IconList's and StepList's rows: the group draws no view of its own, so a section's gap would
        // fall between every two questions.
        <View testID={testID}>
            <List.AccordionGroup>
                {items.map((item) => (
                    <List.Accordion
                        key={item.key}
                        id={item.key}
                        title={item.question}
                        titleNumberOfLines={0}
                        // MD3's one-line list item, 56 tall, as the answer's ListItem (Paper's accordion row is 64).
                        style={[listItemSizeStyle(false), insetStyle]}
                        testID={`${testID}-${item.key}`}
                    >
                        <ListItem title={item.answer} titleNumberOfLines={0} style={insetStyle} />
                    </List.Accordion>
                ))}
            </List.AccordionGroup>
        </View>
    );
};

export default FaqAccordion;
