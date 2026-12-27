---
STATUS: READY_FOR_REVIEW
TASK: 5.4 损坏态渲染（整改轮）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-5.4.log
---

## 变更摘要

1. **F1 `commitRename` 补 `locked` 守卫**：开头 `if (locked) { setEditing(false); return }` —— 锁定/损坏态下 blur 与 Enter 一律丢弃草稿、退出编辑态、不发 `onRename`；`Escape` 路径不经该函数，行为不变。
2. **F1 新用例 C24**：好态进入编辑态 → 改草稿 → rerender 使 provider 从候选消失 → 断言编辑框 `disabled` 且 `:disabled`、blur 后 `onRename` **零调用**、退出编辑态、名段回落库值；末尾反向自证「同 props 不损坏时 blur 仍提交 `('inst-ok','新名')`」。
3. **F1 变异 M10**：删掉守卫 → **C24 单红**（旧实现在此用例上的表现即红，见日志 §1）。
4. **F2 先核实设计稿再动手**：`settings.html:178-184` 的 `.is-broken .inst-head` 只有 `.badge-broken` + `.inst-name`（纯文本）+ `.broken-actions` 删除；无 `.dot`、无 `.tag`、无 `.pencil`；`76-78` 的 `.inst.is-broken .inst-name{color:var(--muted)}` 使名字整体转淡。**设计稿未保留状态点**，故按设计稿改实现（不是改注释）。
5. **F2 实现**：损坏卡不渲染状态点、不渲染额度类型标签、不渲染铅笔标记、不渲染「未配置凭据」pill（该卡凭据面不可行动，设计稿亦无）；`<h2>` 挂新增 `.instanceNameMuted`（`color: var(--dcp-muted)`，无字面量色值）使 provider 段与自定义名段一起转淡。
6. **F2 新用例 C25**：好卡先钉 `dot`/`kind`/`pencil` 三项**在**（防止「什么都不渲染」也让 toBeNull 全过），坏卡逐项断言全无 + 首行序列 `broken/provider/label/delete` + `<h2>` 类名含 `instanceNameMuted` 而好卡不含 + pill 在坏卡缺席而不损坏时照常出现。
7. **F2 变异 M11–M15 各转红 C25**：恢复状态点 / 恢复类型标签 / 恢复铅笔 / 去掉 muted 类 / 恢复 pill，逐个单红。
8. **模块头注释与实现一致**：把「`is-broken` 卡没有状态点 / 额度类型」扩写成落地口径，并注明设计稿行号依据（`settings.html:178-184`、`76-78`）。
9. **判别力未退化**：上一轮 5 个变异（M1 恒不损坏 / M4 凭据入口可用 / M5 单格解禁 / M6 坏卡写 0 / M7 错文案）全部复跑仍转红。
10. 边界内改动 3 文件（`config-provider-card.tsx`、`cost-panel-settings-card.module.css`、`config-provider-card.spec.tsx`）；`tasks.md` 未动、未提交。

## 证据明细

### 1. F2 的设计稿依据（行号）

```
settings.html:178-187（损坏卡，逐字）
<article class="inst is-broken">
  <div class="inst-head">
    <span class="badge-broken">已损坏</span>
    <h2 class="inst-name">OpenCode Go · 个人（旧）</h2>
    <div class="broken-actions">
      <button class="del" type="button">删除</button>
    </div>
  </div>
  <p class="broken-note">关联的 provider 已从 DSH 移除…可恢复；不想用了就删掉这张卡。</p>
</article>

settings.html:76-78
.inst.is-broken{border-color:#F2C7C7;}
.inst.is-broken .inst-name{color:var(--muted);}
```

对照常态卡 `settings.html:117-123`：`.dot` / `<span class="prov">` / `.pencil` / `<span class="tag">` 都在。**损坏卡这三项都没有**——评审的两条存疑（状态点、类型标签）都以「设计稿不渲染」为准。

### 2. RED → GREEN

| 相位 | 命令 | 结果 |
|---|---|---|
| RED（整改前实现 + 新用例） | `vitest run tests/client/components/settings/config-provider-card.spec.tsx` | **RC=1，2 failed / 26 passed（28）**：C24、C25 红 |
| GREEN（整改后） | 同上 | **RC=0，28 passed** |
| 全包 | `pnpm -C packages/dsh-cost-panel test` | **RC=0，45 文件 / 1248 例全绿**（整改前 1246，+2） |

### 3. 变异转红（11 个，均无解析假阳性）

| 变异 | 注入内容 | 转红 |
|---|---|---|
| M10（F1） | 删掉 `commitRename` 的 `locked` 守卫 | **C24** |
| M11（F2） | 损坏卡恢复渲染状态点 | **C25** |
| M12（F2） | 恢复渲染额度类型标签 | **C25** |
| M13（F2） | 恢复渲染铅笔标记 | **C25** |
| M14（F2） | 实例名不带 `instanceNameMuted` | **C25** |
| M15（F2） | 恢复渲染「未配置凭据」pill | **C25** |
| M1（回归） | 判定恒不损坏 | C18/C18b/C19/C20/C22/C23/C24/C25（8 红） |
| M4（回归） | 凭据入口不接 `locked` | C19、C22 |
| M5（回归） | 单格阈值输入解禁 | C19、C20 |
| M6（回归） | 坏卡读数列写 `0` | C21 |
| M7（回归） | 恢复说明换文案 | C23 |

脚本对每个变异都检查输出里是否出现 `PARSE_ERROR` / `Transform failed` / `SyntaxError` / `Failed to parse`——本轮 11 个变异**均无命中**（每个变异的 JSX 改动都是整块替换，且 `assert mutated != orig` 前置断言在位）。还原自检：`还原后逐字一致: True`；还原后复跑 1248 全绿。

### 4. C24 / C25 的判别力设计（针对「断言恒真」）

- **C24 拦的是时序而不是入口**：断言链是「好态能进编辑态（`input` 存在）→ 改草稿 → rerender 转坏 → 输入框 `disabled` 且 `:disabled` → blur 零写 → 退出编辑态 → 名段回落库值 `个人（旧）`」。只测「坏卡点不进编辑态」的实现（上一轮就是这样）会在第 3 步之后漏掉那次 blur 写。
- **C24 末尾反向自证**：同一套 props、同一组件，仅让实例不损坏，blur 必须提交 `onRename('inst-ok','新名')` 恰 1 次——防止「把改名整体废掉」也过。
- **C25 前提钉在**：先断言好卡 `dot`/`kind`/`pencil` 三项**存在**，再断言坏卡三项**不存在**；否则一个「首行什么都不渲染」的实现会让三条 `toBeNull` 恒真。
- **不过组件自证**：`instanceNameMuted` 断言的是 css module 真实哈希类名；状态点/类型/铅笔断言的是 `data-head-part` 元素缺席（元素都不存在，没有自证属性可言）。

### 5. 上一轮已说明的两点，本轮不变

- **禁用形态选 `disabled` 而非 `readonly`**：卡内既有文本输入又有按钮，`readonly` 对按钮无意义；`disabled` 一个属性覆盖全部可交互控件。
- **jsdom 的 `fireEvent` 会绕过 `disabled` 派发事件**（探针实测 `change` 监听器仍被调用），故「不可用」由属性位 + `:disabled` 计算态承担，不靠「改值后零提交」这类会被 jsdom 仿真缺口污染的证据。

### 6. 六条验收命令实测

```
TC_RC=0   TEST_RC=0（1248 passed / 45 files）   BUILD_RC=0
LINT_RC=0   FMT_RC=0   REPO_RC=0（18 段 / 9 包）
```

### 7. 挂账（不在本票）

- F3（`api.ts:310` 把候选缺席折成 `[]`，使「未知态」在真实链路不可达）：评审已记 FYI，本票按指示不处理。卡侧仍保留 `undefined = 不判坏` 的语义（类型与注释都在），F3 修好后即可生效。
- 取数跳过损坏实例归 9.1；`cost-panel-settings-card.tsx` 把 `providerCandidates` 传给卡属 5.5 / 4.1 面（卡侧缺省 = 不判坏，等价现状，不会误伤）。
