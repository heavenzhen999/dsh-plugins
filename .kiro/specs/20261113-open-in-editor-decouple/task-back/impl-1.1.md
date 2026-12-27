---
STATUS: DONE
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.log
---

## 变更摘要

- 新建 `src/shared/editor-catalog.ts`：纯常量 + 类型，零 IO、无文案、无图形，两半区共用。
- `EDITOR_ORDER` 冻结 35 项（前 34 = 官方顺序一字不动，第 35 = `qoder` 恒末位）。
- `EDITOR_SPECS` 每项含 `id` / `candidates` / `args`（均含 `{path}`）；`vscode` 唯一带 `replacedByQoder`。
- 具名常量：`PATH_TOKEN`、`QODER_ID`、`VSCODE_ID`、`CURSOR_ID`、`TERMINAL_ROW_ID`、`TERMINAL_FAMILY`（8 项冻结）。
- 本轮整改：`EDITOR_SPECS` 改 null-prototype 表、`qoder` macOS 候选改绝对路径、`filemanager` 收回单名、`xcode` 补 Beta bundle、单测补 3 条不变量断言。
- 新建 `tests/shared/editor-catalog.spec.ts`，13 项断言全部为真断言（逐条做过删实现即红的验证）。
- 全包 501 项通过（RC=0），typecheck RC=0，oxlint RC=0，oxfmt --check RC=0。
- 未改动其它任何文件（config.ts / protocol.ts / host / client / tasks.md 均未触碰）。

## 证据明细

- 全量测试：`pnpm -C packages/dsh-open-in-editor test` → RC=0，`Test Files 29 passed (29)` / `Tests 501 passed (501)`；`tests/shared/editor-catalog.spec.ts` 13 项。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（`tsc --noEmit` 无输出）。
- 静态检查：`oxlint`（包级，两个新文件）RC=0；`oxfmt --check` 两个新文件 RC=0。
- 纯度：`src/shared/editor-catalog.ts` 零 import / 零 require / 零 `node:` / 零 IO API；剥注释后 CJK 字符数 = 0；`TODO|FIXME|HACK|XXX` 0 命中。
- 真断言验证（改坏实现即红，改回即绿）：
  - 把 `EDITOR_SPECS` 退回 `Object.fromEntries` → `检索表无原型链泄漏` 1 项红（RED_RC=1）。
  - 把 `konsole` 候选加 `rel/path`、名单加 `kitty2` → 5 项红（`前 34 项…` / `键集≡名单` / `args 含 {path}` / `候选一律为裸名或绝对路径` / `终端族 8 项`）。
- 实机核对（qoder）：`/usr/local/bin/qoder -> /Applications/Qoder IDE.app/Contents/Resources/app/bin/qoder`；`/Applications/Qoder IDE.app` 本机当前不存在（README/评审所述形态一致），故候选只保留官方可执行名 + 该绝对路径。
- 官方对照（DSH 检出）：`host/open-in-app/src/catalog.ts:202` filemanager = `desktopCli('xdg-open')`；`:273` xcode = `spec({kind:'xcode'})`，resolver `:495-505` 走 `xcode-select -p`。

## 评审整改逐条处理

### Important 1 — `editorSpecOf` 原型链泄漏：已修

- `editor-catalog.ts:313-320`：`EDITOR_SPECS` 不再由 `Object.fromEntries` 产出，改为 `Object.create(null)` 的 `SPEC_TABLE` 逐键写入（保持给定时插入顺序）后再 `Object.freeze`。表体 null-prototype，`table['constructor']` / `['toString']` / `['__proto__']` 一律取不到原型成员。
- `editorSpecOf` 实现不变（`EDITOR_SPECS[id]`）：null-prototype 表下取未知键即 `undefined`，无需再加 `Object.hasOwn` 分支——两者择一，评审要求「或」。
- 单测新增 `检索表无原型链泄漏：原型成员名同样返回 undefined`：`constructor` / `toString` / `hasOwnProperty` / `__proto__` / `valueOf` / `isPrototypeOf` 全 `undefined`，并断言 `Object.getPrototypeOf(EDITOR_SPECS) === null`。
- 断言真实性已验证：把表退回 `Object.fromEntries` 该条即红。

### Important 2 — `qoder` macOS 相对路径死候选：已修

- 实机核实：`ls /Applications | grep -i qoder` 无输出（该 bundle 本机当前不存在）；但 `/usr/local/bin/qoder` 是指向 `/Applications/Qoder IDE.app/Contents/Resources/app/bin/qoder` 的软链（路径存在性不可达，`LINK_DANGLING`）。评审所述的 bundle 名与可执行位置（`Qoder IDE.app` + `Contents/Resources/app/bin/qoder`）与软链目标逐字一致，采纳。
- `:305` 改为 `['qoder', 'qoder.exe', '/Applications/Qoder IDE.app/Contents/Resources/app/bin/qoder']`：第三项带前导 `/`，满足 `subprocess-local` 的绝对路径契约；不再指向不存在的 `Qoder.app/Contents/MacOS/`。
- 单测新增跨项结构断言 `候选一律为裸名或绝对路径（无相对路径死候选）`：全 35 项每个候选必须「不含 `/`（裸名）」或「以 `/` 开头（绝对路径）」，失败信息带 id 与候选原文。

### Suggestion 3 — `filemanager` 候选越出官方单名：采纳，收回到 `['xdg-open']`

- 官方 `host/open-in-app/src/catalog.ts:202` 只有 `desktopCli('xdg-open')` 一个可执行名。`nautilus` / `dolphin` / `thunar` 属新增识别能力，与任务正文「不新增识别能力」及需求 1.1「显示与解耦前相同的编辑器集合」冲突，故删除三项。

### Suggestion 4 — `xcode` 丢失 `xcode-select` 能力：能力保留静态近似，不新增动态探测

- 官方确有该能力（`resolver.ts:495-505`：`xcode-select -p` → bundle → 启动 `xed`，`fallbackLaunch` 为 `open -a <bundle>`），支持 Beta 与自定义路径。但本模块定位是零 IO 纯常量面，运行期探测必须留在 host 解析层（任务 2.x），此处不引入 exec。
- 处理：候选补 `'/Applications/Xcode-beta.app/Contents/MacOS/Xcode'`，形成「正式版 → Beta → `xed` 兜底」，消除 Beta 安装的漏识别；自定义 `xcode-select` 路径不在常量表可表达范围内，作为已知限制交由 2.x 的 host 解析层承担（本表只提供候选序列与 argv 模板）。

### Suggestion 5 — 缺「前 34 项 ≡ 官方顺序」自守断言：已加

- 单测新增模块级常量 `OFFICIAL_ORDER_34`（逐字复制官方 `ui-open-in-app/src/client/applications.ts` 的 `APP_LABEL_KEY` 34 个键，已实测对拍 `cat[:34] == official`）。
- 新增断言 `前 34 项与官方名册顺序逐项相同`：`EDITOR_ORDER.slice(0, 34)` 与该常量全等，且 `slice(34)` 恰为 `[QODER_ID]`——同时钉住「官方顺序不动」与「官方之外只有 qoder 一项」。
- 该断言不依赖 `app-labels.spec.ts` 的副本，4.1 迁移那条副本后本不变量仍由本 spec 守护。

### FYI 6 / 7 — 不处理，理由

- 双份名册并存：切换读面是任务 4.1 边界，1.1 不动 `app-labels.ts`，符合边界声明。
- Windows 侧裸名候选命中率低于官方：这是「不新增识别能力」约束下的既定取舍，登记到 2.1 验收面（本任务不改 tasks.md，也不越界实现 install-record 扫描）。
