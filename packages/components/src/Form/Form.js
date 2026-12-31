export { default as Fields } from './FormFields';
export { default as EmailPassword } from './FormEmailPassword';
export { default as PersonInfo } from './FormPersonInfo';
export { default as DriverInfo } from './FormDriverInfo';
export { default as BusinessInfo } from './FormBusinessInfo';
export { default as VehicleInfo } from './FormVehicleInfo';
export { default as PhoneNumber } from './FormPhoneNumber';
export { default as EmailOrPhoneSwitcher, LOGIN_OPTIONS } from './FormEmailOrPhoneSwitcher';
export { default as AccountPrompt } from './AccountPrompt';
// daxir-qa #391: «Tus datos» (the app's DriverDetailsScreen) types its dates as the sign-up's birth date does.
export { calendarDateText } from './utils';
export {
    default as VerificationCodeDialog,
    PHONE_NUMBER_VERIFICATION_CODE_LENGTH,
    VERIFICATION_CODE_STATUS,
    isValidPhoneNumberVerificationCode,
} from './VerificationCodeDialog';
