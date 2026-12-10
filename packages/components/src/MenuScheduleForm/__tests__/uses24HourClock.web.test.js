import uses24HourClock from '../uses24HourClock.web';

// The web's clock is its browser's language's (owner 2026-12-10): Spanish writes «p. m.», and a clock of 12 hours was
// taken for one of 24.
describe("the reader's clock on the web", () => {
    const { navigator } = global;
    afterEach(() => {
        global.navigator = navigator;
    });

    it.each([
        ['en-US', false],
        ['es-US', false],
        ['es-DO', false],
        ['es-ES', true],
        ['fr-FR', true],
    ])('in %s, of 24 hours: %s', (language, expected) => {
        global.navigator = { language };
        expect(uses24HourClock()).toBe(expected);
    });
});
