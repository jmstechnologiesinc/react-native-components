import React from 'react';

import { List, Text } from 'react-native-paper';
import { appTheme, useAppTheme } from '../Theme/appTheme';
import { disabledItemTheme } from './disabledItem';
import * as JMSList from './List';
import ListPhoto from './ListPhoto';
import { useListInsets, withLeadingInset } from './listInsets';
import { listItemSizeStyle } from './listItemSize';
import { StyleSheet, ScrollView } from 'react-native';

// Supporting text under the headline: a description (one, or lines of it) or chips.
const hasSupportingText = (description, chips) =>
    (Array.isArray(description) ? description.length > 0 : Boolean(description)) || chips?.length > 0;

const ListItem = ({
    photo,
    photoLqip,
    title,
    description,
    chips,
    metaTitle,
    metaQuantity,
    left,
    right,
    onPress,
    titleNumberOfLines = 1,
    descriptionNumberOfLines = 2,
    titleVariant,
    descriptionVariant,
    metaTitleVariant,
    style,
    titleStyle,
    descriptionStyle,
    metaTitleStyle,
    disabled,
    ...rests
}) => {
    const insets = useListInsets();
    const { colors } = useAppTheme();
    const renderTitle = titleVariant
        ? ({ selectable, titleEllipsizeMode, color }) => (
              <Text
                  selectable={selectable}
                  ellipsizeMode={titleEllipsizeMode}
                  numberOfLines={titleNumberOfLines}
                  variant={titleVariant}
                  style={[{ color }, titleStyle]}
              >
                  {title}
              </Text>
          )
        : title;

    const renderDescription = Array.isArray(description)
        ? ({ selectable, ellipsizeMode, color: descriptionColor, fontSize }) => (
              <>
                  {description.map((item, index) => (
                      <Text
                          key={`description-${index}`}
                          selectable={selectable}
                          numberOfLines={index === 0 ? descriptionNumberOfLines : 0}
                          ellipsizeMode={ellipsizeMode}
                          variant={descriptionVariant && index === 0 && descriptionVariant}
                          style={{
                              color: descriptionColor,
                              ...(index === 0 && descriptionVariant ? null : { fontSize }),
                              ...(index === 0 ? descriptionStyle : styles.additionalPadding),
                          }}
                      >
                          {item}
                      </Text>
                  ))}
                  {chips?.length > 0 ? (
                      <ScrollView
                          showsVerticalScrollIndicator={false}
                          showsHorizontalScrollIndicator={false}
                          horizontal
                          style={[styles.chips, styles.additionalPadding]}
                      >
                          {chips}
                      </ScrollView>
                  ) : null}
              </>
          )
        : description;

    const renderLeft = photo
        ? (props) => (
              <>
                  {left?.(props)}
                  <ListPhoto style={props.style} uri={photo} lqipUri={photoLqip} />
              </>
          )
        : left;

    const renderRight =
        metaTitle || metaQuantity
            ? (props) => (
                  <>
                      <JMSList.MetaBadged
                          title={metaTitle}
                          quantity={metaQuantity}
                          titleVariant={metaTitleVariant}
                          titleStyle={[{ color: props.color }, metaTitleStyle]}
                      />
                      {right?.(props)}
                  </>
              )
            : right;

    return (
        <List.Item
            title={renderTitle}
            description={renderDescription}
            left={withLeadingInset(renderLeft, insets.leading)}
            right={renderRight}
            titleVariant={titleVariant}
            titleNumberOfLines={titleNumberOfLines}
            descriptionNumberOfLines={descriptionNumberOfLines}
            onPress={onPress}
            // MD3's container (56 or 72 at least, 8 above and below), then the insets where it is drawn.
            style={[listItemSizeStyle(hasSupportingText(description, chips)), insets.item, style]}
            titleStyle={titleStyle}
            // Paper's, for a description of one string; lines of it take it above.
            descriptionStyle={descriptionStyle}
            disabled={disabled}
            theme={disabledItemTheme(disabled, colors)}
            {...rests}
        />
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    row: {
        flexDirection: 'row',
    },
    column: {
        flexDirection: 'column',
    },
    additionalPadding: {
        marginTop: appTheme.spacing.x2,
    },
    chips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    customTitle: {
        alignItems: 'center',
        justifyContent: 'space-between',
    },
});

export default ListItem;
