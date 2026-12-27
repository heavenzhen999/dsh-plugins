---
STATUS: READY_FOR_REVIEW
TASK: 5.3 凭据弹层
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-5.3.log
---

## 变更摘要

1. **F1（Important，只读断言过半）**：抽出 `EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable], [role="textbox"]'` 常量，N1 改为逐类单独断言（`input` / `textarea` / `select` / `[contenteditable]` / `[role="textbox"]` 四类，失败消息指得出哪一类）+ 一条合并计数；F1 改走同一常量。
2. **F1 选择器自证**：N1 末尾在一份「确有这五类」的临时 DOM 上断言同一选择器命中 5 个——选择器拼歪（少一类 / 属性名错）时 `toHaveLength(0)` 会恒真，这条堵住该漏洞。
3. **F2（Important，文案无守卫）**：新增 `sentinelT`（任何 key → `SENTINEL:<key>`）与 **N8**，断言关闭按钮 / 说明行 / 标题 / 状态位的 `textContent` **逐字等于** `t(KEY…)` 的渲染值（不是「包含」、不是「非空」）；并做反向自证：哨兵渲染值与查表渲染值必须不同，否则断言无判别力。
4. **F3（Suggestion→裁决保留不删）**：`instanceCredentialHint` / `instanceCredentialSave` 各加一段键注释——「5.3 裁决后无消费面……保留待后续若恢复写入面时复用；键集守卫 D1/D2 仍要求 zh/en 双侧齐备」。键与字典值一字未动。
5. **变异 M-EDITABLE 复跑**：插入 `<div contentEditable>` + `<div role="textbox">` → **2 failed | 11 passed（N1 / F1 红）**，整改前该变异全绿。
6. **变异 M-CLOSE 复跑**：`{t(KEY.instanceClose)}` → 中文『关闭』 → **1 failed | 12 passed（N8 红）**，整改前该变异全绿。
7. 两次变异均逐字节还原（`diff -q` → `RESTORE_BYTE_IDENTICAL`），还原后工作区与整改前逐行一致（仅多出本轮改动的两个测试文件内容）。
8. 六条 RC 全 0：TC=0 / TEST=0（45 文件 **1239 例**，整改前 1238）/ BUILD=0 / LINT=0 / FMT=0 / REPO=0（18 段 / 9 包）；单文件基线 `credential-dialog.spec.tsx` **13 passed**（新增 N8）。
9. 边界内改动：仅 `tests/client/components/settings/credential-dialog.spec.tsx` 与 `src/client/i18n/index.ts`（两键注释）——实现零改动、`tasks.md` 未动、未提交。

## 证据明细

### 1. 逐条对应评审 REMEDIATION

| 评审项 | 落地 | 变异复跑 |
|---|---|---|
| 补 N1 / F1 的 `[contenteditable]` 与 `[role="textbox"]` 断言 | `EDITABLE_SELECTOR` 常量 + N1 四类逐项 + F1 复用，外加选择器自证 | M-EDITABLE → **2 红（N1 / F1）** |
| 关闭按钮加 i18n 哨兵断言 | 新增 `sentinelT` 与 N8（关闭 / 说明行 / 标题 / 状态位四处逐字等于） | M-CLOSE → **1 红（N8）** |
| 死键二选一 | 裁决「保留不删」→ 两键各加注释写明无消费面 + 保留理由，键值与字典未改 | — |
| Suggestion-4（`R-1-HS-CFG-6` 概括不准）/ -5（`.body` gap 12 vs 设计稿 10）/ -6（无 `aria-modal` / Esc / 焦点管理） | **本轮未做**：整改指令的边界写的是「只改 credential-dialog 相关测试与 i18n 注释」，三条都落在实现或文档正文，属下次授权面；在此挂账不冒领 | — |

### 2. 关键断言（判别力说明）

```
// N1 —— 四类逐项 + 合并计数 + 选择器自证
expect(container.querySelectorAll('[contenteditable]'), '不得有 contenteditable 面').toHaveLength(0)
expect(container.querySelectorAll('[role="textbox"]'), '不得有 role=textbox 面').toHaveLength(0)
expect(dialog.querySelectorAll(EDITABLE_SELECTOR), '弹层内可编辑控件总数应为 0').toHaveLength(0)
probe.innerHTML = '<input><textarea></textarea><select></select><div contenteditable="true"></div><div role="textbox"></div>'
expect(probe.querySelectorAll(EDITABLE_SELECTOR)).toHaveLength(5)   // 选择器自证

// N8 —— 全键哨兵，抓硬编码（查表替身的『关闭』与 zh 逐字相同，做不到）
expect(close.textContent).toBe(sentinelT(KEY.instanceClose))
expect(hint.textContent).toBe(sentinelT(KEY.instanceCredentialReadonlyHint))
expect(dialog.querySelector('h2')?.textContent).toBe(sentinelT(KEY.instanceCredentials))
expect(dialog.querySelector('[data-credential-state]')?.textContent).toBe(sentinelT(KEY.instanceCredentialMissing))
expect(zhClose.textContent).not.toBe(sentinelT(KEY.instanceClose))   // 反向自证：两种渲染可区分
```

### 3. 变异实测（本轮自己动手，逐次还原）

| 编号 | 变异 | 整改前 | 整改后 |
|---|---|---|---|
| M-EDITABLE | 插 `<div contentEditable>` + `<div role="textbox">` | RC=0，12 全绿（评审实测） | **RC=1，2 failed | 11 passed（N1 / F1）** |
| M-CLOSE | `{t(KEY.instanceClose)}` → 中文『关闭』 | RC=0，12 全绿（评审实测） | **RC=1，1 failed | 12 passed（N8）** |

还原：两次 `cp` 回原文件后 `diff -q` 逐字节相同（`RESTORE_BYTE_IDENTICAL`）。

### 4. 六条验收命令实测

```
TC_RC=0  /tmp/t53d-tc.log
TEST_RC=0 /tmp/t53d-test.log     Test Files 45 passed (45) / Tests 1239 passed (1239)
BUILD_RC=0 /tmp/t53d-build.log
LINT_RC=0 /tmp/t53d-lint.log
FMT_RC=0  /tmp/t53d-fmt.log
REPO_RC=0 /tmp/t53d-repo.log     check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））
单文件：credential-dialog.spec.tsx 13 passed
```

格式化用 `pnpm fmt`（本轮补注释后 fmt:check 先红一次，跑 fmt 后复绿）；未用 `npx prettier`、无 `as never`。

### 5. 工作区

```
 M docs/limits/cost-panel.md                          (第二轮 limits 条目，本轮未动)
 M packages/dsh-cost-panel/src/client/i18n/index.ts   (+2 键注释，本轮)
 M .../client/settings/cost-panel-settings-card.tsx   (挂载点，第二轮)
 M packages/dsh-cost-panel/tests/client/i18n/instances-locales.spec.ts (+3 注释，第二轮)
?? packages/dsh-cost-panel/src/client/components/settings/credential-dialog.tsx
?? packages/dsh-cost-panel/src/client/components/settings/credential-dialog.module.css
?? packages/dsh-cost-panel/tests/client/components/settings/credential-dialog.spec.tsx  (13 例，本轮 +N8)
 M .kiro/specs/.../tasks.md                            (控制器改动，非本票所为)
```

`git diff --stat HEAD`：5 文件 / +56 / −5。实现文件（`credential-dialog.tsx` / `.module.css`）本轮**零改动**。

### 6. CONCERNS

评审 Suggestion-4 / -5 / -6（`R-1-HS-CFG-6` 引用表述、`.body` gap 12 vs 设计稿 10、`aria-modal` / Esc / 焦点管理）本轮受整改边界限制未动，建议下一轮授权一并处理；其中 -5 属一行改动（`gap: var(--dcp-sp-12)` → `var(--dcp-sp-10)` 需先补 `--dcp-sp-10` token，否则会新增设计台没有的变量，故不是纯一行）。
