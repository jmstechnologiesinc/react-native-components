const { MATERIAL_ICONS } = require('@jmstechnologiesinc/commons');
const { Button } = require('react-native-paper');
const { appTheme } = require('../Theme/appTheme');

const ButtonWrapper = ({ title, isDisabled, style, onPress }) => (
    <Button disabled={isDisabled} icon={MATERIAL_ICONS.increment} onPress={onPress} style={[styles, style]}>
        {title}
    </Button>
);

const styles = {
    flexDirection: 'row',
    marginLeft: appTheme.spacing.x4,
};

export default ButtonWrapper;
