---
STATUS: APPROVED
TASK: 3.4
RC: 0
EVIDENCE: task-back/impl-3.4.log
---

## 变更摘要

- 四项回归由本评审独立实测复现，非引用实现者报告：`test` RC=0（634 passed / 0 failed）、`typecheck` RC=0、`build` RC=0、`node scripts/check-repo.mjs` RC=0（25 段，`R-2-CM-SHARE-4` 命中 0 次）；另实测 shared `test` RC=0 与 shared `typecheck` RC=0。
- 静态残留清零（本评审 grep 复核）：`packages/dsh-prompt-hub/src` 内锚点三串命中仅 `clip-action.ts:16` 剪藏排除常量；`--dsh-*` 变量只出现在 CSS 主题 token（颜色），不含锚点变量；`panel-anchor.ts` 只用注入探针的 `getBoundingClientRect`，无 `getComputedStyle`／`querySelector` 降级链；`src/**/*.tsx` 无 `slots.register` 调用（注册只在 `register.ts:145/173` 助手函数内）。
- 自绘弹窗核查：`delete-confirm-modal.tsx` 无手写 `aria-*`／`role=`／`onKeyDown`，其 CSS 无 `position: fixed`／`backdrop`／`mask`；遮罩、焦点与对话框语义由宿主 `Modal`（`:31`）承载。浮层自身 `role="dialog"`／`aria-modal="false"`（`prompt-hub-panel.tsx:419-420`）属需求 1.5 明确保留项，非违规残留。
- 槽名与版本：shared `slot-names.ts` 11 条 `export const`，含 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay'`（`:38`）并经 `client/index.ts:52` 导出；shared 四处（`package.json:3`／`tests/version.spec.ts:59`／`README.md:3`／`docs/limits/plugin-shared.md:3`）与 prompt-hub 五处（`package.json:3`／`src/version.ts:12`／`tests/version.spec.ts:14`／`README.md:3`／`docs/limits/prompt-hub.md:3`）均为 `0.17.0`；shared `src/version.ts` 仅版本工厂、无字面量；无 `0.16.0`／`0.18.0` 残留。
- 边界：`git status --porcelain` 仅两份新增 `task-back/*.md`，无源码／测试／文档／`tasks.md` 改动，符合 3.4「回包回归与验证清单」范围。
- 宿主清单 `host-verification-checklist.md`：12 项机械证据表 + HV-1…HV-9，覆盖同宽贴合（1.1/1.2/1.5）、缩放/滚动跟随（1.2/1.3）、高度受限内部滚动（1.4）、Esc 两段顺序（4.2/4.4/5.3）、遮罩取消（5.4/5.5）、焦点回退（4.1/4.2/5.2/5.5）、开关挂摘（7.2/3.3/3.4），另含会话隔离与剪藏排除；状态区分「通过（注册层／DOM 替身）」与「待人工验证」，每条给可执行步骤与可观察判据（±2 px、8 px、`document.activeElement` 等），并规定结果回写路径。
- 非阻塞观察：shared `typecheck` 未列入实现者证据（本评审补测 RC=0）；清单未单列需求 7.1／7.3／7.4 行，该三项由 634 用例全包回归覆盖。

## 证据明细

- `pnpm -C packages/dsh-prompt-hub test` → `RC_TEST=0`，`Tests 634 passed (634)`，失败 0（本评审 `/tmp/r34-test.log`）
- `pnpm -C packages/dsh-prompt-hub typecheck` → `RC_TYPECHECK=0`（`tsc --noEmit` 无输出）
- `pnpm -C packages/dsh-prompt-hub build` → `RC_BUILD=0`（仅既有 tsdown 弃用告警与根 `package.json` 无 `type` 告警）
- `node scripts/check-repo.mjs` → `RC_CHECKREPO=0`，`check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））`；`R-2-CM-SHARE-4` 命中 0
- `pnpm -C packages/dsh-plugin-shared typecheck` → `RC_SHARED_TYPECHECK=0`（评审补测；设计 Testing Strategy 第 572 行列入回归命令）
- 实现者日志抽查：`task-back/impl-3.4.log` 342 行，头部记 `== bash == 2026-12-17 23:47:21`／`== git == ed24d153`（当前 HEAD，日志晚于最后一次代码改动，证据新鲜）；`RC_TEST=0`(256)／`RC_TYPECHECK=0`(260)／`RC_BUILD=0`(298)／`RC_CHECKREPO=0`(302)／`RC_SHARED_TEST=0`(342) 与本次实测一致
- 测试引用抽查（清单证据表行号）：`prompt-hub-panel.spec.tsx:302`「几何：贴卡片上边缘、同宽、水平对齐」、`:1086`「Esc 只收弹窗…第二次 Esc 才关面板并回焦输入框」、`delete-confirm-modal.spec.tsx:155`「Esc 由宿主弹窗接住」、`slot-names.spec.ts:57/61/79`（钉值、11 条两两不同、只导出这 11 条）——均与清单描述相符
- 占位标记与密钥：两份改动文件无 `TBD/TODO/FIXME/HACK/XXX`，无凭据模式
- 边界审计：无新增跨边界耦合；3.4 未把验证行为下沉到源码，未新增共享包消费方
