import React from 'react';
import { Text, View } from 'react-native';
import { appTheme } from '../Theme/appTheme';
import ScreenWrapper from './ScreenWrapper';
import ScreenWrapperContainer from './ScreenWrapperContainer';
import ScreenWrapperSection from './ScreenWrapperSection';

// The screen stands in a frame exactly the window's height, as in an app, so its scroll view scrolls: a root with
// `flex: 1` inside Storybook's fullscreen column would grow to its content instead (layout audit Rev 6 §0, F-52).
const screenFrame = (Story) => (
    <View style={{ height: '100vh' }}>
        <Story />
    </View>
);

export default {
    title: 'packages/ScreenWrapper',
    parameters: { layout: 'fullscreen' },
    decorators: [screenFrame],
};

// A text is always inside a Text (a raw string in a View renders on the web only; F-52).
const Filler = ({ children }) => (
    <View style={{ backgroundColor: 'red', flex: 1 }}>
        <Text style={{ color: 'yellow' }}>{children}</Text>
    </View>
);

export const Container = () => (
    <ScreenWrapper>
        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <Filler>Container</Filler>
        </ScreenWrapperContainer>
    </ScreenWrapper>
);

export const ContainerSection = () => (
    <ScreenWrapper>
        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <ScreenWrapperSection style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <Filler>Section</Filler>
            </ScreenWrapperSection>
            <ScreenWrapperSection style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <Filler>Section</Filler>
            </ScreenWrapperSection>
        </ScreenWrapperContainer>
    </ScreenWrapper>
);

export const SectionTitle = () => (
    <ScreenWrapper>
        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <ScreenWrapperSection title="The Title" style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <Filler>Section</Filler>
            </ScreenWrapperSection>
        </ScreenWrapperContainer>

        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <ScreenWrapperSection title="The Title" style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <Filler>Section</Filler>
            </ScreenWrapperSection>
            <ScreenWrapperSection title="The Title" style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <Filler>Section</Filler>
            </ScreenWrapperSection>
            <ScreenWrapperSection title="The Title" style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <Filler>Section</Filler>
            </ScreenWrapperSection>
        </ScreenWrapperContainer>
    </ScreenWrapper>
);

export const Section = () => (
    <ScreenWrapper>
        <ScreenWrapperSection style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
            <Filler>Section</Filler>
        </ScreenWrapperSection>
    </ScreenWrapper>
);

export const SectionHorizontal = () => (
    <ScreenWrapper>
        <ScreenWrapperContainer style={{ backgroundColor: appTheme.colors.primaryContainer }}>
            <ScreenWrapperSection withPaddingHorizontal style={{ backgroundColor: appTheme.colors.onPrimaryContainer }}>
                <Filler>Container</Filler>
            </ScreenWrapperSection>
        </ScreenWrapperContainer>
    </ScreenWrapper>
);
