/**
 * Whether the reader's clock is of 24 hours, on the web: the browser's language's. react-native-localize looks there for
 * «AM» or «PM» in a written hour, which Spanish writes «p. m.», so it took every Spanish clock for one of 24 hours.
 */
const uses24HourClock = () =>
    !new Intl.DateTimeFormat(navigator.language, { hour: 'numeric' }).resolvedOptions().hour12;

export default uses24HourClock;
