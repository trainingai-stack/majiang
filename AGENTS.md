# Project Agent Notes

## Hard Rules
- 不许启动应用。
- Next 项目不许自己 build。
- Mikro 迁移时，必须使用 `--only` 指定迁移文件。

## Theme Palette
后续修改小程序 UI 时，默认沿用这套主题，不要引入紫蓝渐变、后台报表式冷色块或高饱和杂色。

| Token | Color | Usage |
| --- | --- | --- |
| `brand-ink` | `#003030` | 主按钮、核心文字强调、选中边框 |
| `brand-teal` | `#60909c` | 次级文字、说明文字 |
| `brand-yellow` | `#f0f0a8` | 重点 badge、实名状态、温和提示 |
| `brand-yellow-soft` | `#f9f9d6` | 未实名等弱提示 badge 背景 |
| `mint-surface` | `#f0fcfc` | 选中卡片、轻量信息面 |
| `mint-border` | `#cce4e4` | 轻边框 |
| `soft-border` | `#e4f0f0` | 分割线、弱边框 |
| `app-bg` | `#f5f5f5` | 页面背景 |
| `panel-bg` | `#fcfcfc` | 内容面板背景 |
| `text-main` | `#181818` | 主文字 |

## UI Conventions
- 实名状态必须用 badge 展示。
- `已实名` 使用 `brand-yellow` 实心底、`text-main` 文字。
- `未实名` 使用 `brand-yellow-soft` 浅黄底、`brand-yellow` 边框、`text-main` 文字。
- 主 tab 和核心业务页面要按移动 App 的信息密度设计，不要做成后台统计报表。
- 组局是免费能力；只有预约棋牌室房间才进入支付流程。

## Square And Matching Scope
- 广场首页、推荐列表、匹配入口默认以用户设置的区为范围，不做跨城市或大范围推荐。
- 用户可以在广场首页临时更换区，切换后推荐列表必须立即按新区筛选。
- 半径推荐只能由用户主动切换到附近模式，并基于定位坐标和用户选择的半径。
- 区内模式默认使用用户资料中的地区；用户在广场主动改过区域后，广场可优先使用这次改动；都没有时再使用本地缓存或默认地区。
