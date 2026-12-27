---
STATUS: READY_FOR_REVIEW
TASK: 5.6 实例卡测试（补测票）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-5.6.log
---

## 变更摘要

纯测试票：只改 2 个 spec 文件，**`src/**` 零改动**（`git status` 的 `src/` 面为空）。新增 3 例 + 就地改写 1 例（全包 1252 → 1255 例）。

| # | 覆盖点 | 判定 | 落点 |
|---|---|---|---|
| 1 | 损坏态操作集 | **部分覆盖 → 新补** | 已有 C19（单卡、可用集合精确）；新补 **C19b**：同一候选下好/坏两卡**同屏**，坏卡可用控件 `toHaveLength(1)` 且 `data-head-part=delete`，好卡 3 个按钮全可用（抓「全判坏」「按候选长度判坏」） |
| 2 | 凭据缺失 | **断言不足 → 新补** | 已有 C15 只断 pill 位置 + 自证属性；新补 **C15b**：pill `textContent` 逐字 `t(KEY.instanceCredentialMissing)`（另比 `zh` 字典）、类 `badgeWarn`、状态点含 `dotIdle` 且该规则声明 `var(--dcp-idle)`、凭据入口 `data-credential-missing=true` 且 `.credButton[...='true']` 规则含 `var(--dcp-accent)`（基线规则不含），配已配置态反向自证 |
| 3 | 行内改名 | **已覆盖，未重写** | `C5`（点击进编辑态 → 改值 → blur → `onRename('inst-a','工作账号')`，中间态零调用）、`C6`（前缀段 `toBe('Open Code Go')` 且不含新名，两段分别断言）、`C7`（同值 blur 零写）、`settings.spec.tsx:S2`（同值零写 + 载荷键集 `['label']`） |
| 4 | 单实例编辑不影响其他 | **部分覆盖 → 新补** | 已有 `S1/S1b`（另一实例 `JSON.stringify` 逐字节不变、载荷 id 只一个）、`W5/W10`；新补 **W11**：改 A 阈值后 **B 的 `outerHTML` 逐字节不变**（串台出「已更新」提示或乐观值即红）+ B 投影序列化不变 + A 自身确实变了（反向自证） |
| 5 | 列表按实例数组渲染 | **已覆盖 → 就地加强** | `R2` 原有 0/1/3 条目数与 `[data-provider]` 恒 0，但 `data-provider` **只在 3 档断**；改写为**逐档**断言（0 档空态分支回流旧标记由变异 M8 证明原写法抓不到） |

时序回归（5.4 已修）：`C24` 已覆盖（编辑中输入 → 转损坏 → blur 零 `onRename`、退出编辑态、名段回落库值 + 好态反向自证），未重复写；本次以变异 M9 复验其判别力。

## 证据明细

### 1. 九条变异逐条转红（注入实现 → 跑对应 spec → RC=1 → 还原；无 JSX/PARSE_ERROR 假阳性）

| 变异 | 注入点 | 转红 |
|---|---|---|
| M1 | `isInstanceBroken` 恒 `false` | **C19b** + C18/C18b/C19/C20/C22（9 failed / 30） |
| M2 | 损坏卡凭据入口 `disabled={locked}` → `{disabled}` | **C19b** + C19/C22（3 failed / 30） |
| M3 | 凭据 pill 文案换成 `KEY.instanceBroken` | **C15b** + C15（2 failed / 30） |
| M4 | 删掉 `.credButton[data-credential-missing='true']` 规则 | **C15b 单红**（1 failed / 30） |
| M5 | 删掉 `commitRename` 的 `draft === instance.label` 守卫 | C7（1 failed / 30） |
| M6 | 阈值乐观副本键改成列表首位 `state.instances[0].id` | **W11** + W5（2 failed / 36） |
| M7 | 卡根节点回流 `data-provider` | R2（1 failed / 36） |
| M8 | 空态分支 `<p data-instance-empty>` 加 `data-provider` | R2（1 failed / 36）——证明「只在 3 档断」的原写法抓不到 0 档回流 |
| M9 | 删掉 `commitRename` 的 `locked` 守卫 | C24（1 failed / 30）——时序回归仍有判别力 |

每轮跑完立即还原源码；全部做完后 `git status --porcelain packages/dsh-cost-panel/src/` 为空。

### 2. 门禁（六条全 RC=0）

```
TC_RC=0     pnpm -C packages/dsh-cost-panel typecheck
TEST_RC=0   45 files / 1255 tests passed（补测前 1252，+3）
BUILD_RC=0  pnpm -C packages/dsh-cost-panel build
LINT_RC=0   pnpm lint
FMT_RC=0    pnpm fmt:check（先跑 pnpm fmt 落格式）
REPO_RC=0   check:repo通过（18 段 / 9 包）
```

日志：`/tmp/t56-tc.log`、`/tmp/t56-test.log`、`/tmp/t56-build.log`、`/tmp/t56-lint.log`、`/tmp/t56-fmt.log`、`/tmp/t56-repo.log`；变异明细并入同目录 `impl-5.6.log`。

### 3. 实现缺陷

无。C15b 需要读样式表源码（jsdom 不计算级联样式，`getComputedStyle` 拿不到 `data-*` 属性选择器的结果），用 `fileURLToPath` + `readFileSync` 解析 `cost-panel-settings-card.module.css`，属测试手段而非实现问题。

### 4. 边界与状态

改动仅 `tests/client/components/settings/config-provider-card.spec.tsx`（+C19b/C15b）、`tests/client/components/settings/settings.spec.tsx`（+W11、R2 逐档加强）；`tasks.md` 未改，未提交，`src/**` 与其他边界（panels / routes / shared / tools / behaviors）零改动。
