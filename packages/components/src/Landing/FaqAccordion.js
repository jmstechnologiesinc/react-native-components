import React from 'react';

import { List } from '@jmstechnologiesinc/react-native-paper';

import ListItem from '../List/ListItem';

/**
 * Questions and their answers: Paper's accordion group keeps one answer open at a time (RoleLandingSections). Each
 * answer is a list item inside its accordion, as Paper composes one (owner, 2026-11-30: Paper's defaults, no space of
 * our own): the system's ListItem (Paper's List.Item), every line shown, so its words stand under the question's.
 *
 * @param {{items: {key: string, question: string, answer: string}[], testID?: string}} props testIDs
 *     `<testID>-<key>` (a question)
 */
const FaqAccordion = ({ items, testID }) => (
    <List.AccordionGroup>
        {items.map((item) => (
            <List.Accordion
                key={item.key}
                id={item.key}
                title={item.question}
                titleNumberOfLines={0}
                testID={`${testID}-${item.key}`}
            >
                <ListItem title={item.answer} titleNumberOfLines={0} />
            </List.Accordion>
        ))}
    </List.AccordionGroup>
);

export default FaqAccordion;
