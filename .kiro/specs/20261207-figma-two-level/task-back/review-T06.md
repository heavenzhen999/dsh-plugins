---
VERDICT: APPROVED
TASK: T06
---
## 断言硬度核对（≤12 行）

1. 段结构（票 76 / 需求 2.1）：`sections()` 全量数组断言恰 `['verify','status']`（文档序），并断 `[data-config-section="parameters"]` 为 null、`[data-section-title], h1–h6` 计数 0 —— 不是「存在即可」。
2. 无字段/无写盘（2.2）：`[data-settings-field-row]` / `-label` / `-reset` / `[role=switch]` / `input,textarea,select` 五类计数全 0；文案负例取共享壳 `CONFIG_PAGE_KEY.save` 真值 +「恢复默认 / 重置为默认值 / Save / Restore default」，zh/en 各一遍。
3. 验证未点态（2.3）：页内按钮恰 1 枚、verify 段内恰 1 枚、文案逐字等于 `KEY.testButton`；提示句逐字等于 `KEY.testHint`；`[data-test-result]` 计数 0。
4. 进行中（2.4）：`buttonByText(DICT_ZH[KEY.testRunning]).disabled === true`；旧结果清空为 0；再点一次后 `counts.probe` 仍 2（第二道门，非只靠 disabled）。完成态（2.5）：成功/失败各恰 1 条、`data-test-result` 为 ok/fail、文本逐字等于 `KEY.testOk` 插 `{files}=2`/`{ms}=12` 与 `KEY.testFail` 插 `{code}/{reason}`，失败行另断含 `KEY.testButton`。
5. 状态四档（6.2/6.4）：四态各渲染一次 × zh/en，行/点/徽章三处同档、`StateDot`/`Tag` 取值等于共享 `DOT_STATE_OF_TIER`/`TAG_TONE_OF_TIER`；徽章字面量与需求 6.4 常量（已连接/桥已启动/依赖未安装/状态未知）独立比对，字典与页同错也会被抓住。
6. 灰档三支（6.2 未挂载 + 读数缺失 + 闭集外）：`unmounted`→`statusNotMounted*`、`null`→`statusNoSurface*`、`state:'weird'` 与「缺 state」→`statusUnknown*`，逐支断言不合并成「是灰档就行」。
7. 不回填（6.6）：三组对照 —— 重拉黄档时探测成功仍黄、重拉无读数时探测成功仍灰、探测失败而读数 ready 时仍绿，正反两向都断。
8. 读数计数（6.5）：`seq` 全序断言 `['status','probe','status']`，计数 1→2、probe 0→1；另有用例断「在飞不重拉」「失败也重拉」。
9. 说明块（2.6）：`guide.children.length === 5`（标题 + 三行 + 端口行）逐行断文案，端口行含 `3055`；`hasAttribute('data-config-section')` 为 false、`closest()` 为 null、`sections().length` 仍 2 —— 三处共同证明不计段数；链接断 `href`/`target`/`rel`。
10. 字典面（2.7）：恒等 `t` 下页内文本全 ASCII（无写死中文），并断六枚键名均出现；`locales.spec.ts` 断 10 个删键 zh/en 皆不存在、`statusNotMounted*` 双语言非空且说明句含动作、徽章不含 `：，,:（(`。
11. 注册面（票 77）：注入面白名单等式恰 `PLUGINS_ROW_CONFIG_SLOT`（bundle 槽 0、旧聚合 `spec()` 零调用）；`meta` 全等 `{name,key,locale}`，key/locale 用字面量 `<包名>#<行 id>`，`order/id/priority/tab/tabKey` 逐个 absent；`view:'page'` 渲染 verify→status + 说明块且零字段行，`'summary'` 恰一行；`form` 用「一读就抛」Proxy 证明零消费。
12. 反向核查：`tests/client` 内 `it.skip/describe.skip/xit/todo` 0 命中、无 `@ts-nocheck`/`@ts-expect-error`/注释掉断言；未断内部函数名，断言全落在 DOM 契约（`data-config-section`/`data-test-*`/`data-status-*`/`data-guide`）与共享档位表上，后者是 design 强制的取值来源。

## typecheck 归属裁决

**裁决：接受，不驳回。** 整包 `typecheck RC=0` 的判据延到 7 号票完成后复核；本票的 typecheck 判据按其自身承诺写为「本票面 0 错」。

- 复跑 `pnpm -C packages/dsh-figma-mcp run typecheck` → `RC=2`，29 条错误，文件面 100% 落在 7 号票 `_Boundary:_` 声明的四处：`tests/tools/index.spec.ts` 22、`tests/routes/index.spec.ts` 4、`tests/tools/tool-registry.spec.ts` 2、`tests/bundle-entry-id.spec.ts` 1。
- `tests/client/**` 与 `src/**` 各 0 错（按错误行号前缀去重后列出的唯一文件集恰为上述四个）。
- 错误内容全部是 3/4 号票已删符号的旧引用：`CONFIG_DEFAULTS`、`Config`、`BridgeStatusSnapshot.enabled`、`FigmaMcpRouteDeps.readConfig`、`apply` 的无参签名（TS2305/TS2353/TS2554/TS2339），与 T06 的改动无因果关系。
- 本票自带的承接点已清零：旧 `FIGMA_MCP_FIELDS` import 与字段行断言 0 残留（见证据明细 3），`tests/client` 已可独立 typecheck。
- 记录口径（供控制器写入进度）：6 号票 typecheck 判据 = 「`tests/client/**` 与 `src/**` 0 错 + 余红全部属 7 号票面」；整包 `RC=0` 归 7 号票，7 号票完成后必须复跑一次整包 typecheck 并单独记录，不得用本票证据代替。
- 失效条件：若复评时 `tests/client/**` 或 `src/**` 出现错误，或余红文件越出上列四处，本裁决立即失效并改判 REJECTED。
- 理由补充：这是 `(P)` 并行票的固有冲突，与 `tasks.md` Implementation Notes 的 N1/N3 同型；要求本票为绿只能靠越界改 7 号票文件或删掉 7 号票的用例，两者都比「延后复核」更差。

## 证据明细

1. **变更范围（真实 `git diff HEAD`）**：`M tests/client/i18n/locales.spec.ts`、`M tests/client/components/settings/card-api.spec.ts`、`D tests/client/components/settings/figma-mcp-fields.spec.ts`、`M tests/client/components/settings/figma-mcp-settings-card.spec.tsx`、`M tests/client/components/settings/register.spec.ts`；`?? .kiro/.../task-back/impl-T06.md`。`src/**`、`tests/behaviors/**`、`tests/routes/**`、`tests/tools/**`、`tests/bundle-entry-id.spec.ts`、shared 包、`docs/**`、版本号 均 0 改动 → 边界 WITHIN（红线「实现缺陷不在本票就地修」未被破坏）。
2. **用例复跑**：`pnpm -C packages/dsh-figma-mcp exec vitest run tests/client --maxWorkers=1` → `RC=0`；4 文件 / 33 用例全绿（settings-card 18、register 4、locales 7、card-api 4），无 skipped/todo。
3. **残留清零**：`grep -rn 'figma-mcp-fields\|SettingsFieldRow\|保存' packages/dsh-figma-mcp/tests/client` → 0 命中（RC=1，即无匹配）；扩查 `FIGMA_MCP_FIELDS`/`SettingsForm`/`settingsResetDefault`/`settingsInvalidValue`/`statusSnapshotPending*`/`statusUnmounted*`/`statusBridgeNotStarted*`/`enabledLabel`/`enabledDesc` 仅命中两处**负例断言**（`Object.hasOwn(dict,…) === false`），属合法反向锚，不是旧断言残留。
4. **删除面**：`tests/client/components/settings/` 现存 3 文件（card-api、settings-card、register），`figma-mcp-fields.spec.ts` 已删且无其他引用；`data-plugin-config` 在 `packages/*/src` 中 0 命中，证实该属性由宿主绘制，本票不为其编造断言（对照 ui-design SC-01 #1 / SC-20 #2 的归属划分）。
5. **RED 证据**：`task-back/logs/impl-T06-red.log` 存在（140 行），5 条真红：`Cannot find module .../figma-mcp-fields.ts`、`Failed to resolve import`、`AssertionError: zh:undefined`（删键）、`TypeError: registerSettingsCard is not a function` ×3；与改写的四组用例逐条对应，非空、非无关。
6. **静态检查**：`pnpm exec oxlint tests/client` → `RC=0`，0 warnings / 0 errors；`TBD/FIXME/HACK/XXX`、token/key/Bearer 模式在 `tests/client` 无命中。
7. **用例数变化**：旧 `figma-mcp-settings-card.spec.tsx` 24 条 → 新 18 条；减少的 6 条全部是参数段/字段行/保存复位类用例（对应行为已退场），票面 76 的六组断言与需求 2.1–2.7 无缺项。
8. **UI 职责（SC-01 / SC-20）**：SC-20 的 1–7 条全部有对应断言；SC-01 中本包可观测的部分（`plugins.bundle.config` 0 注册）由 register 用例的白名单等式覆盖，`[data-plugin-config]=0` 与包页整体由宿主绘制、不可从包内观测，票面交由 8 号票真机硬读数 —— 不存在为不可观测项编造断言。
