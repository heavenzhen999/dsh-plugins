---
VERDICT: APPROVED
TASK: 5.2
---

## 机械检查

- 改动文件（`git status --porcelain` / `git diff --name-only`）：仅 `packages/dsh-open-in-editor/src/client/menu/workspace-menu-contribution.ts` 与 `packages/dsh-open-in-editor/tests/client/menu/workspace-menu-contribution.spec.ts` 两处已修改；另有本次评审前已存在的未跟踪产物 `task-back/impl-5.2.md`。`tasks.md` 未改动。
- Tests：实现者落盘证据 `task-back/impl-5.2.log` 记全包 `Test Files 36 passed (36)`、`Tests 667 passed (667)`、RC=0；评审者独立重跑 `pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/menu/workspace-menu-contribution.spec.ts --maxWorkers=1` → RC=0，1 file / 24 tests passed。日志为当前代码状态的产物（实现后未再改动）。
- Typecheck：`task-back/impl-5.2.log` 记 `tsc --noEmit` RC=0。
- Static checks：`task-back/impl-5.2.log` 记 oxfmt `--check` RC=0；评审者独立重跑 `node scripts/check-repo.mjs` → RC=0（22 段 / 9 包）。
- TBD/TODO/FIXME/HACK/XXX grep：改动文件 0 命中（CLEAN）。
- Secrets grep：改动内容无凭据/密钥（CLEAN）。
- Boundary：WITHIN。仅触及 `WorkspaceMenuContribution` 实现与对应测试；未碰 5.1 会话头/复用菜单、未碰 6.1 旧可见行模块/分组元数据/独立图标路由/`iconUrl`，未碰服务端/配置/文档。
- Boundary audit：CLEAN。实现已停止消费 `visible-editors`（删除 `readRememberedApp` / `resolveVisibleEditors` / `writeRememberedApp` 导入与调用），测试也停止导入旧模块；无新增跨边界耦合或隐藏依赖。
- RED phase：VERIFIED。`task-back/impl-5.2-red.log` 记 `5 failed | 19 passed (24)`，失败项覆盖动作集合顺序/条目不全、默认图标 key 与内联 `src` 缺失、回退首项断言失败、打开成功仍写 `localStorage`；与 5.2 验收面直接对应。

## 判断检查

1. 真实性（#7）：`resolve` 以 `listInstalledEditors(signal)` 返回值直接 `map` 为编辑器动作，无桩、无占位。`signal.throwIfAborted()` 保留。
2. 验收标准覆盖（#8）：
   - 遍历全部条目、保留服务端顺序、无可见行/分组过滤、不读本地记忆：`installed.map(...)` 直接映射，无去重或过滤；动作序即列表序，末尾追加 `copy-path`。
   - 默认变体图标：`editorMenuIconKey(editorId, entry.default ? 'default' : 'regular')`，无 default 时全部为普通变体，不回退首项。
   - 内联图标：`...(entry.icon === null ? {} : { src: entry.icon })`，`icon` 为 `null` 时不带 `src` 回落线稿，与 design 第 508 行规定的表达式一致。
   - 成功打开只调 `openEditor(editorId, target.path)`，不再调用 `writeRememberedApp`；默认缓存由数据层同步，下一次 `resolve` 从模块缓存读取即可见新默认项（测试同时断言列表请求仅 1 次、打开请求 1 次）。
   - 失败走既有 `deps.contextMenus.notify(openEditorFailureText(cause, deps.t))`，保留在飞去重 `inFlight` 与注销后不执行语义。
   - 末尾 `copy-path` 动作、`failureLabel` 与 `writeClipboard` 失败抛出语义不变；`observe` 的 `localeSource` 机制不变。
3. requirements 一致性（#9）：1.1/1.2（全部条目按名册顺序、不合并）、2.2/2.3/2.4/2.5/2.6（default 标记选择、不回退、缓存同步、失败不改）、2.7（不读不写旧本地键）、3.1/3.2（内联 data URI 传递、null 无 src）、4.6（与最终列表同源）、5.1（既有探测/复制/错误提示保留）均由具体实现与测试断言承载。
4. design 一致性（#10）：`WorkspaceMenuContribution` 章节（design 第 503–508 行）的要求与实现逐项吻合，未替换强制选项。
5. 测试质量（#11）：测试真实覆盖而非搭架子——全量条目与顺序、`default` 变体 key、`icon.src` 存在/缺省、无 default 不回退且 `Storage.prototype.getItem` 未被调用、成功打开 `setItem` 未被调用且下一次 `resolve` 见新默认项（含缓存默认已同步断言）、失败 `notify` 文案与默认不变、失败后重试、在飞去重、复制目录成功/失败/撇错语义、语言切换后标签更新。RED 日志证明破坏实现时 5 项测试会失败。
6. 错误处理（#12）：失败路径仍经统一通知展示本地化文案，无静默吞错；复制失败保持 reject 与 `failureLabel`。

## 结论

改动最小、位于边界内，实现与测试文件同步收口，既有断言未削弱而是按新语义改写。无阻塞发现。

## Review Verdict

- VERDICT: APPROVED
- TASK: 5.2
- FINDINGS: 无阻塞发现（改动仅限实现与测试两文件，符合边界与 design；测试独立重跑 24/24 通过，check-repo RC=0，落盘证据 36 文件/667 用例全绿）
- EVIDENCE: task-back/review-5.2.md
