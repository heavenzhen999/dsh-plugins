---
VERDICT: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/review-2.2.md
---

## 评审结论

任务 2.2 的实现与已批准的 `design.md` `OpenDesignEnabledHint` 逐条对齐，机械验证全绿，越界裁决一处（`copy-audit.spec.ts` 冻结分母 30 → 31）判为「为满足需求 1 所必需的最小测试同步」，可接受。无 Critical / Important 级发现；1 条 Suggestion、1 条 FYI 留待后续任务吸收，不阻塞本任务收口。

### 1. 机械检查（实测）

| 检查 | 结果 |
| --- | --- |
| 包测试 | PASS，`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → `RC=0`，24 文件 / 301 例全过 |
| 类型检查 | PASS，`pnpm -C packages/dsh-open-design-mcp typecheck` → `TC=0` |
| 占位标记 | CLEAN，改动行（含新增）无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` |
| 硬编码密钥 | CLEAN，无密钥/令牌/口令模式 |
| 边界 | 见 §3；一处文件超出 `File Structure Plan` 清单，判为必需同步 |
| 边界审计 | CLEAN，无隐藏依赖、无跨包反向依赖、无共享 API 变更 |
| RED 阶段 | VERIFIED，`impl-2.2.md` §证据明细列 10 条失败用例，失败原因与「假态键缺失 / 行关默认态仍取常态键」一致 |

### 2. spec 一致性（逐条）

- **需求 1.1**（草稿为关时说明位表达「工具未注册给模型」+「打开启用字段并保存」）：`src/client/i18n/index.ts:111`、`:168` 两句逐字落位；`parameters-section.spec.tsx:210`、`:236`、`:198` 三处断言说明位取该句。
- **需求 1.2**（草稿为开时仍为常态说明，不把关闭态恢复动作当开启态说明）：常态键 `hintEnabled` 句内无「打开…保存」恢复动作；`parameters-section.spec.tsx:230`、`:243` 断言切回常态句，`locales.spec.ts:144-145` 断言两键取值互不相同，杜绝两句合一。
- **需求 1.3**（随草稿切换、不等保存）：`fields.ts:43` 只读入参 `draft`；`settings-card.tsx:45-47` 传 `state.field('enabled').text`（宿主字段面草稿），非 `state.value`；`parameters-section.spec.tsx:217-230`（拨动开关后未保存即切）与 `:232-237`（已保存与草稿不一致）两例正向锁定该行为。
- **需求 1.4**（中英文同时成立）：`locales.spec.ts:46` 键清单登记、`:139-146` 中英文语义子串与两侧锁步断言；`exhaustive` 型字典类型 + `TC=0` 保证缺键即编译失败。figma 由任务 2.1 承接；ui-plus 侧 `packages/dsh-ui-plus/src/client/i18n/index.ts:22-23` 已有 `settings.enabled.offHint` 假态说明（既有形态，本 spec 只做回归验证），故三包口径可达。
- **需求 2.5**（既有保存语义、两面开关互不覆盖、说明位结构不变）：`fields.ts` 只装饰 `hintKey` / `disabledReasonKey`，`labelKey`/`kind`/`field`/`defaultValue` 与 `ENABLED_FIELD`、`FIELDS` 不变；diff 内无保存路径、无 `settings-card.tsx` 接线、无共享包改动。
- **design `OpenDesignEnabledHint`**：键名 `hintEnabledOff`、键值 `'hintEnabledOff'`、zh/en 两句文案与 `design.md:250` 逐字一致；helper 签名 `enabledFieldSpecFor(pluginRowEnabled, draft)` 与「先选 hintKey 得基础规格 → 再叠加行关 `disabledReasonKey`」的两段顺序与 `design.md:251`、`:264` 一致。
- **design `Error Handling`**：仅 `trim() === 'false'` 走假态；`'  false  '` 算假、`''` 与 `'true'` 走常态且不误报，`parameters-section.spec.tsx:241-252` 五分支覆盖；行关与假态并存时由共享 `SettingsFieldRow` 既有优先级显示行关原因（`parameters-section.spec.tsx:183-187` 同时断言不含假态句），未用 CSS/隐藏节点绕过。
- **design `Testing Strategy`（open-design 段）**：默认假、草稿真切常态、已保存与草稿不一致、行关叠加、行关默认态可编辑且显示假态说明、恒等翻译取假态键六项齐备（`parameters-section.spec.tsx:86-132`、`:188-198`、`:296`；`settings-card.spec.tsx:671`；`register.spec.tsx:306`）。
- **测试质量**：新增 5 例均断言 `data-settings-field-hint` 的逐字取值与「不含另一句」的双向排除；移除 helper 的假态分支会使 `:210`、`:217`、`:232`、`:241` 与 `locales.spec.ts:139-146` 同时失败（RED 证据已实测 10 红），非搭架子测试。

### 3. 越界裁决：`tests/client/i18n/copy-audit.spec.ts` 分母 30 → 31

**判定：可接受的最小测试同步，不驳回。** 依据：

1. **耦合是机械的、不可回避的**：该文件的分母定义为「取词键去重 + 中文字面量去重」（`copy-audit.spec.ts:383`）。需求 1 要求新增一整条 zh/en 字典句（`i18n/index.ts:50`、`:111`、`:168`），`fields.ts:43` 又必须以取词键的形式引用它，故分母必然由 30 变 31。不改则本包测试恒 1 红，与任务「可观察完成：相关测试全部通过」直接冲突。
2. **不是放宽断言，而是读数同步**：diff 只把两处标题里的 30 与两处 `toBe(30)` 改为 31；`keyCount > 0`、`textCount === 0`、`numerator === denominator`、`missingZh/missingEn/cjkEn` 全空等强度断言一律保留（`copy-audit.spec.ts:429-440` 实测全过）。若把它改成 `toBeGreaterThanOrEqual` 或删除断言才是越界，本次没有。
3. **文件自身规定了这一动作**：`copy-audit.spec.ts:427` 注释写明「新增或删除文案键会让分母变化：这是读数，不是允许漂移的松弛断言——同步改这里的期望值」。
4. **边界归属成立**：该文件属本包 `tests/client/i18n/**`，不是共享包、figma、ui-plus、规则文档或 `connection-view.ts`；`design.md:24` 的 `This Spec Owns` 明确包含「`N-02`：…启用字段假态说明、字典键、按草稿选择逻辑与测试」。
5. **偏离点仅在清单遗漏**：`design.md:82-159` 的 `File Structure Plan` / `Modified Files` 未列该文件，属设计清单的列举遗漏（详见 Finding 2），不是实现扩张范围。

**其余改动边界核对**：`git status` 共 7 个已改动文件，全部落在 `OpenDesignEnabledHint` 组件面（`src/client/i18n/index.ts`、`src/client/components/settings/fields.ts`）与其测试面（`parameters-section.spec.tsx`、`settings-card.spec.tsx`、`register.spec.tsx`、`locales.spec.ts`）加上述 1 个审计文件；`settings-card.tsx`、`connection-view.ts`、共享包、figma、ui-plus、`docs/**`、`tasks.md` 均未改动（`git diff --stat` 已核），无新依赖、无运行期敏感模式、无临时注入残留。

### 4. 发现

1. **Suggestion** — `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx:46` 的行内注释仍描述旧语义「行关且启用草稿为真时叠加不可用态，其余情况同一份登记规格」。helper 现在还会按草稿换 `hintKey`，该句已与新行为不符（行开 + 草稿假时已不是「同一份登记规格」）。非阻塞：该文件不在本任务允许改动清单内（`design.md:252` 明确「不改其保存与状态刷新接线」），建议在任务 2.3 触及该页或收尾时就地改写，不留新旧并存的注释。
2. **FYI（需主控登记）** — 任务 2.3 `OpenDesignTestCopy` 会删除旧失败句键并新增两条模板，`copy-audit.spec.ts` 的冻结分母将再次变化；该文件应视为「键集变动的机械伴随文件」，建议在 `design.md` 的 `File Structure Plan` / `Modified Files` 与任务 2.3 的允许清单中显式登记，避免 2.3 复现同一越界裁决。
3. **FYI** — 需求 1.4 提及的 `dsh-ui-plus` 不在本任务文件面内，其假态说明为既有实现（`packages/dsh-ui-plus/src/client/i18n/index.ts:22-23`）；三包口径的最终回归读数由收尾验证（`CloseoutVerification` / `validate-full.md`）承载，评审未在本任务内实跑 ui-plus 包测试。

## 证据

- 改动事实来源：`git diff`（工作区未提交，7 文件 +78/−14）与 `git status --porcelain`（另有未跟踪 `task-back/impl-2.2.md`）；不以 `impl-2.2.md` 为事实来源，仅用于对照。
- 实现：`packages/dsh-open-design-mcp/src/client/components/settings/fields.ts:40-46`；`packages/dsh-open-design-mcp/src/client/i18n/index.ts:49-50`、`:111`、`:168`。
- 接线（未改，仅核对）：`packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx:45-47`。
- 测试：`tests/client/components/settings/parameters-section.spec.tsx:86-132`（新增 5 例）、`:188-198`（行关默认态）、`:296`（恒等翻译）；`tests/client/components/settings/settings-card.spec.tsx:671`；`tests/client/components/settings/register.spec.tsx:306`；`tests/client/i18n/locales.spec.ts:46`、`:139-146`；`tests/client/i18n/copy-audit.spec.ts:383`、`:427-440`。
- 机械验证命令与读数（输出落盘，只记 RC 与尾部）：
  - `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → `RC=0`；`Test Files 24 passed (24)`；`Tests 301 passed (301)`；日志 `/tmp/rev22-test.log`。
  - `pnpm -C packages/dsh-open-design-mcp typecheck` → `TC=0`；日志 `/tmp/rev22-tc.log`。
  - 占位标记与密钥 grep：0 命中（基于 `git diff -U0` 的新增行）。
- spec 引用：`requirements.md:21-24`（需求 1.1–1.4）、`requirements.md:36`（需求 2.5）、`design.md:20-51`（Boundary Commitments）、`design.md:82-159`（File Structure Plan / Modified Files）、`design.md:241-271`（OpenDesignEnabledHint）、`design.md:414-420`（Error Handling）、`design.md:422-435`（Testing Strategy）。
- 未按要求运行 `pnpm check:all`（任务卡明令不跑）。
