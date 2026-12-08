import React from 'react';

import { interpunct } from '@jmstechnologiesinc/commons';
import * as JMSList from '../List/List';
import { appTheme } from '../Theme/appTheme';
import { MD3Colors } from 'react-native-paper';
const { dinero, toDecimal } = require('dinero.js');
import I18n from 'i18n-js';

// The line's options are read as the cart's line reads them (cartLineModel).
import { chosenOptions } from './cartLineModel';

/**
 * A line's chosen options, one row each with its own price, under the line (the order's view; the cart's line names
 * them in its supporting text, Cart.Line).
 *
 * @param {{data: object, showAttributeQuantity?: boolean, disabled?: boolean, onEdit?: () => void}} props `data` the
 *     line; `disabled` while the order it belongs to is on its way (owner, 2026-12-06)
 */
const CartListAttributeRows = ({ data, showAttributeQuantity, disabled, onEdit }) =>
    chosenOptions(data.attributeGroup).map((item, index) => (
        <JMSList.Item
            key={`attribute-group-${item.id}-${index}`}
            title={item.title}
            titleNumberOfLines={0}
            descriptionNumberOfLines={0}
            left={
                showAttributeQuantity
                    ? () => (
                          <JMSList.MetaBadged
                              title={item.quantity}
                              quantityStyle={{ backgroundColor: appTheme.colors.onSurfaceVariant }}
                          />
                      )
                    : null
            }
            right={() => (
                <JMSList.MetaBadged
                    title={I18n.l('currency', toDecimal(dinero(item.price)))}
                    titleStyle={{ color: appTheme.colors.secondary }}
                />
            )}
            titleVariant="bodyMedium"
            titleStyle={{ color: appTheme.colors.onSurfaceVariant }}
            style={{ paddingLeft: appTheme.spacing.x9 }}
            disabled={disabled}
            onPress={onEdit}
        />
    ));

const CartListProductItem = ({
    data,
    onEdit,
    titleNumberOfLines = 0,
    descriptionNumberOfLines = 0,
    showAttributeQuantity,
    interpunctAttributeGroup = true,
    showProductDescription = true,
}) => {
    const descriptionList = [];

    if (data.isValid === false) {
        descriptionList.push(data.formattedQuantity);
    }

    if (showProductDescription && data.description) {
        descriptionList.push(data.description);
    }

    const attributeGroup = chosenOptions(data.attributeGroup);

    if (interpunctAttributeGroup && attributeGroup.length > 0) {
        if (!descriptionList.length) {
            descriptionList.push(null);
        }

        descriptionList.push(interpunct(attributeGroup.map((item) => item.title)));
    }

    return (
        <>
            <JMSList.Item
                title={data.title}
                description={descriptionList}
                titleNumberOfLines={titleNumberOfLines}
                descriptionNumberOfLines={descriptionNumberOfLines}
                descriptionStyle={data.isValid === false ? { color: MD3Colors.error50 } : null}
                left={() => <JMSList.MetaBadged quantity={data.cartQuantity} />}
                right={() => <JMSList.MetaBadged title={I18n.l('currency', toDecimal(dinero(data.price)))} />}
                onPress={onEdit}
            />
            {interpunctAttributeGroup === false ? (
                <CartListAttributeRows data={data} showAttributeQuantity={showAttributeQuantity} onEdit={onEdit} />
            ) : null}
        </>
    );
};

export default CartListProductItem;
