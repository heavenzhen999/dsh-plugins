# @heavenzhen999/dsh-open-in-editor

## 0.5.0

### Minor Changes

- [#25](https://github.com/heavenzhen999/dsh-plugins/pull/25) [`6a217a5`](https://github.com/heavenzhen999/dsh-plugins/commit/6a217a5699d284b15a31ddc90fe029c80558921c) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 菜单父项统一为「在应用中打开」并支持工作区菜单折叠；「复制目录」抽离为会话、会话头与工作区三个菜单目标的独立顶层行并由 `showCopyDirectory` 控制；新增 `editorPreferences` 配置与已安装软件设置表格，支持逐项显隐与上下排序。

## 0.4.0

### Minor Changes

- [#23](https://github.com/heavenzhen999/dsh-plugins/pull/23) [`ae8e3af`](https://github.com/heavenzhen999/dsh-plugins/commit/ae8e3af3034508e67fbc08efc58cd827106e41b2) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 兼容基线硬切到 DSH 0.4.0-rc 线（`>=0.4.0-rc.1 <0.5.0`；构建依赖 cordis 4.3.0 / schemastery 3.21.0 / cordis-plugin-loader 1.3.0），迁移 `dsh-llm/types` 类型声明、工作区环境主目录与会话计数、`remote:commands` / `uiSession:sessionStatus` 关联服务键；Node `^24.22.3 || >=26.13.1` 与 React 19.3.1 不变。

## 0.3.0

### Minor Changes

- [#21](https://github.com/heavenzhen999/dsh-plugins/pull/21) [`e4b0434`](https://github.com/heavenzhen999/dsh-plugins/commit/e4b0434f22446fb6fc9878b85e170c1d7057dc4f) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 兼容基线硬切到 DSH 0.3.0-rc.5（Node `^24.22.3 || >=26.13.1`、React 19.3.1），迁移客户端类型、槽位声明与宿主接口适配，移除已删除包引用与死槽位导出；同步修复 `pnpm smoke` 路径定位、React 19 用例与 `session-notification` 的 `uiSession.sessionStatus` 注入。

## 0.2.0

### Minor Changes

- [#18](https://github.com/heavenzhen999/dsh-plugins/pull/18) [`7c0a59b`](https://github.com/heavenzhen999/dsh-plugins/commit/7c0a59be5236aa2dab1e0ea268c220d06e73069f) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 会话菜单改用宿主上下文菜单贡献：在会话头「更多」菜单与会话行/标题菜单提供「打开方式」入口（已安装编辑器与「复制目录」），恢复官方 `open-in-app` 插件并移除停用补丁；设置项显示名改为「会话菜单打开方式」，同步共享契约、文档与测试。

## 0.1.3

### Patch Changes

- [#15](https://github.com/heavenzhen999/dsh-plugins/pull/15) [`1dc4a8c`](https://github.com/heavenzhen999/dsh-plugins/commit/1dc4a8c3e312e2ad4f898c137dd88b291f8a1424) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 修复工作区菜单打开行未注册：在 `contextMenus` 服务晚于本插件就绪时等待其出现后再挂载菜单贡献与图标槽。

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
