const { MATERIAL_ICONS } = require('@jmstechnologiesinc/commons');
const { Button } = require('react-native-paper');
const { appTheme } = require('../Theme/appTheme');
const { useListInsets } = require('../List/listInsets');
const { useInstantWait } = require('../useInstantWait');

// A list's own action under its rows: it starts where the rows' leading element does, the list's insets (Paper's 16
// outside a Body, none inside one, which owns the margin: `useListInsets`), never a margin of its own (owner,
// 2026-12-04). `isLoading` is its action on its way: Paper's wait in the button, which is disabled meanwhile
// (m3.material.io, Loading indicator › Placement; owner, 2026-12-06), drawn only past MD3's instant wait
// (`useInstantWait`; Loading indicator › Usage: «Instant (under 200ms) No indicator»). `touchableRef` is Paper's own.
const ButtonWrapper = ({ title, isDisabled, isLoading = false, style, onPress, touchableRef }) => {
    const { leading } = useListInsets();
    const isPastInstant = useInstantWait(isLoading);
    return (
        <Button
            disabled={isDisabled || isLoading}
            loading={isPastInstant}
            icon={MATERIAL_ICONS.increment}
            onPress={onPress}
            touchableRef={touchableRef}
            style={[styles, leading, style]}
        >
            {title}
        </Button>
    );
};

const styles = {
    flexDirection: 'row',
    marginLeft: appTheme.spacing.x4,
};

export default ButtonWrapper;
