declare namespace _default {
    let pages: string[];
    namespace window {
        let backgroundTextStyle: string;
        let navigationBarBackgroundColor: string;
        let navigationBarTitleText: string;
        let navigationBarTextStyle: string;
    }
    let permission: {
        'scope.userLocation': {
            desc: string;
        };
    };
    let requiredPrivateInfos: string[];
    namespace tabBar {
        let color: string;
        let selectedColor: string;
        let backgroundColor: string;
        let borderStyle: string;
        let list: {
            pagePath: string;
            text: string;
            iconPath: string;
            selectedIconPath: string;
        }[];
    }
}
export default _default;
//# sourceMappingURL=app.config.d.ts.map