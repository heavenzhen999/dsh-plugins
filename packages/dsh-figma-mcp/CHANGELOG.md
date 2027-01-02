# @heavenzhen999/dsh-figma-mcp

## 0.3.2

### Patch Changes

- [#37](https://github.com/heavenzhen999/dsh-plugins/pull/37) [`fa60179`](https://github.com/heavenzhen999/dsh-plugins/commit/fa60179ebb1e6cecf874a0fd95ffc8ce41caf4cb) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - Figma 配置卡的启用字段说明改为跟随当前草稿切换：草稿为关闭时直接说明工具未注册给模型的后果以及重新启用的恢复动作，并同步中英字典与测试。

## 0.3.1

### Patch Changes

- [#26](https://github.com/heavenzhen999/dsh-plugins/pull/26) [`f27653b`](https://github.com/heavenzhen999/dsh-plugins/commit/f27653b677ba136b83d4e796f05478e577f93db9) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 配置页配置节统一收敛为共享卡片容器与卡内「配置」标题，标签在卡内首项之前、保存按钮落卡内底部；成本面板刷新区与动作行之间只保留一条顶层分隔线，Open Design 两个配置段之间补一条顶层分隔线，Figma 验证段顶边补同值分隔线。

- [#26](https://github.com/heavenzhen999/dsh-plugins/pull/26) [`f27653b`](https://github.com/heavenzhen999/dsh-plugins/commit/f27653b677ba136b83d4e796f05478e577f93db9) Thanks [@heavenzhen999](https://github.com/heavenzhen999)! - 移除 Figma MCP 配置节内的「使用前置」提示块，连接失败文案改为具体可执行的排查提示；README 补充使用前置说明与 Figwright 发布页下载链接；同步中英词典、配置字段与测试。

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
