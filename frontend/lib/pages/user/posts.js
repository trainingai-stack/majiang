"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = UserPostsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const types_1 = require("../../types");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const posts_module_scss_1 = require("./posts.module.scss");
const scopeOptions = [
    { value: 'public', label: '广场' },
    { value: 'friends', label: '牌友' },
    { value: 'mine', label: '我的' }
];
const visibilityOptions = [
    { value: 'PUBLIC', label: '公开' },
    { value: 'FRIENDS', label: '牌友可见' },
    { value: 'PRIVATE', label: '仅自己' }
];
function UserPostsPage() {
    var _a;
    const router = (0, taro_1.useRouter)();
    const [scope, setScope] = (0, react_1.useState)('public');
    const [posts, setPosts] = (0, react_1.useState)([]);
    const [finishedGames, setFinishedGames] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [publishing, setPublishing] = (0, react_1.useState)(false);
    const [content, setContent] = (0, react_1.useState)('');
    const [imageInput, setImageInput] = (0, react_1.useState)('');
    const [visibilityIndex, setVisibilityIndex] = (0, react_1.useState)(0);
    const [gameIndex, setGameIndex] = (0, react_1.useState)(0);
    const [commentInputs, setCommentInputs] = (0, react_1.useState)({});
    const gameOptions = (0, react_1.useMemo)(() => [
        { id: '', title: '不分享战绩' },
        ...finishedGames.map(game => ({ id: game.id, title: game.title }))
    ], [finishedGames]);
    (0, taro_1.useDidShow)(() => {
        fetchPosts(scope);
        fetchFinishedGames();
    });
    const fetchPosts = async (nextScope = scope) => {
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/posts/feed', {
                scope: nextScope,
                page: 1,
                limit: 30
            });
            setPosts(res.posts || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const fetchFinishedGames = async () => {
        try {
            const res = await request_1.default.get('/api/users/games', {
                status: types_1.GameStatus.FINISHED,
                page: 1,
                limit: 50
            }, { showError: false });
            const games = res.games || [];
            setFinishedGames(games);
            if (router.params.gameId) {
                const index = games.findIndex(game => game.id === router.params.gameId);
                if (index >= 0) {
                    setGameIndex(index + 1);
                }
            }
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleScopeChange = (nextScope) => {
        setScope(nextScope);
        fetchPosts(nextScope);
    };
    const handlePublish = async () => {
        var _a;
        const images = imageInput
            .split(/[\n,，]/)
            .map(item => item.trim())
            .filter(Boolean)
            .slice(0, 9);
        const selectedGameId = (_a = gameOptions[gameIndex]) === null || _a === void 0 ? void 0 : _a.id;
        if (!content.trim() && images.length === 0 && !selectedGameId) {
            taro_1.default.showToast({ title: '请输入动态内容', icon: 'none' });
            return;
        }
        try {
            setPublishing(true);
            await request_1.default.post('/api/posts', {
                content: content.trim(),
                images,
                visibility: visibilityOptions[visibilityIndex].value,
                gameId: selectedGameId || undefined
            });
            setContent('');
            setImageInput('');
            setGameIndex(0);
            taro_1.default.showToast({ title: '发布成功', icon: 'success' });
            fetchPosts(scope);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setPublishing(false);
        }
    };
    const handleToggleLike = async (post) => {
        try {
            const updated = post.isLiked
                ? await request_1.default.delete(`/api/posts/${post.id}/like`)
                : await request_1.default.post(`/api/posts/${post.id}/like`);
            setPosts(prev => prev.map(item => item.id === post.id ? updated : item));
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleComment = async (postId) => {
        const value = (commentInputs[postId] || '').trim();
        if (!value) {
            taro_1.default.showToast({ title: '请输入评论', icon: 'none' });
            return;
        }
        try {
            await request_1.default.post(`/api/posts/${postId}/comments`, { content: value });
            setCommentInputs(prev => (Object.assign(Object.assign({}, prev), { [postId]: '' })));
            fetchPosts(scope);
        }
        catch (error) {
            console.error(error);
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['posts-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default['scope-tabs'], children: scopeOptions.map(option => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${posts_module_scss_1.default['scope-tab']} ${scope === option.value ? posts_module_scss_1.default.active : ''}`, onClick: () => handleScopeChange(option.value), children: option.label }, option.value))) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['publish-panel'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['publish-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: visibilityOptions, rangeKey: 'label', value: visibilityIndex, onChange: event => setVisibilityIndex(Number(event.detail.value)), children: (0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default['select-pill'], children: visibilityOptions[visibilityIndex].label }) }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: gameOptions, rangeKey: 'title', value: gameIndex, onChange: event => setGameIndex(Number(event.detail.value)), children: (0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default['select-pill'], children: ((_a = gameOptions[gameIndex]) === null || _a === void 0 ? void 0 : _a.title) || '不分享战绩' }) })] }), (0, jsx_runtime_1.jsx)(components_1.Textarea, { className: posts_module_scss_1.default['publish-input'], maxlength: 2000, placeholder: '\u804A\u804A\u4ECA\u5929\u7684\u724C\u5C40\u3001\u642D\u5B50\u4F53\u9A8C\u6216\u7EA6\u5C40\u60F3\u6CD5', value: content, onInput: event => setContent(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: posts_module_scss_1.default['image-input'], placeholder: '\u56FE\u7247 URL\uFF0C\u591A\u4E2A\u7528\u9017\u53F7\u5206\u9694', value: imageInput, onInput: event => setImageInput(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: posts_module_scss_1.default['publish-btn'], loading: publishing, disabled: publishing, onClick: handlePublish, children: "\u53D1\u5E03\u52A8\u6001" })] }), loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : posts.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default['empty-state'], children: "\u6682\u65E0\u52A8\u6001" })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default['post-list'], children: posts.map(post => {
                    var _a, _b, _c;
                    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['post-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['post-header'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default.avatar, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_b = (_a = post.author) === null || _a === void 0 ? void 0 : _a.nickname) === null || _b === void 0 ? void 0 : _b.charAt(0)) || '?' }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['post-author'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: posts_module_scss_1.default['author-name'], children: ((_c = post.author) === null || _c === void 0 ? void 0 : _c.nickname) || '麻友' }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: posts_module_scss_1.default['post-time'], children: [(0, format_1.formatRelativeTime)(post.createdAt), " \u00B7 ", visibilityText(post.visibility)] })] })] }), !!post.content && (0, jsx_runtime_1.jsx)(components_1.Text, { className: posts_module_scss_1.default['post-content'], children: post.content }), post.images.length > 0 && ((0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default['image-grid'], children: post.images.map(url => ((0, jsx_runtime_1.jsx)(components_1.Image, { className: posts_module_scss_1.default['post-image'], src: url, mode: 'aspectFill' }, url))) })), post.scoreSummary && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['score-card'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: posts_module_scss_1.default['score-title'], children: post.scoreSummary.title }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: posts_module_scss_1.default['score-meta'], children: [(0, format_1.getGameTypeText)(post.scoreSummary.gameType), " \u00B7 \u6218\u7EE9\u5206\u4EAB"] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default['score-players'], children: post.scoreSummary.players.slice(0, 4).map(player => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['score-player'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: posts_module_scss_1.default['score-name'], children: player.nickname || '麻友' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${posts_module_scss_1.default['score-value']} ${player.isWinner ? posts_module_scss_1.default.winner : ''}`, children: player.score === null || player.score === undefined ? '--' : player.score })] }, player.userId))) })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['post-actions'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: `${posts_module_scss_1.default['action-link']} ${post.isLiked ? posts_module_scss_1.default.active : ''}`, onClick: () => handleToggleLike(post), children: [post.isLiked ? '已赞' : '点赞', " ", post.likeCount] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: posts_module_scss_1.default['action-link'], children: ["\u8BC4\u8BBA ", post.commentCount] })] }), post.comments && post.comments.length > 0 && ((0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default.comments, children: post.comments.map(comment => {
                                    var _a;
                                    return ((0, jsx_runtime_1.jsxs)(components_1.Text, { className: posts_module_scss_1.default.comment, children: [((_a = comment.user) === null || _a === void 0 ? void 0 : _a.nickname) || '麻友', "\uFF1A", comment.content] }, comment.id));
                                }) })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: posts_module_scss_1.default['comment-box'], children: [(0, jsx_runtime_1.jsx)(components_1.Input, { className: posts_module_scss_1.default['comment-input'], placeholder: '\u5199\u8BC4\u8BBA', value: commentInputs[post.id] || '', onInput: event => setCommentInputs(prev => (Object.assign(Object.assign({}, prev), { [post.id]: event.detail.value }))) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: posts_module_scss_1.default['comment-btn'], onClick: () => handleComment(post.id), children: "\u53D1\u9001" })] })] }, post.id));
                }) }))] }));
}
function visibilityText(visibility) {
    const text = {
        PUBLIC: '公开',
        FRIENDS: '牌友可见',
        PRIVATE: '仅自己'
    };
    return text[visibility] || '公开';
}
//# sourceMappingURL=posts.js.map