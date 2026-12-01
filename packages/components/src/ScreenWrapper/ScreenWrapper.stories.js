import React from 'react';
import { View } from 'react-native';
import { appTheme } from '../Theme/appTheme';
import ScreenWrapper from './ScreenWrapper';
import ScreenWrapperContainer from './ScreenWrapperContainer';
import ScreenWrapperSection from './ScreenWrapperSection';

export default {
    title: 'packages/ScreenWrapper',
};

export const Container = () => (
    <ScreenWrapper>
        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <View style={{ backgroundColor: 'red', flex: 1, color: 'yellow' }}>Container</View>
        </ScreenWrapperContainer>
    </ScreenWrapper>
);

export const ContainerSection = () => (
    <ScreenWrapper>
        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <ScreenWrapperSection style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <View style={{ backgroundColor: 'red', flex: 1, color: 'yellow' }}>Section</View>
            </ScreenWrapperSection>
            <ScreenWrapperSection style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <View style={{ backgroundColor: 'red', flex: 1, color: 'yellow' }}>Section</View>
            </ScreenWrapperSection>
        </ScreenWrapperContainer>
    </ScreenWrapper>
);

export const SectionTitle = () => (
    <ScreenWrapper>
        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <ScreenWrapperSection title="The Title" style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <View style={{ backgroundColor: 'red', flex: 1, color: 'yellow' }}>Section</View>
            </ScreenWrapperSection>
        </ScreenWrapperContainer>

        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <ScreenWrapperSection title="The Title" style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <View style={{ backgroundColor: 'red', flex: 1, color: 'yellow' }}>Section</View>
            </ScreenWrapperSection>
            <ScreenWrapperSection title="The Title" style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <View style={{ backgroundColor: 'red', flex: 1, color: 'yellow' }}>Section</View>
            </ScreenWrapperSection>
            <ScreenWrapperSection title="The Title" style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <View style={{ backgroundColor: 'red', flex: 1, color: 'yellow' }}>Section</View>
            </ScreenWrapperSection>
        </ScreenWrapperContainer>
    </ScreenWrapper>
);

export const Section = () => (
    <ScreenWrapper>
        <ScreenWrapperSection style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
            <View style={{ backgroundColor: 'red', flex: 1, color: 'yellow' }}>Section</View>
        </ScreenWrapperSection>
    </ScreenWrapper>
);

export const SectionHorizontal = () => (
    <ScreenWrapper>
        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <ScreenWrapperSection withPaddingHorizontal style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <View style={{ backgroundColor: 'red', flex: 1, color: 'yellow' }}>Container</View>
            </ScreenWrapperSection>
        </ScreenWrapperContainer>
    </ScreenWrapper>
);
