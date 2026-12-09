const path = require('path');

/** @type{import("@storybook/react-webpack5").StorybookConfig} */
module.exports = {
  stories: [
    '../packages/components/src/ApplicationScreenshots/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/List/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/VendorView/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/ScreenWrapper/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/QuantityButton/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/GorhomBottomSheetWrapper/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/TipsFilter/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/Accounting/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/ActionGroup/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/CartList/*.stories.?(ts|tsx|js|jsx)',
    // The review's receipt and the rows it shares with the cart's summary.
    '../packages/components/src/CheckoutSummary/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/ChipList/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/DecisionDialog/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/DocumentViewer/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/DynamicForm/*.stories.?(ts|tsx|js|jsx)',
    // C-35: the forms the partner console reuses (C-25 readOnly/highlightFields).
    '../packages/components/src/Form/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/Earnings/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/IndustryList/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/MenuScheduleForm/*.stories.?(ts|tsx|js|jsx)',
    // ADR-0017 §7 rebanada 2 — `Order/` had no stories at all. This list is
    // hand-maintained (PROJECT.md: «the step most easily forgotten»).
    '../packages/components/src/Order/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/Partner/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/PhotoGallery/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/ProductList/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/ProductView/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/SegmentedButtonGroup/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/SideNav/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/SocialAuthentication/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/StickySectionList/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/SwipeToDelete/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/Tabs/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/Timeline/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/VendorList/*.stories.?(ts|tsx|js|jsx)',
    // The Card and adaptive collection system (Google's Shopping and Media samples, 2026-12-02).
    '../packages/components/src/MediaCard/*.stories.?(ts|tsx|js|jsx)',
    // The generic UI of a web host (the console's, moved here in 0.4.0-dev).
    '../packages/components/src/Layout/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/SectionCard/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/KeyValueList/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/ListRow/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/MutedText/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/States/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/DataTableView/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/CodeBlock/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/NoteField/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/CheckboxListField/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/FilterChips/*.stories.?(ts|tsx|js|jsx)',
    '../packages/components/src/StatusBanner/*.stories.?(ts|tsx|js|jsx)',
    // The partner directory's filter chip (2026-10-09); the composed pages are under Partner/.
    '../packages/components/src/MenuFilterChip/*.stories.?(ts|tsx|js|jsx)',
    // The landing page's reusable parts, each shown inside the page's layout (2026-11-27).
    '../packages/components/src/Landing/*.stories.?(ts|tsx|js|jsx)',
    // Only the display avatar: the picker's own stories need native modules.
    '../packages/components/src/ImagePicker/AvatarDisplay.stories.?(ts|tsx|js|jsx)',
    // The color schemes compared for the owner's decision (2026-12-02).
    '../packages/components/src/Theme/*.stories.?(ts|tsx|js|jsx)',
  ],

  addons: [
    '@storybook/addon-links',
    '@storybook/addon-essentials',
    {
      name: '@storybook/addon-react-native-web',
      options: {
        // Published with raw JSX (`main` is the source file). Metro transpiles
        // it in the app; webpack needs to be told. Same idea as jest.config.js's
        // `transformIgnorePatterns` for `@jmstechnologiesinc/*`.
        modulesToTranspile: ['@jmstechnologiesinc/react-native-google-places-autocomplete'],
      },
    },
    '@storybook/addon-webpack5-compiler-babel',
  ],
  framework: {
    name: '@storybook/react-webpack5',
    options: {},
  },
  docs: {
    autodocs: true,
  },
  webpackFinal: async config => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      os: require.resolve('os-browserify/browser'),
    };
    // Several modules in the library import the library BY ITS PUBLISHED NAME.
    // That resolves in a consuming app and nowhere in this repo, so a story for
    // any of them could not build. Same mapping as `jest.config.js`.
    config.resolve.alias = {
      ...config.resolve.alias,
      // Native-only module; see the stub for why.
      'react-native-config': path.resolve(__dirname, 'react-native-config.web.js'),
      '@jmstechnologiesinc/react-native-components/lib': path.resolve(
        __dirname,
        '../packages/components/src',
      ),
      '@jmstechnologiesinc/react-native-components': path.resolve(
        __dirname,
        '../packages/components/src',
      ),
    };
    return config;
  },
  staticDirs: ['../public'],
};
