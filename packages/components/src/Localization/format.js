import { currentLocale } from './Localization';

// ADR-0017 §6.2 — «Formato local con `Intl`».
//
// §2.2: «no usa `Intl` en ningún sitio: las fechas van por `toLocaleString()`
// con el locale del dispositivo, no el de la app». Those are two different
// locales and the gap is visible: a user whose phone is in English and whose
// app is in Spanish was reading Spanish prose with English dates. `Intl` is in
// Hermes on RN 0.75+, so this needs no library — only the app's locale, which
// the active twin reports (`currentLocale`). Reading `i18n-js` here made the
// web always format in `en`: on the web that library is never configured.
//
// Every formatter answers `null` for an absent or unparseable instant instead
// of «Invalid Date», because a screen can render nothing but cannot render a
// lie.

const asDate = (value) => {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

// The locale dates, times and amounts are written in: the app's own when it names a country, else its language with
// the market's. A language alone takes its first country's conventions, Spanish those of Spain («16,00 US$», «18:42»).
const MARKET_COUNTRY = 'US';
const formatLocale = () => {
    const locale = currentLocale();
    return locale.includes('-') ? locale : `${locale}-${MARKET_COUNTRY}`;
};

/** Date and time in the app's language and the market's format — the replacement for `toLocaleString()`. */
export const formatDateTime = (value, options = { dateStyle: 'medium', timeStyle: 'short' }) => {
    const date = asDate(value);
    return date ? new Intl.DateTimeFormat(formatLocale(), options).format(date) : null;
};

/** Just the clock time: «6:42 p. m.» / «6:42 PM». What an ETA reads as. */
export const formatTime = (value) => formatDateTime(value, { timeStyle: 'short' });

/**
 * Whether `value` is a dinero snapshot: v1's `{ amount, currency, precision }` or v2's
 * `{ amount, currency: { code }, scale }`, the shapes an order's money is stored in.
 */
export const isMoney = (value) =>
    Boolean(value) &&
    typeof value === 'object' &&
    Number.isInteger(value.amount) &&
    (typeof value.currency === 'string' || (Boolean(value.currency) && typeof value.currency.code === 'string'));

/**
 * A dinero snapshot in the app's language and the market's format: «$16.00», or `null` when `value` is not one. The
 * same rule the notification platform renders the narration's money with (fleet-management
 * notification-platform/bridge/render.js `formatLocaleOf`), so a sentence reads alike on the screen and in its
 * notification.
 */
export const formatMoney = (value) => {
    if (!isMoney(value)) return null;
    const currency = typeof value.currency === 'string' ? value.currency : value.currency.code;
    const exponent = Number.isInteger(value.precision)
        ? value.precision
        : Number.isInteger(value.scale)
        ? value.scale
        : 2;
    const units = value.amount / 10 ** exponent;
    try {
        return new Intl.NumberFormat(formatLocale(),{ style: 'currency', currency }).format(units);
    } catch (error) {
        return `${units.toFixed(exponent)} ${currency}`;
    }
};

/**
 * «en 8 min» / «in 8 min», from an absolute instant.
 *
 * The narration ships ETAs as instants and never as minutes, precisely so the
 * countdown is computed against the reader's clock at the moment it is drawn
 * (`describeOrder`: «A package that computed minutes would freeze them at the
 * moment it was called»). This is the other end of that contract.
 */
export const formatRelativeTime = (value, now = Date.now()) => {
    const date = asDate(value);
    if (!date) return null;

    const seconds = Math.round((date.getTime() - now) / 1000);
    const formatter = new Intl.RelativeTimeFormat(formatLocale(),{ numeric: 'auto', style: 'short' });
    const absolute = Math.abs(seconds);

    if (absolute < 60) return formatter.format(seconds, 'second');
    if (absolute < 3600) return formatter.format(Math.round(seconds / 60), 'minute');
    if (absolute < 86400) return formatter.format(Math.round(seconds / 3600), 'hour');
    return formatter.format(Math.round(seconds / 86400), 'day');
};
