---
VERDICT: APPROVED
TASK: 5.3
---

## 机械检查

- 改动文件：`git status --porcelain` 仅两个未跟踪文件——新增 `packages/dsh-open-in-editor/tests/client/menu/menu-service-integration.spec.tsx` 与 `task-back/impl-5.3.md`；`git diff` 为空，无已跟踪文件改动；未改 `tasks.md`、产品源码、配置、文档或旧 `visible-editors` 模块/测试（`src/client/menu/visible-editors.ts`、`tests/client/menu/visible-editors.spec.ts`、`src/host/routes/icons.ts`、分组元数据仍在，留待 6.1）。
- Tests：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，37 文件 / 671 用例通过；新增 `menu-service-integration.spec.tsx` 4 用例全过（独立执行该包全量，日志 `/tmp/review53-test.log`）。
- Typecheck：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- Repo gate：`node scripts/check-repo.mjs` → RC=0（22 段 / 9 包）。
- Format：`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0。
- TBD/TODO/FIXME/HACK/XXX grep：新增测试 0 命中（CLEAN）。
- Secrets grep：新增测试 0 命中（CLEAN）。
- Static checks：PASS。
- Boundary：WITHIN。仅新增测试文件；覆盖 `OpenInAppMenu`、`WorkspaceMenuContribution`、跨插件服务面与配置门控，落在 5.3 `_Boundary_` 内；未提前删除 6.1 范围资产，未提交。
- Boundary audit：CLEAN。无新隐藏依赖、无跨边界产品改动；测试经真实 `apply`/服务面/上下文菜单注册与共享 `editors-api` 缓存驱动。
- RED phase：N/A（纯集成测试补充，产品行为已由 4.x/5.1/5.2 落地，本次未改产品代码；实现者报告已如实说明首跑即通过）。

## 判断检查

1. 三处菜单真实性与同源（#7/#11）：新测试以同一 `stubFetch({ installed: LIST })` 驱动（1）直接渲染会话头 `OpenInAppMenu`、（2）经 `apply` 注册的 `contextMenus` 工作区贡献 `resolve`、（3）经 `OPEN_IN_EDITOR_MENU_SERVICE` 取到的复用菜单；三处行文本、行序、默认项选中态/主按钮标题、图标（`action.icon.key`/`src`、图标槽注册组件渲染出的 `<img src>`/`<svg path>`）均对照同一 `LIST` 断言，并断言三处合计仅 1 次 `/editors` 请求、无任何 `/icon/` 请求，证实共享最终列表缓存而非各自造数据。`expect(service).toEqual(header)` 直接比对两处视图快照。
2. 列表/顺序/多族与缺省回退（#8）：`LIST` 故意非名册顺序并同时含 zed/vscode/cursor/qoder 编辑器族与 ghostty/terminal/iterm 终端族；三处均按原序逐行断言，无分组/去重。`qoder`/`iterm` 的 `icon:null` 在会话头/复用菜单和图标槽渲染中均断言回落到 `iconOf(id).d` 线稿，默认变体叠加对勾（`svg[width="8"]`），动作图标在 `null` 时不带 `src`。
3. 默认项跨菜单同步与失败不改（#8/#9）：成功场景覆盖会话头成功 → 工作区下一次 `resolve` 与复用菜单更新、工作区成功 → 下一次 `resolve` 与会话头/复用菜单更新；断言旧默认恢复 regular、新默认转 default、主按钮标签/图标同步、`/editors` 仅 1 次、`open-editor` 2 次，并以 `Storage.prototype.getItem/setItem` spy 断言不读写本地存储（需求 2.6/2.7）。失败场景覆盖会话头失败保持菜单打开/行内错误/`onError`、工作区失败走 `notify` 既有文案、复用菜单仍指原默认项，缓存默认标记前后不变（需求 2.5/5.1）。
4. 配置门控（#8/#9）：集成用例切换同一 `apply` 产生的真实 `scope`：工作区开关关 → `activeWorkspaceContributions` 为空且动作面为空（含复制目录整块消失），会话头注入仍在；会话头关 → 工作区贡献与动作仍在；双关 → 两菜单注入/贡献均无、服务仍在、设置卡槽注入未回收且注册项存在；直接渲染 `OpenInEditorSettingsCard`（两项全关值）断言两个 `switch` 且 `aria-checked=false`，点击触发 `edit('showMenuItems', true)`；随后把两开关恢复为 true 断言两菜单重新出现（需求 4.1–4.5 的可访问与恢复语义）。
5. 既有断言与旧口径（#8/#10.5）：`open-in-app-menu.spec.tsx`、`workspace-menu-contribution.spec.ts`、`service-face.spec.tsx` 在 5.1/5.2 已改写为最终列表口径，本次未删减既有打开/复制目录/错误提示用例（复制行成功/失败/会话路径、打开请求体、502 行内错误与 `onError`、忙时去重等断言仍在且随全量套件通过）；残余的 `localStorage` spy 与 `showWorkspaceEditorRows` 残留键断言均为需求 2.7/4.2 的负向回归，不是对旧行为的依赖。旧 `visible-editors` 模块/测试与分组元数据按计划保留至 6.1，未被提前触碰。
6. requirements/design 一致性（#9/#10）：覆盖 1.1/1.2、2.1–2.7、3.1/3.2、4.3/4.4/4.6、5.1/5.2 的可观察面，与 design 的 OpenInAppMenu/WorkspaceMenuContribution/复用服务面/Settings/Integration Tests 结构一致，无静默替换选项。
7. 非阻塞备注（Suggestion/FYI）：会话头菜单用例直接渲染 `OpenInAppMenu`（而非经槽注册的 `OpenInAppMenuSeat` 组件）驱动列表断言；槽注册本身已由门控用例的注入/回收与既有 `client-index`/`open-in-app-menu-seat` 用例覆盖，不构成缺口。新文件未重复复制行点击路径，因其明确要求在既有菜单测试中保留语义且既有用例未被改弱。

## 结论

改动最小、严格位于测试边界内；新增集成测试真实驱动三处菜单与配置门控，与同一最终列表源一致，覆盖顺序/默认/内联与回落图标/成功跨菜单同步/失败不改/两开关独立与整块消失/设置卡可访问；无阻塞或需整改项，APPROVED。
