---
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要

- **裁决一（Critical，空态复活）**：`src/behaviors/config.ts` 去掉 `configProviders` 的默认空数组，改由 `instanceArraySchema`（先 `z.array(instanceSchema)`、再就地清 `meta.default = undefined`）承载。实测：`.default(undefined)` 被 TS 拒（参数类型 `any[] | NoInfer<any[]>`，TS2345）；`z.array()` 工厂恒自动填 `meta.default = []`；清 `meta.default` 后解析 `{}` 结果里**不含该键**（`{}` → keys 只有 `refreshMs`；显式 `[]` → `[]`）。`defaultConfig` 也不预填该键（预填即等于「已持久化为 []」，会把闸门永久关掉）。
- **裁决一（闸门）**：`shared/config.ts` `migrateLegacyProviders()` 改为 `config.configProviders !== undefined` 时原样返回；只有 `undefined` 才扫 `providers`。`readConfigValues()` 保留 `undefined` 不做 `?? []` 抹平（否则闸门信号丢失），输出恒为数组，消费面不受影响。**不写盘、不加新键、不加标记文件。**
- **裁决二（凭据引用，明示降级）**：保留 `LEGACY_PROVIDER_CREDENTIAL_REFS`；注释就地改为「**本表是占位，不是对旧 `apiKey` 的等价搬运**」——明文不搬（`R-1-HS-CFG-6`），解析不到即按需求 2.4 展示「未配置凭据」由用户重填。测试删掉 `expect(ref).toBe(CHANNELS[i].envKey)` 这条自我确认（`envKey` 标了 `@deprecated`），改为分组断言：五项均 `isCredentialRefName` 且非空；`deepseek`/`opencode-go`/`openrouter` 断言 `PANEL_DISCOVERY_ROUTES[id]` 有目标；`command-code`/`open-design` 断言其发现表为空数组（不伪造来源）。
- **裁决三**：`kind = id` 保留，注释从「推导」改为「在面板成员面上二者恒等」——`ConfigProviderKind` 由 `PanelProviderId` 派生、旧行键恒取 `PANEL_PROVIDERS`，没有第二个答案；`HARNESS_TO_PANEL` 是「多路由 → 一面板通道」的上游收敛，不产成员外类型；`opencode` 无通道，迁移不可能产出。
- **裁决四**：`hasLegacyWrite()` 过滤保留不变（凭据痕迹 ∪ 阈值/进度偏离默认）。
- **裁决五**：未动 `settings-model.ts`，未改 tasks.md（工作区里 tasks.md 的改动来自控制器）。
- **同步的既有测试（1 条）**：`tests/behaviors/config.spec.ts` C11「缺省为空数组」改为「schema 不带默认值：未持久化时该键不出现」——原断言 `defaultConfig.configProviders` 与 schema 解析结果均为 `[]` 已与新语义冲突（栅门要求二者不同），现断言 `'configProviders' in defaultConfig === false`、schema 解析得 `undefined`、而 `readConfigValues()` 投影仍为 `[]`。`tests/shared/types.spec.ts` / `scaffold.spec.ts` 的键集钉值**未转红**（键仍在 schema 的 `dict` 上，只是无默认值），未改。
- 新增用例 3 条（空态复活）：删空后 `[]` 再读仍 0 条且幂等；`undefined` 时迁移生效；已持久化非空数组时原样返回不叠加。反证已做：把闸门临时回退成「空即未迁移」，该用例立即转红（1 失败 / 879 通过）。
- 四条验收全 RC=0：TC_RC=0 / TEST_RC=0（880 通过 / 31 文件）/ BUILD_RC=0 / FMT_RC=0；附 `pnpm check:repo` RC=0。

## 证据明细

- 整改 RED：`test` RC=1，1 失败 / 876 通过（C11 缺省断言按新语义转红）
- 整改 GREEN：`test` RC=0，880 通过 / 31 文件
- 反证：闸门回退 → RC=1，1 失败 / 879 通过（已复原）
- 最终四条：TC_RC=0 / TEST_RC=0 / BUILD_RC=0 / FMT_RC=0；附 REPO_RC=0
- 日志：`task-back/impl-1.2.log`（64 行）
