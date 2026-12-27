---
STATUS: APPROVED
TASK: 3.4
RC: 0
EVIDENCE: task-back/review-3.4.md
---

## 变更摘要
- 真实 diff 仅两个测试文件（`tests/client/client-index.spec.ts` +107/-4、`tests/client/components/menu/workspace-menu-contribution.spec.ts` +12）；`src/` 无改动，未改 `tasks.md`，无提交。
- 组合根：假 `contextMenus` 增加重复 id 抛错与活动 id 集合；新增开关连续切换/无关设置变化重挂不抛错且活动贡献恒与双开关一致；新增全量 effect 清理、重复清理不抛、清理后设置变化不再重挂用例。
- 降级用例带 `// degrade: open-in-editor-context-menus` 标记并紧贴 `it`：服务缺失时 `apply` 不抛、不注册贡献与图标槽、`document.body` 空，设置卡/自建菜单槽/服务出口照常。
- 贡献测试补「打开成功后重解析默认项切换、旧默认项恢复普通图标」用例；可见行顺序/默认态、复制目录、开/复制成功与失败反馈、探测失败仅剩复制行、locale 重解析、取消信号、在飞重复执行保护与注销幂等均由既有用例覆盖并通过。
- 独立复跑：typecheck RC=0；全包 test RC=0（34 files / 591 passed）；改动文件 oxfmt/oxlint RC=0；`check-repo slots/shared` RC=0。
- `check-repo degrade` RC=1，唯一命中为 `index.ts:157` 服务读取口未登记（能力键 `open-in-editor-context-menus`），属任务 6.1 的 DegradeRegistry 登记数据行，非 3.4 范围。
- 无 TBD/TODO/FIXME/HACK/XXX 与密钥；改动位于 `OpenEditorWorkspaceContribution, OpenEditorIconRegister, PluginWiring` 边界内；RED 证据见 `task-back/impl-3.4.log`。
- model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供。

## 证据明细
- `git status --porcelain` / `git diff HEAD --stat`：仅 `.kiro/steering/roadmap.md`（既有未提交改动，非本任务）与上述 2 个测试文件；`git diff HEAD -- packages/dsh-open-in-editor/src` 为空。
- 任务验收逐条映射（需求 → 测试）：
  - 1.1 行顺序/去重/末尾复制行/zh-en 文案：`workspace-menu-contribution.spec.ts:244`、`:350`。
  - 1.2 默认项计算与默认态：`:271`、`:280`、`:399`（新增）。
  - 1.3 打开并记忆：`:385`、`:399`。
  - 1.4 打开失败经 notify、正常结束、不写记忆：`:411`、`:421`。
  - 1.5 复制目录写绝对路径：`:476`。
  - 1.6 复制失败 failureLabel + 拒绝：`:484`、`:494`。
  - 1.7 探测失败/空表仅剩复制行：`:294`、`:302`、`:505`。
  - 1.8 行图标 key 与图标槽注册/回落：`:244`、`:257`；`context-menu-register.spec.ts` 全 key 注册与渲染；`context-menu-icons.spec.tsx` 图像失败回落。
  - 2.1 任一开关关不注册：`client-index.spec.ts:457`、`:527`；2.2 重开重挂：`:457`、`:527`；2.3 缺服务 fail-open：`:513`、`:582`、`:601`；2.4 卸载/关闭摘除且无残留：`:553`、`:482`、`:457`。
  - 6.5 测试以 fake `contextMenus` 验证注册/解析/动作，无 DOM 注入夹具；新增 jsdom 仅用于断言 `document.body` 为空。
  - 8.3 本包类型检查与测试 RC=0。
- 降级标记校验：`docs/standards/2-common-能力降级.md:19` 要求标记紧贴用例之上；`client-index.spec.ts:600` 位于 `describe` 与 `it:601` 之间，符合登记后 `check-repo degrade` 的子串与覆盖判定（`check-repo.mjs:4648`）。
- 本轮独立命令与结果：
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
  - `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，34 files / 591 tests passed。
  - `pnpm exec oxfmt --check`（2 改动文件）→ RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（2 改动文件）→ RC=0。
  - `node scripts/check-repo.mjs slots` → RC=0；`shared` → RC=0；`degrade` → RC=1，唯一命中 `packages/dsh-open-in-editor/src/client/index.ts:157` 读取口未登记（6.1 承接）。
- 实现者证据核对：`task-back/impl-3.4.log` 存在（10528 B），末尾记录 test 34/591 passed、slots/shared、oxfmt/oxlint RC=0，与 `impl-3.4.md` 首段 `RC: 0` 一致；日志首段记录 RED 变异（移除 `disposeContribution?.()`）RC=1、3 failed / 17 passed，恢复后源码 diff 为空，RED 证据相关且有效。
- 机械检查：改动两文件 `TBD|TODO|FIXME|HACK|XXX` 零命中；密钥/凭据模式零命中；改动文件全部位于任务边界内，无隐藏跨边界依赖。
- 非阻塞备注：`ctx.locale → localeSourceOf → contribution.observe` 的组合根透传仅在收件层接口级覆盖（`workspace-menu-contribution.spec.ts:350`），`client-index.spec.ts` 的 fake locale 无 `getSnapshot`，未直接断言该透传；不影响 1.1–1.8 / 2.1–2.4 断言完备性。
