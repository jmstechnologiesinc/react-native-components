import { FOOTER_TONES, footerButtons } from '../PaneFooter';

const action = (key, extra) => ({ key, label: key, onPress: jest.fn(), ...extra });

// MD3 has no destructive role: an adverse action keeps its mode's colours (owner, 2026-12-14).
describe('footerButtons', () => {
    it('contains the last safe action and draws a danger one outlined, in no colour of its own', () => {
        const [reject, approve] = footerButtons([action('reject', { tone: FOOTER_TONES.danger }), action('approve')]);
        expect(approve.mode).toBe('contained');
        expect(reject.mode).toBe('outlined');
        expect(reject).not.toHaveProperty('textColor');
        expect(reject).not.toHaveProperty('theme');
    });

    it('never makes an action marked primary: false the contained default (owner, 2026-12-14)', () => {
        const buttons = footerButtons([action('next', { primary: false }), action('release', { primary: false })]);
        expect(buttons.map((button) => button.mode)).toEqual(['outlined', 'outlined']);
        const [, decide] = footerButtons([action('release', { primary: false }), action('approve')]);
        expect(decide.mode).toBe('contained');
    });

    it('draws a danger action flagged primary contained, in the contained button colours', () => {
        const [deactivate] = footerButtons([action('deactivate', { tone: FOOTER_TONES.danger, primary: true })]);
        expect(deactivate.mode).toBe('contained');
        expect(deactivate).not.toHaveProperty('theme');
    });
});
