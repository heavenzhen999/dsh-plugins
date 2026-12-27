---
VERDICT: APPROVED
TASK: 5.6 实例卡测试
RC: TC=0 TEST=0（1255 passed / 45 files）
EVIDENCE: task-back/review-5.6.log
---

## 结论摘要

1. 五覆盖点逐条核实**成立**，含「已覆盖」的三点（行内改名 C5/C6/C7、单实例隔离 S1/S1b/W5/W10、列表渲染 R2）——都非「只断元素存在」，均有反向自证或两段分别断言。
2. 指定三条变异**全部转红**且无解析错误：凭据入口解禁 → C19b+C19+C22；前缀随 label 变 → C6（+C2）；去掉 `locked` 守卫 → C24 单红。
3. 无重复工：3 例新增（C15b / C19b / W11）+ 1 例就地加强（R2 逐档），无同一断言跨文件重抄。
4. **C15b 读 CSS 源码可接受，但只是间接证据**：它断「规则里声明了 `--dcp-accent`」，断不到「元素真拿到强调色」（探针：jsdom `document.styleSheets.length === 0`、`getComputedStyle` 返回 `ButtonText/buttonface`）。它能区分「规则被删/换 token/前缀段没落类」三类回归，但区分不了「selector 与组件类名对不上」（`cssRuleOf` 按源码字符串拼选择器，不校验哈希名是否一致）。**Suggestion 级，不阻塞**。
5. 回执对照表有一处**不实**：M6 声称「乐观副本键改成 `state.instances[0].id` → W11+W5 双红」。实测两种注入点均不命中 W11——`state.instances[0].id` 在 `commitThreshold` 作用域内不可解析（TS 报错，RC=1 属假阳性）；改用 `setThresholdDrafts` 字面注入（M6'）只 W10 红；`instances[1]` 注入（M-F）W3/W4/W5/W6/W8/W9/W11 红但 W10 不红。**W11 的真实增量判别力**由渲染侧串台变异（M-H）证实：W5 与 W11 同红，说明 W11 与 W5 判别面高度重叠，属「加强」而非「新增覆盖面」。FRC 级 FYI，非驳回。
6. 边界遵守：改动全在 `tests/client/components/settings/**`，`src/**` 零改动（三次变异后 `git diff --stat HEAD -- packages/dsh-cost-panel/src` 为空、`git status --porcelain -uall` 只剩两个测试文件 + 未跟踪回执）。
7. 时序回归 C24 有判别力（M-C 单红，M-D 亦红），反向自证在案。
8. 无需整改项；§5 的 C15b 间接性建议在特性级验证时由 9.1/7.1 的真实渲染覆盖承担。

## 证据明细

### 五覆盖点逐点核实表

| # | 覆盖点 | 判定 | 实测判据（自跑） |
|---|---|---|---|
| 1 | 损坏态操作集（可用恰 1 且是删除；同屏一好一坏） | **成立** | C19：`controls.length >= 5` 前置钉总量 → 可用集合 `toEqual([instanceDelete])` → 真点击后 `onDelete('inst-dead')` 1 次。C19b：`controlsOf('inst-ok')===3` / `('inst-dead')===6` 先钉总量，坏卡 `usableOf.length===1` + `data-head-part==='delete'` + 文案，好卡 `['BUTTON','BUTTON','BUTTON']` 且文案序 `[官方, 删除, 凭据]`。变异 M1（凭据入口 `disabled={false}`）→ C19b+C19+C22 三红；M-D（`isInstanceBroken` 恒 true）→ C19b 红（好卡被压到 1），证明「全判坏」退化被抓住 |
| 2 | 凭据缺失三处齐断 | **成立（第三处为间接证据）** | C15b：pill `textContent` 逐字 `=== t(KEY…)` 且 `=== zh[KEY…]`、`className === css.badgeWarn`；状态点 `className` 含 `css.dotIdle` 且 `cssRuleOf('.dotIdle')` 含 `var(--dcp-idle)`；凭据入口 `data-credential-missing==='true'` + `cssRuleOf(".credButton[data-credential-missing='true']")` 含 `var(--dcp-accent)`，并反向自证 `cssRuleOf('.credButton')` 不含 accent；已配置态三处反向（pill null / 不含 dotIdle / 属性 false）。变异 M-K（pill 换文案）→ C15b+C15 红；M-J（删 accent 规则）→ C15b 单红 |
| 3 | 行内改名（点击→改值→blur→`onRename`；前缀不变；同值零写） | **成立，未重写** | C5：中间态 `not.toHaveBeenCalled()` → blur 后 `Times(1)` + `('inst-a','工作账号')` + 退出编辑态。C6：`providerSegOf().textContent` **同时** `toBe(before)`、`toBe('Open Code Go')`、`not.toContain('团队')`，与自定义名段分段断言。C7：空名回退 + 同值 blur 零 `onRename`；settings.spec `S2` 同值 `records.length===0`（微任务后确认）。变异 M-C（前缀取 displayName）→ C6+C2 红；M-E（删 `draft===label` 守卫）→ C7 单红，证明 C7 非恒真 |
| 4 | 单实例编辑不影响其他（DOM + 序列化逐字节；写只带 A） | **成立** | W11：`bDomBefore = cardOf('inst-b').outerHTML` → 改 inst-a → `records.map(id)===['inst-a']` + `cardOf('inst-b').outerHTML === bDomBefore` + `JSON.stringify(b) === bBefore` + 反向自证 `A 输入值 === '9'`。M-H（渲染侧乐观值串台）→ W5+W10+W11 三红，W11 有效；M-F（乐观键 `instances[1]`）→ W11 红（W10 不红，互补） |
| 5 | 列表按实例数组渲染（0/1/3 档；`[data-provider]` 恒 0） | **成立，加强有效** | R2 逐档 0/1/3：`[data-instance]` 恰 0/1/3（3 档另断 `=== three.length` 与 id 序 `['inst-a','inst-b','inst-c']`），三档各断 `[data-provider]` 为 0。M-I（空态 `<p>` 加 `data-provider`）→ 改写版 R2 红；**归零挽留**：HEAD 版同变异 RC=0（35 passed），证明原「只在 3 档断」确抓不到 0 档回流，回执「就地加强」自述属实，非凑数 |
| 附加 | 时序回归（编辑中输入 → 转损坏 → blur 零写） | **成立** | C24：编辑态改稿 → `rerender` 转损坏 → `stillEditing.disabled===true` 且 `matches(':disabled')` → blur 后 `onRename` 零调用、编辑态退出、名段回落 `'个人（旧）'`；④ 好态反向自证 `onRename('inst-ok','新名')` 1 次。M-C（去 `locked` 守卫）→ C24 单红；M-D → C24 亦红 |

### 三次指定变异结果（语法有效，无 PARSE_ERROR）

| 变异 | 注入点（语法有效） | 结果 |
|---|---|---|
| 坏卡凭据入口不再 `disabled` | `config-provider-card.tsx:425` `disabled={locked}` → `disabled={false}` | RC=1，**C19b** + C19 + C22 三红（3 failed / 30） |
| 改名同时改 provider 前缀 | `:296` `{providerName}` → `{providerName === displayName ? providerName : \`${providerName} ${displayName}\`}` | RC=1，**C6** + C2 两红（2 failed / 30） |
| 去掉 `commitRename` 的 `locked` 守卫 | `:259-263` 删除 `if (locked) { setEditing(false); return }` 四行 | RC=1，**C24** 单红（1 failed / 30） |

假阳性排查：12 份变异日志中 `SyntaxError` / `Transform failed` / `parse error` 命中数 = 0；每条变异均为 `Tests N failed` 形态的断言失败，非编译失败。另注：回执 M6 的原始字面注入 `state.instances[0]!.id` 在 `commitThreshold` 作用域内不可解析（`state` 未在该作用域声明），其 RC=1 属**类型/运行期报错而非断言失败**——回执把它计作「W11 转红」不成立，见结论摘要第 5 条。

### 还原证明

```
$ git diff --stat HEAD -- packages/dsh-cost-panel/src
（无输出）

$ git status --porcelain -uall
 M packages/dsh-cost-panel/tests/client/components/settings/config-provider-card.spec.tsx
 M packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx
?? .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-5.6.md
?? .kiro/specs/20261114-cost-panel-config-providers/task-back/review-5.6.md
?? .kiro/specs/20261114-cost-panel-config-providers/task-back/review-5.6.log
```

11 次变异 + 1 次归零挽留探针全部逐次 `git checkout --` 还原，临时探针文件（`__probe.spec.tsx` / `__head.spec.tsx`）已删除，`src/` 零残留。

### C15b 读 CSS 源码这条的判据（结论摘要第 4 条的依据）

- **它断的是**「样式表源码里 `.credButton[data-credential-missing='true']` 这条规则块含 `var(--dcp-accent)`」——即**样式类定义里用了强调色 token**，属间接证据。
- **它断不到**「元素真的拿到了强调色」。实测探针：jsdom 里 `document.styleSheets.length === 0`（vitest 只把 CSS Module 编成哈希类名映射，不注入样式表），`getComputedStyle(button).color === 'ButtonText'`、`borderTopColor === 'buttonface'`、`getPropertyValue('--dcp-accent') === '(empty)'`。故元素级断言在 jsdom 原则上不可得，读源码是本栈内的合理替代，不是偷懒。
- **它能区分的回归**：规则被删（M-J 实证 C15b 红）、规则换成别的 token（`toContain('var(--dcp-accent)')` 会红）、组件侧漏写 `data-credential-missing`（属性断言会红）。
- **它区分不了的回归**：选择器与组件类名脱钩——例如组件改用新类名 `credButtonEmph`、源码里仍留着 `.credButton[data-credential-missing='true']` 规则，则 `cssRuleOf` 仍能查到规则、`cred.className` 仍含 `css['credButton']`（前提是组件同时保留旧类）。`cssRuleOf` 按拼串 `selector + ' {'` 查源码，并不与 `css[hash]` 交叉校验哈希一致性。这条属 `Suggestion`：若要收紧，可在 `cssRuleOf` 里把选择器中的类名用 `css[name]` 动态取值后再拼。

### 机械检查

- Tests：PASS（`TEST_RC=0`，45 files / 1255 tests）。
- Typecheck：PASS（`TC_RC=0`）。
- TBD/TODO/FIXME/HACK/XXX：CLEAN（两个改动文件零命中）。
- Secrets：CLEAN（无凭据字面量）。
- Boundary：WITHIN——仅 `tests/client/components/settings/config-provider-card.spec.tsx`、`settings.spec.tsx`。
- Boundary audit：CLEAN（未引入跨边界依赖；`node:fs` / `node:path` / `node:url` 为测试侧只读使用，同包 `tokens.spec.ts` 已有先例）。
- RED phase：N/A（补测票，无实现改动；判别力以变异实证替代）。

### 严重级别发现

1. **FYI**：回执 `impl-5.6.md` 证据明细 M6 一行不实（`state.instances[0].id` 注入点的 RC=1 是作用域错误，非 W11 断言失败；W11 不因该注入转红）。不影响本次 APPROVED，但该表格不可作为后续证据引用。
2. **Suggestion**：`C15b` 的 CSS 源码断言无法区分「选择器类名与组件哈希名脱钩」这一回归，建议在 `cssRuleOf` 内用 `css[...]` 取值拼选择器。
3. **Suggestion**：`W11` 与 `W5` / `W10` 判别面高度重叠（M-H / M-F 下三者同向转红），其增量价值在「整卡 `outerHTML` 逐字节」这一更严形态，而非新覆盖面；回执「新补对覆盖点 4」的表述宜改为「对已有覆盖的加强」。

### 一句话总结

五个覆盖点与三条指定变异全部成立、边界干净、无凑数重复；唯一实质瑕疵是回执 M6 一行的证据陈述不实与 C15b 的间接性，均为非阻塞级。
