import * as List from './List/List';
import * as ProductList from './ProductList/ProductList';
import * as Tabs from './Tabs/Tabs';
import * as ActionGroup from './ActionGroup/ActionGroup';
import * as Form from './Form/Form';
import * as StripeForm from './StripeForm/StripeForm';

import * as ImagePicker from './ImagePicker/ImagePicker';
import * as PartnerViewModel from './Partner/viewModel';

export { default as styles } from './styles';

export { List, ImagePicker, Tabs, ProductList, ActionGroup, Form, StripeForm, PartnerViewModel };

export { default as VendorList } from './VendorList/VendorList';
export { default as SegmentedButtonGroup } from './SegmentedButtonGroup/SegmentedButtonGroup';
export { default as VendorView } from './VendorView/VendorView';
export { default as CartList } from './CartList/CartList';
export { default as Cart, isCartStore } from './CartList';
export { default as DynamicForm } from './DynamicForm/DynamicForm';
export { default as ProductView } from './ProductView/ProductView';
export { default as StickySectionList } from './StickySectionList/StickySectionList';
export { default as PhotoGallery } from './PhotoGallery/PhotoGallery';
export { default as Accounting } from './Accounting/Accounting';
export { default as ChipList } from './ChipList/ChipList';
export { default as Order, formatQuickOrderViewDescription, orderLeadingOf, listenToDriverPosition } from './Order';
export { default as Earnings, EARNINGS_RANGES, EARNINGS_RANGES_MAPPING, rangeLabelKeyOf } from './Earnings';
export {
    orderListStatus,
    groupedOrderListToSectionList,
    orderListSectionTitle,
    ORDER_LIST_STATUS,
    ORDER_LIST_GROUPS,
    ORDER_LIST_FILTERS,
    ORDER_LIST_BUCKETS,
} from './Order/utils';
// ADR-0017 §5.4 — the view model the `Order/` components paint. `describeOrder`
// answers in keys; this is where they become text, in the app's locale.
export { orderViewModel, fromDescriptor, statusLabel } from './Order/viewModel';
export { default as IndustryList } from './IndustryList/IndustryList';
export { default as QuantityButton } from './QuantityButton/QuantityButton';
export { default as ScreenWrapper } from './ScreenWrapper';
export { default as OptionPicker } from './OptionPicker/OptionPicker';
export { default as SwipeToDelete } from './SwipeToDelete/SwipeToDelete';
export { default as SideNav, SIDE_NAV_VARIANTS } from './SideNav/SideNav';
export { default as Swipeable } from './SwipeToDelete/SwipeToDelete';
export { default as ButtonWrapper } from './ButtonWrapper/ButtonWrapper';
// C-35 — the display-only gallery (resolved URIs, no picker).
export { default as PhotoGalleryDisplay } from './ImagePicker/PhotoGalleryDisplay';
export { default as PhotoAvatar } from './PhotoAvatar/PhotoAvatar';
export { default as ContainerAvatar } from './ContainerAvatar/ContainerAvatar';
export { default as ListPhoto } from './List/ListPhoto';
export {
    makeLinkingCall,
    itemSeparator,
    showActionSheet,
    hideActionSheet,
    imagekitUrl,
    imageKitListImage,
    imageKitAvatar,
    imageKitPhotoGalleryMainImage,
    imageKitPhotoGalleryMainImageLqip,
    imageKitCard,
    imageKitCardLqip,
    imageKitListImagelqip,
    imageKitGalleryImage,
    imageKitGalleryImageLqip,
    imageKitStoreAvatar,
    imageKitStoreAvatarLqip,
    imageKitLogo,
    imageKitLogoLqip,
    imageKitAvatarLqip,
    AVATAR_SIZE,
    IMAGE_SIZE,
    GALLERY_ASPECT_RATIO,
    galleryAspectRatio,
    LIST_IMAGE_SIZE,
    isPublicUrl,
} from './utils';

export { default as SocialAuthentication } from './SocialAuthentication/SocialAuthentication';
export { AppleButton, GoogleButton } from './SocialAuthentication/ProviderButtons';

export { default as AutoCompleteInput } from './AutoCompleteInput';
export { default as TNActivityIndicator } from './truly-native/TNActivityIndicator';
// MD3's instant wait: an indicator is drawn only past it, what the wait blocks is blocked at once.
export { INSTANT_WAIT_MS, useInstantWait } from './useInstantWait';
export { default as TNEmptyStateView } from './truly-native/TNEmptyStateView';

export { LAYOUT_MODE } from './consts';
export { configureComponents } from './Config';
export {
    localized,
    setI18nConfig,
    registerFlatCatalog,
    currentLocale,
    chooseLanguage,
} from './Localization/Localization';
export { merge } from './Localization/catalog';
export { formatDateTime, formatTime, formatRelativeTime } from './Localization/format';
export { localizedAuthError } from './Localization/authErrors';

// K-22 — the partner components.
export { default as StatusChip, SlaChip, LabelChip } from './Partner/StatusChip';
export { default as RuleClauseList } from './Partner/RuleClauseList';
export { default as DocumentRequirementCard } from './Partner/DocumentRequirementCard';
export { default as DocumentVersionList } from './Partner/DocumentVersionList';
// Contract request #117: the card with its capture (native: the photo picker).
export { default as DocumentUpload } from './Partner/DocumentUpload';
export { default as DocumentCaptureSlots } from './Partner/DocumentCaptureSlots';
export { isCaptureComplete } from './Partner/documentCapture';
export { default as DocumentViewer, ZOOM } from './DocumentViewer/DocumentViewer';
export { default as DecisionDialog, CONFIRM_TONES } from './DecisionDialog/DecisionDialog';
// The app's one message center (messaging program, 2026-12-11): one snackbar spot and one dialog for the window.
export {
    MessagesProvider,
    MessageDialogHost,
    SNACKBAR_MAX_WIDTH,
    SNACKBAR_OBSTACLE,
    SnackbarHost,
    snackbarFrame,
    useClearMessages,
    useMessages,
    useSnackbarObstacle,
} from './Messages';
// The web keyboard contract of a modal surface (focus in, Tab trap, Esc, focus back to the opener); a no-op off the
// web.
export { useModalFocus } from './useModalFocus';
export { default as Timeline } from './Timeline/Timeline';
export { default as StateFlow } from './StateFlow/StateFlow';
export { STATUS_TONES, TONE_ICONS, toneColors } from './tones';

// The generic UI of a web host (the partner console, the admin app), moved
// here from the console: the MD3 pane system, data display and feedback,
// fields and utilities. Themed through `useTheme()`, labels by props with
// `global.*` defaults.
export {
    BOTTOM_SHEET_MAX_HEIGHT,
    LAYOUT,
    PANE,
    SIZE_CLASS,
    SIZE_CLASS_BREAKPOINTS,
    SUPPORTING_MODE,
    SUPPORTING_PLACEMENT,
    isExpandedOrWider,
    isLargeOrWider,
    paneMetrics,
    sizeClassOf,
    tokenScale,
    usePaneMetrics,
    useWindowSizeClass,
    useLayoutWidth,
    AdaptiveNavigationContent,
    NAVIGATION_PRESENTATION,
    leadingInset,
    navigationPresentation,
    useAdaptiveNavigation,
    paneArrangement,
    usePaneContext,
    LIGHT_SURFACE,
    PaneLayout,
    Feed,
    feedColumns,
    useFeedColumns,
    Breadcrumbs,
    Pane,
    PaneSurfaceProvider,
    usePaneSurfaceColor,
    Panes,
    PaneHeader,
    PaneFooter,
    footerButtons,
    BottomSheet,
} from './Layout';

// A host's public pages, composed by the host piece by piece (owner, 2026-11-30: no page component, no content data):
// the frame (LandingPage), the opening with its sign-in (LandingHero), each section from its pieces (SectionStack, its
// heading SectionHeading, AvatarItem or SectionPhotoAvatar, Layout's Panes and Pane with a SectionPhoto beside it), their blocks
// (PromoCards, IconList, IconCards, ImageCards, StepList, FaqAccordion), the closing invitation (ClosingInvitation) and
// the site's footer (SiteFooter). Their words are the library's catalogue (`customer…` keys).
export { default as SiteFooter } from './Landing/SiteFooter';
// A public page's text link (the footer's, a landing's top app bar's): a real link on the web.
export { default as TextLink } from './Landing/TextLink';
export { default as LandingPage } from './Landing/LandingPage';
export { default as LandingHero } from './Landing/LandingHero';
export { default as SectionStack } from './Landing/SectionStack';
export { default as SectionHeading } from './Landing/SectionHeading';
export { default as AvatarItem } from './Landing/AvatarItem';
export { default as SectionPhoto } from './Landing/SectionPhoto';
export { default as SectionPhotoAvatar } from './Landing/SectionPhotoAvatar';
export { default as IconCards } from './Landing/IconCards';
export { default as PromoCards } from './Landing/PromoCards';
// The promotional cards' 2:1 picture frame, for a host card that shows the same photographs (the app's role cards).
export { CARD_MEDIA_ASPECT_RATIO } from './Landing/landingLayout';
export { default as IconList } from './Landing/IconList';
export { default as ImageCards } from './Landing/ImageCards';
export { default as StepList } from './Landing/StepList';
export { default as FaqAccordion } from './Landing/FaqAccordion';
export { default as ClosingInvitation } from './Landing/ClosingInvitation';
// The page frame a host's own screens share with the landing pages (a form's single column: `<Body><Body
// width="form">`): the window's MD3 margins and the approved body and form widths, from Layout.
export { default as Body } from './Layout/Body';
// The product's Material 3 theme on the official Paper: hosts pass `appTheme` to `PaperProvider` and read it with
// `useAppTheme()`.
export { appDarkTheme, appTheme, useAppTheme } from './Theme/appTheme';
// A Paper card's photo with its blurred placeholder while it loads (in place of `Card.Cover`).
export { default as CardCoverImage, CARD_COVER_ASPECT_RATIO } from './CardCoverImage/CardCoverImage';
export { default as MediaCard, MEDIA_ASPECT_RATIO } from './MediaCard/MediaCard';
export { default as SectionCard } from './SectionCard/SectionCard';
export { default as KeyValueList } from './KeyValueList/KeyValueList';
export { default as ListRow } from './ListRow/ListRow';
// The divider between two rows of a list that needs one (MD3: uncontained or complex lists), inset as its items are.
export { default as ListDivider } from './ListRow/ListDivider';
export { default as ChipRow } from './ChipRow/ChipRow';
export { iconSlot, nodeSlot } from './ListRow/listSlots';
export { selectedRowProps } from './ListRow/selectedRow';
export { default as MutedText } from './MutedText/MutedText';
export { default as LinearProgress } from './LinearProgress/LinearProgress';
export { EmptyState, LoadingState, ErrorState, LoadMoreFooter } from './States/States';
export { default as DataTableView, SORT_DIRECTION, SORT_MODE, sortRows, nextSort } from './DataTableView/DataTableView';
export { default as DataTableList } from './DataTableView/DataTableList';
export { default as CodeBlock, codeText } from './CodeBlock/CodeBlock';
export { default as NoteField } from './NoteField/NoteField';
export { default as CheckboxListField } from './CheckboxListField/CheckboxListField';
export { default as FilterChips } from './FilterChips/FilterChips';
export { default as StatusBanner } from './StatusBanner/StatusBanner';
// A filter chip whose single choice opens in a menu (the partner directory's filters, 2026-10-09).
export { default as MenuFilterChip } from './MenuFilterChip/MenuFilterChip';
export {
    ChangedHelperText,
    FieldErrorText,
    FieldErrorList,
    FieldSupportingText,
    FormFieldRefsContext,
} from './Form/FormField';
export { useNow } from './useNow';
export { valueText, EMPTY_VALUE } from './valueText';
export { matchesSearch } from './matchesSearch';
export {
    DATE_PATTERN,
    DATE_TIME_PATTERN,
    formatCalendarDate,
    formatDateInput,
    parseCalendarDate,
    parseDateInput,
    isBlankDay,
    parseDay,
} from './DateInput';

export { default as TipsFilter } from './TipsFilter/TipsFilter';
export { default as CheckoutSummary } from './CheckoutSummary/CheckoutSummary';
export { default as StoreHeader } from './StoreHeader/StoreHeader';

export { default as MenuScheduleForm } from './MenuScheduleForm/MenuScheduleForm';
export { DAYS_OF_WEEK, hasInvalidRanges, invalidRanges, isValidTime } from './MenuScheduleForm/utils';

export { default as MapboxGLWrapper } from './MapboxGLWrapper';
export { default as GorhomBottomSheetWrapper } from './GorhomBottomSheetWrapper';
export {
    LOCATION_LIST_ITEM,
    LOCATION_LIST_ITEM_MAPPING,
    interpunctLocationListItemDescription,
    LocationListItem,
} from './LocationListItem/LocationListItem';

export {
    checkAndAskForPermission,
    gpsLocation,
    grantedGpsLocation,
    isLocationRefused,
    LOCATE_FAILURE,
    locateDevice,
    LocationRefusedBanner,
    useLocationRefused,
    RecentLocations,
    DriverInstructionForm,
    Autocomplete,
} from './Geoposition';
