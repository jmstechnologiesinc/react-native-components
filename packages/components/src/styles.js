import { appTheme } from './Theme/appTheme';

const styles = {
    fba: {
        marginTop: appTheme.spacing.x2,
        marginHorizontal: appTheme.spacing.x4,
    },
    button: {
        marginTop: appTheme.spacing.x1,
        marginHorizontal: appTheme.spacing.x4,
    },
    buttonWithInset: {
        marginBottom: appTheme.spacing.x2,
    },
    activeItem: {
        backgroundColor: '#f0f0f0',
        elevation: 5,
        shadowOpacity: 0.3,
        shadowRadius: 4,
        shadowOffset: { height: 2, width: 2 },
    },
};

export default styles;
