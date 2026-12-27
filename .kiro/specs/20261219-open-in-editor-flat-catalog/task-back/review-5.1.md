---
VERDICT: APPROVED
TASK: 5.1
---

## 机械检查

- 测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，36 文件 / 666 用例全过（日志 `/tmp/review-51-test.log`）。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 仓库门禁：`node scripts/check-repo.mjs` → RC=0。
- 格式：`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0（93 文件）。
- 占位标记：改动 5 文件 grep `TBD|TODO|FIXME|HACK|XXX` → 0 命中。
- 密钥：改动源码 grep 密钥/凭据词 → 0 命中。
- 边界：`git diff --name-only` 仅 5 个允许文件（`src/client/index.ts`、`src/client/menu/open-in-app-menu.tsx` 及 3 个对应测试）；`workspace-menu-contribution.ts` 与其测试、`visible-editors.ts`、旧分组元数据、旧图标路由与 `iconUrl` 辅助均未改动；未改服务端/配置/文档/`tasks.md`，未提交。
- RED 证据：`task-back/impl-5.1.log` 首段含实现前测试输出（3 文件失败、26 失败用例，含列表重排、忽略 `default`、仍用 `iconUrl`、仍读写 `localStorage`、`createOpenInEditorMenuFace.length` 等关键失败），与报告一致。

## 判断检查

- 真实性：`open-in-app-menu.tsx` 直接从 `listInstalledEditors` 结果渲染 `list.map` 全部条目，`currentEntry = list.find(e => e.default)`，无占位或桩路径。
- 验收覆盖：
  - 行集合与顺序：直接消费最终列表，无 `resolveVisibleEditors`/分组/去重/名册重排；保留空态与复制目录行规则。
  - 默认项：取 `default:true` 条目；无默认标记时 `currentApp` 为 undefined → 主按钮 `disabled`，下拉仍可展开（既有禁用规则一致），不回退首项。
  - 内联图标：行与主按钮均传 `entry.icon` 给 `EditorIcon`，`icon:null` 或加载失败回落线稿；无独立图标请求。
  - 成功/失败：成功用 `openEditor` 返回值 `setInstalled(updated)` 刷新默认标记并关菜单；失败（reject）保持菜单打开、设置行内错误与 `triggerError`、`onError` 一次，不改 `installed`。
  - 本地记忆移除：源码不再 import/调用 `visible-editors` 或 `localStorage`；测试用 spy 断言 `getItem`/`setItem` 均未被调用。
  - 客户端注册：`index.ts` 服务出口改传 `ctx.locale`；设置卡与 `provide` 在 `scope === undefined` 早退前注册；头部槽仅受 `readShowMenuItems` 控制、工作区整块贡献仅受 `readWorkspaceMenuConfig(scope).enabled` 控制，且各自在开关值不变时不重挂；两开关独立由测试覆盖。
  - 复用服务面：`createOpenInEditorMenuFace(locale)` 单参、无 `editorRows` props 与设置订阅；`OpenInAppMenuProps` 仍为契约四字段 + 内部 `t`，类型级断言冻结；服务面与会话头菜单共享同一列表/默认/图标，由 `service-face.spec.tsx` 逐项断言。
- design 一致性：实现结构、职责归属与 `design.md`「OpenInAppMenu / WorkspaceMenuContribution / 复用服务面」「Client Menus & Settings」「Testing Strategy」一致，无静默替换。
- 边界审计：改动严格收在 `OpenInAppMenu, 客户端菜单注册集成` 面内；未越界消费 5.2/6.1 资产，无新隐藏耦合或跨边界依赖。
- 测试质量：断言均落到可观察行为（DOM 行文本/顺序/选中态/图标 `src`/请求记录/禁用态/门控注册次数），破坏实现会导致失败；覆盖成功与失败路径，保留既有错误与禁用语义。
- 错误处理：失败路径未静默吞掉，行内错误文案与 `onError` 保留；`openEditor` 返回 `null`（无缓存）时仅关闭菜单不刷新状态，属数据层既有契约且菜单有行可点时缓存必然存在，不构成缺陷。

## 发现

无阻塞或需整改项。

## 结论

APPROVED。
