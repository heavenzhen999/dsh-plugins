# @heavenzhen999/dsh-prompt-hub

## 0.5.0

### Minor Changes

- [#37](https://github.com/heavenzhen999/dsh-plugins/pull/37) [`fa60179`](https://github.com/heavenzhen999/dsh-plugins/commit/fa60179ebb1e6cecf874a0fd95ffc8ce41caf4cb) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 调整网页端剪藏入口：不再绘制独立浮标，也不自持选区标记，改为将「存为提示词」动作注册到宿主引用选区胶囊的 `conversation.chat.selection-actions` 槽；删除四向锚点配置 `clipAnchorDirection`，保留桌面端右键剪藏入口与双端互斥边界，并同步配置、文案、测试与限制说明。

### Patch Changes

- [#37](https://github.com/heavenzhen999/dsh-plugins/pull/37) [`fa60179`](https://github.com/heavenzhen999/dsh-plugins/commit/fa60179ebb1e6cecf874a0fd95ffc8ce41caf4cb) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 修复词库浮层的定位与降级行为：浮层继续留在 `conversation.input.overlay`，改用宿主槽的 CSS 锚定与 `useAnchoredMaxHeight`，删除探针、`ResizeObserver`、portal 与「无降级面板」分支；浮层打开后始终渲染，输入卡片尺寸变化时重算高度上限，避免顶部越出视口。

## 0.4.0

### Minor Changes

- [#27](https://github.com/heavenzhen999/dsh-plugins/pull/27) [`2783885`](https://github.com/heavenzhen999/dsh-plugins/commit/27838850d61ecc2156c25add8675dcf65ff9f022) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 剪藏入口拆出独立开关 `clipButtonEnabled`；桌面端新增聊天文本右键剪藏入口，网页端剪藏浮标按 `clipAnchorDirection` 定位；三项配置在桌面端与网页端设置卡中均提供标签、说明与「恢复默认」。

## 0.3.0

### Minor Changes

- [#23](https://github.com/heavenzhen999/dsh-plugins/pull/23) [`ae8e3af`](https://github.com/heavenzhen999/dsh-plugins/commit/ae8e3af3034508e67fbc08efc58cd827106e41b2) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 兼容基线硬切到 DSH 0.4.0-rc 线（`>=0.4.0-rc.1 <0.5.0`；构建依赖 cordis 4.3.0 / schemastery 3.21.0 / cordis-plugin-loader 1.3.0），迁移 `dsh-llm/types` 类型声明、工作区环境主目录与会话计数、`remote:commands` / `uiSession:sessionStatus` 关联服务键；Node `^24.22.3 || >=26.13.1` 与 React 19.3.1 不变。

## 0.2.0

### Minor Changes

- [#21](https://github.com/heavenzhen999/dsh-plugins/pull/21) [`e4b0434`](https://github.com/heavenzhen999/dsh-plugins/commit/e4b0434f22446fb6fc9878b85e170c1d7057dc4f) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 兼容基线硬切到 DSH 0.3.0-rc.5（Node `^24.22.3 || >=26.13.1`、React 19.3.1），迁移客户端类型、槽位声明与宿主接口适配，移除已删除包引用与死槽位导出；同步修复 `pnpm smoke` 路径定位、React 19 用例与 `session-notification` 的 `uiSession.sessionStatus` 注入。

## 0.1.2

### Patch Changes

- [#12](https://github.com/heavenzhen999/dsh-plugins/pull/12) [`fde4b2b`](https://github.com/heavenzhen999/dsh-plugins/commit/fde4b2b097110b077907e4d6774dd43cb1a9456c) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 按真实插件界面重做 overview 截图。

- [#12](https://github.com/heavenzhen999/dsh-plugins/pull/12) [`e4949b1`](https://github.com/heavenzhen999/dsh-plugins/commit/e4949b1d3fdc6ed37aed7f7a60180420defeeb08) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 修复依赖漏洞与 CodeQL 告警：升级 vitest 并通过 overrides 固定已修补版本，将回溯正则改为线性扫描，预览服务仅返回通用错误信息。

## 0.1.1

### Patch Changes

- [#7](https://github.com/heavenzhen999/dsh-plugins/pull/7) [`c51d0b4`](https://github.com/heavenzhen999/dsh-plugins/commit/c51d0b48151b41b8eedf17d2243d2520194458d6) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - Node 运行要求提升至 `>=24.9.0`，移除对 Node 22 的支持；发布流程不再额外固定 npm 版本。

- [#7](https://github.com/heavenzhen999/dsh-plugins/pull/7) [`dfbafcc`](https://github.com/heavenzhen999/dsh-plugins/commit/dfbafcc5ebaeeedf594ea35869485bdf99d94fb8) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 共享 tsdown 构建配置迁移到 `deps.neverBundle` / `deps.alwaysBundle`，并关闭浏览器半区的 CJS 迁移提示，消除发布构建警告。

## 0.1.0

### Minor Changes

- [#1](https://github.com/heavenzhen999/dsh-plugins/pull/1) [`bd721d8`](https://github.com/heavenzhen999/dsh-plugins/commit/bd721d8b7ffebe068e588f3243856a57b1ecdfb3) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 首次发布：所有插件包从 0.0.0 升到 0.1.0。
