---
STATUS: DONE
TASK: 9.3
RC: 0
EVIDENCE: task-back/logs/impl-9.3-scan.log; task-back/logs/impl-9.3-grep.log; task-back/logs/impl-9.3-focused.log; task-back/logs/impl-9.3-test.log; task-back/logs/impl-9.3-typecheck.log; task-back/logs/impl-9.3-fmt.log; task-back/logs/impl-9.3-lint.log
---

# 回执：9.3 dsh-ui-plus 徽章样式收敛

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-ui-plus/src/client/components/badge/badge.module.css` | 容器规则 `font-size: 11px` → `12px`、`border-radius: 999px` → `28px`；头注释删去对已删 `SettingsCardShell` 的引用；第 1 节注释补圆角取值的理由（净 +6 / −4 行） |
| `packages/dsh-ui-plus/tests/client/components/badge/model-badge.spec.tsx` | 新增 `describe('ModelBadge：两枚徽章互不影响')` 内 1 条用例（+58 行） |

未改徽章落位与 DOM 结构、未改组件 props / 样式类名映射、未改 `tasks.md`、未 `git add` / `git commit`、未碰其它包。工作区里其它包的未提交改动为本 spec 前序任务的产物，非本票改动。

## 取值映射

| 位置 | 原值 | 新值 | 依据 |
| --- | --- | --- | --- |
| `badge.module.css:38`（容器 `font-size`） | `11px` | `12px` | 字号六档下限 12；11 不入档。与既有落档写法一致取字面量 px（`dsh-plugin-shared` / `dsh-figma-mcp` 的收敛样式均为字面量档值） |
| `badge.module.css:42`（容器 `border-radius`） | `999px` | `28px` | 宿主 `--dsw-radius-panel` 的声明值（圆角六档 `4/8/12/16/20/28` 的最高档）。容器 `min-height: 20px`，28px 大于行高一半、渲染即满圆，视觉与 999px 同为胶囊 |

**为什么是「包内声明」分支**：票面给的是二选一——徽章若渲染宿主 `Tag` 就删掉包内 `border-radius`；确需包内声明则取 `28px`。实测本徽章不是宿主 `Tag`：`model-badge.tsx:244` 渲染的是自带复制 `<button>` 的 `<span className={css.badge}>`，`aria-live` 播报位还挂在容器之外（`:263`），宿主 `Tag`（`ui-primitives/src/Tag.tsx`）是没有按钮位与播报位的只读胶囊。本票同时要求「徽章落位与结构不变」，不能把根节点换成 `Tag`，故走「确需包内声明」分支取 28px。

**形态选择**：写成字面量 `28px` 而不是 `var(--dsw-radius-panel, 28px)`。扫描器的 `border-radius` 解析会先按空白切分再逐段解析，`var(--x, 28px)` 的兜底字面量被切成两段、首段解析失败即判「非静态 px」（基线里 `var(--dsw-radius-md, 8px)` 被判违规即此因）；`var(--dsw-radius-panel)`（不带兜底）可过扫描器，但会丢掉本文件「token 缺失时仍有兜底字面量」的既有立场。票面写的是「取 `28px`（`--dsw-radius-panel`）」，取字面量最贴合票面且两侧都满足。此解析限制对 9.1 / 9.2 / 9.4 / 9.5 同样成立，已记入「疑点」。

## 注释改写（就地改写，无追加段）

改写点 1（文件头「不复制共享 chrome」段）：

```diff
-* 不复制共享 chrome：本包依赖的 `@heavenzhen999/dsh-plugin-shared` 只管设置卡
-* （`SettingsCardShell` / `SettingRow`），会话头徽章与该 chrome 无交集，故本文件不含任何
+* 不复制共享 chrome：本包依赖的 `@heavenzhen999/dsh-plugin-shared` 只管宿主配置页 chrome
+* （字段行等），会话头徽章与该 chrome 无交集，故本文件不含任何
 * 指向共享组件全局类名的覆盖选择器，也不重定义侧栏 logo 行 / 新建会话 / 底部区域那些既有局部类。
```

改写后 `grep -n "SettingsCardShell"` 对本文件 0 行（`GREP_RC=1`，日志 `impl-9.3-grep.log`）。`SettingRow` 也不再点名，改为「字段行等」——同样不依赖已删或易变的共享符号。

改写点 2（第 1 节「单行容器」注释，补圆角取值理由，避免后来者把包内 `border-radius` 当残留删掉）：

```text
胶囊圆角取宿主 `--dsw-radius-panel`（28px）：本徽章是自带复制按钮与隐藏播报位的自有标记、
不是宿主 `Tag`，圆角只能由本文件声明；28px 在 20px 行高上等同满圆。
```

## 新用例断言原文

落点：`packages/dsh-ui-plus/tests/client/components/badge/model-badge.spec.tsx:565–623`（既有徽章用例文件中、`ModelBadge：仅主会话` 之后）。断言方式与既有用例同形：`mount(...)` → `await flush()` → `renderedText()` / `container.innerHTML` / `querySelectorAll`。

```tsx
describe('ModelBadge：两枚徽章互不影响', () => {
  it('关一枚不影响另一枚；无模型信息时整组不显示', async () => {
    // 同一容器里两枚徽章（会话 a / b）：各自的显示方式只作用于自己。
    const store = makeSessionStore({
      byId: {
        a: rowWith({ provider: 'openai', model: 'openai/gpt-4o' }),
        b: rowWith({ provider: 'anthropic', model: 'anthropic/claude-sonnet' }),
      },
    })
    const props = { useSessions: store.useSessions, t: T, resolveProviderName: idEcho }
    mount(
      <>
        <ModelBadge sessionId="a" mode="never" {...props} />
        <ModelBadge sessionId="b" mode="always" {...props} />
      </>,
    )
    await flush()
    expect(container.querySelectorAll('[data-testid="model-badge"]')).toHaveLength(1)
    expect(renderedText()).toContain('claude-sonnet')
    expect(renderedText()).not.toContain('gpt-4o')

    // 对调「关」的那一枚：另一枚照旧显示，关掉的那枚也不把邻居带走。
    mount(
      <>
        <ModelBadge sessionId="a" mode="always" {...props} />
        <ModelBadge sessionId="b" mode="never" {...props} />
      </>,
    )
    await flush()
    expect(container.querySelectorAll('[data-testid="model-badge"]')).toHaveLength(1)
    expect(renderedText()).toContain('gpt-4o')
    expect(renderedText()).not.toContain('claude-sonnet')

    // 两枚都没有模型信息：整组不显示，不留空容器。
    const emptyStore = makeSessionStore({ byId: { a: rowWith(null, null), b: rowWith(null, null) } })
    mount(
      <>
        <ModelBadge sessionId="a" useSessions={emptyStore.useSessions} t={T} mode="always" resolveProviderName={idEcho} />
        <ModelBadge sessionId="b" useSessions={emptyStore.useSessions} t={T} mode="always" resolveProviderName={idEcho} />
      </>,
    )
    await flush()
    expect(container.innerHTML).toBe('')
  })
})
```

（上面最后两行长行在格式化后按 120 列折行，语义不变；`oxfmt --check` RC=0。）

用例口径说明：SC-10 的「两枚徽章」是模型徽章（本包）与会话 id 徽章（宿主渲染）。本包没有会话 id 徽章的渲染面，宿主徽章的去留属宿主槽语义，包内单测无法也无需代宿主断言；因此用例落在本包能守的门控面——同一容器里两枚徽章的显示方式互不回灌（关一枚时另一枚照常渲染、对调后亦然），以及两枚都无模型信息时整组零节点。这一口径已记入「疑点」，供 11.3 运行期核验承接「关一个不影响另一个」的宿主侧部分。

## 扫描器前后读数

| 时点 | 命令 | 读数 |
| --- | --- | --- |
| 开工前 | `node …/scan-tiers.mjs packages/dsh-ui-plus` | `css=2 font-size=1 radius=1 violations=2`（`:36 font-size: 11px`、`:40 border-radius: 999px`），**RC=1**；与 `design-tiers-baseline.md:90–92` 基线逐字一致 |
| 收工后 | 同上 | `css=2 font-size=1 radius=1 violations=0`、`档位外声明：0 处`，**RC=0**（`impl-9.3-scan.log`） |

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs packages/dsh-ui-plus` | **RC=0**，violations=0 | `task-back/logs/impl-9.3-scan.log` |
| `grep -n "SettingsCardShell" packages/dsh-ui-plus/src/client/components/badge/badge.module.css` | 0 行（`GREP_RC=1`） | `task-back/logs/impl-9.3-grep.log` |
| `pnpm -C packages/dsh-ui-plus exec vitest run tests/client/components/badge/model-badge.spec.tsx --maxWorkers=1` | **RC=0**，1 文件 / 32 用例通过（新增用例在其中） | `task-back/logs/impl-9.3-focused.log` |
| `pnpm -C packages/dsh-ui-plus test` | **RC=0**，`Test Files 14 passed (14)`、`Tests 214 passed (214)`（基线 14 文件 / 213 用例，净 +1 用例，无新增文件） | `task-back/logs/impl-9.3-test.log` |
| `pnpm -C packages/dsh-ui-plus typecheck` | **RC=0** | `task-back/logs/impl-9.3-typecheck.log` |
| `oxfmt --check`（两处改动文件） | **RC=0** | `task-back/logs/impl-9.3-fmt.log` |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-ui-plus/src/client/badge packages/dsh-ui-plus/tests/client/badge` | **RC=0**（零输出） | `task-back/logs/impl-9.3-lint.log` |

测试日志里有一条 `not wrapped in act(...)` 告警，来自既有用例「会话切换 > 复制成功后切会话回到默认态」（`model-badge.spec.tsx` 末尾，fake timer + 切会话），非本票新增用例引入，也未随本票改动出现新的告警。

## 边界与疑点

1. **UI 契约与实现的口径差**：`ui-design.md` 的 SC-10 组件映射写「徽章取宿主 `Tag`（高度与圆角由宿主声明自带）」，但现有实现是自有 `<span>`（带复制按钮与容器外 `aria-live` 播报位），两者不是同一形态。本票边界是「徽章落位与结构不变」，故未改结构，只按票面的「确需包内声明」分支取 28px。是否把徽章整体迁到宿主 `Tag`，属结构变更，不在本票范围；若后续要做，需连带复制按钮与播报位的落位设计。此差异本票未新增，属既有实现与契约的偏差，登记给 11.3 运行期核验与后续 spec 决策。
2. **「两枚徽章」的可测面**：会话 id 徽章由宿主渲染，本包无渲染面（`src/client/**` 内 `grep Tag` 0 命中、无会话 id 徽章组件）。本票用例只守本包门控面，宿主侧「关模型徽章不影响会话 id 徽章」需在 11.3 的真实运行期核验（重装产物 + 重启后观察）。
3. **扫描器的 `var()` 兜底限制**：`border-radius` 的解析先按空白切分，`var(--token, Npx)` 会被判「非静态 px」；`font-size` 走单段解析无此问题。本票因此用字面量 28px（票面即写「取 28px」）。9.1 / 9.2 / 9.4 / 9.5 若继续用带兜底的 `var()` 圆角，会被同一规则判红，需提前统一为字面量档值或不带兜底的宿主 token。
4. **版本号未动**：本票只改样式与用例，lockstep 升版归需求 12 的 12.x 任务，本票不回写 `package.json` / `README.md` / `docs/limits/**`。
5. **徽章 DOM 结构未变**：容器仍是 `.badge[data-dsh-plugin='ui-plus']` 下的 `<span class="badgeText">` + 直接子 `<button class="badgeCopy">`，播报位仍在容器外；本票只改容器规则的两个取值与注释。
