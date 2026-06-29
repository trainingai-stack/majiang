"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const auth_1 = require("./store/auth");
class App extends react_1.Component {
    componentDidMount() { }
    componentDidShow() { }
    componentDidHide() { }
    render() {
        return ((0, jsx_runtime_1.jsx)(auth_1.AuthProvider, { children: this.props.children }));
    }
}
exports.default = App;
//# sourceMappingURL=app.js.map