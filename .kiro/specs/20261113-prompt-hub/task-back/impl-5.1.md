---
STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log（package test 176 passed / oxfmt / tsc / oxlint 四项 RC=0）、task-back/impl-5.1-red.log（4 条断言级红，RC=1）、task-back/impl-5.1-mutation.log（RC=1 + SHA 一致 + RESTORED_OK + 还原后 RC=0）
---

## 变更摘要

- `src/shared/config.ts`：值面补齐三件——`ConfigValues`（四项、全必填）、`CONFIG_DEFAULTS`（四项默认值的唯一声明处）、`Config`（四条 `Volatile` 引用面，供 `src/index.ts` 的 `apply(config: Config)` 与 5.3 的 schema 咬合）。导入面只有一条 `import type { Volatile } from '@deepseek-ai/cordis'`：零 IO、零副作用、零 schema 依赖。
- 新增 `tests/behaviors/config.spec.ts`（5 条）：四项默认值、两开关默认开、模型默认未选、值面无 schemastery 与 schema 定义、值面只做类型导入且不碰 `node:`。
- `tests/smoke.spec.ts`：**唯一一处票面外的既有测试改动**，1 处且是被本票逼出来的——host `apply` 的第二参从 `{}` 换成四条 `Volatile` 引用（骨架期假定 `Config` 是空接口；peer 包 `dsh-ui-plus` 的 smoke 同款形态）。不新增用例、不改断言语义。
- 未改 `src/index.ts`（`import type { Config }` 原样可用，schema 留 5.3）；未改 `tasks.md` / `design.md` / `requirements.md`；不建提交。

## 证据明细

### 1. RED（断言级，非模块缺失）

`impl-5.1-red.log`（值面还是骨架的空 `Config` 时跑）：`RC=1`、`Tests 4 failed | 172 passed (176)`。

```
     × CONFIG_DEFAULTS 覆盖全部四项字段 3ms
     × 「提示词」与「润色」两个按钮开关默认开 0ms
     × 模型默认未选：provider 与 model 都是空串 0ms
     × 值面只做类型导入：零 IO、无 node: 内建模块 0ms
 FAIL  tests/behaviors/config.spec.ts > 配置值面：四项字段的默认值 > CONFIG_DEFAULTS 覆盖全部四项字段
AssertionError: expected undefined to be type of 'object'
AssertionError: expected 0 to be greater than 0
```

红的是断言本身：用例用命名空间取值（`valueFace.CONFIG_DEFAULTS`），值面没有该导出时读到 `undefined`，失败落在 `toBeTypeOf('object')` 上；同文件另外两条纯度用例当时是**通过**的、包内既有 172 条用例也全绿——证明模块解析正常，不是「模块缺失」型红。

### 2. 变异自检

`impl-5.1-mutation.log`（一次运行内两处变异：开关默认值改 `false` + 删掉 `model` 键；改完即还原）：

```
$ F=packages/dsh-prompt-hub/src/shared/config.ts; cp "$F" /tmp/impl-5.1-config.orig; shasum -a 256 "$F"
SHA_BEFORE=c8904e143e823661562616942786838a535ab23ec3421b5fa1834f458253d5b3
$ pnpm -C packages/dsh-prompt-hub test
     × CONFIG_DEFAULTS 覆盖全部四项字段 4ms
     × 「提示词」与「润色」两个按钮开关默认开 1ms
     × 模型默认未选：provider 与 model 都是空串 0ms
AssertionError: expected [ 'polishButtonEnabled', …(2) ] to deeply equal [ Array(4) ]
AssertionError: expected false to be true // Object.is equality
AssertionError: expected undefined to be '' // Object.is equality
RC=1
SHA_AFTER=c8904e143e823661562616942786838a535ab23ec3421b5fa1834f458253d5b3
RESTORED_OK
$ pnpm -C packages/dsh-prompt-hub test   # 还原后复跑
RC=0    Tests  176 passed (176)
```

变异覆盖面：改默认值 → 布尔断言红；删键 → 键集断言与「模型默认未选」断言同时红。两处变异分别对应两条不同阶层的用例，还原后 sha256 与改前逐位一致。

### 3. 四项键名与默认值清单

| 键名 | 类型 | 默认值 | 依据 |
| --- | --- | --- | --- |
| `provider` | `string` → `Volatile<string>` | `''` | 需求 7.1「AI 润色模型（provider + model 一行）」；design.md 的 polish 契约：provider/model 为空即回 `model-unavailable`，故「未选」用空串表达 |
| `model` | `string` → `Volatile<string>` | `''` | 同上；需求 7.6「模型默认未选」 |
| `promptButtonEnabled` | `boolean` → `Volatile<boolean>` | `true` | 需求 7.1「两项按钮开关默认开」；design.md 的 SettingsCard 小节「「提示词」按钮开关」 |
| `polishButtonEnabled` | `boolean` → `Volatile<boolean>` | `true` | 同上，「「润色」按钮开关」 |

键名不是临时起的：`src/behaviors/config.ts` 由票 1.1 落盘时已在注释里钉住这四个名字（`provider` / `model` / `promptButtonEnabled` / `polishButtonEnabled`），5.3 的 schema、5.4 的 `initialDraft={CONFIG_DEFAULTS}`、6.x/7.x 的按钮挂摘都读同一组键。`ConfigValues` 显式声明键集、`Config` 与之同键（值面去 `Volatile` 引用），形态取自本 spec 认可的既有样板 `packages/dsh-ui-plus/src/shared/config.ts`。

### 4. 「值面无 schemastery 导入」的核验方式

三路交叉，互不依赖：

1. **运行期用例**（`tests/behaviors/config.spec.ts` 的「配置值面纯度」两条）：先剥块注释与行注释，再对 `src/shared/config.ts` 的代码面断言 ① 不含 `@deepseek-ai/schemastery`；② 不匹配 `z.object(` / `z.boolean(` / `z.string(` 这类 schema 定义形态；③ 每条 `import` 行都含 `import type`（即无值导入）；④ 无 `from 'node:`。剥注释是必要的：值面的文档注释**写着**被禁的库名用来解释「为什么不许」，不剥会把自己的说明当成违规。
2. **仓门禁**：`node scripts/check-repo.mjs config` → `RC=0`、`check:repo通过（扫描 1 段 / 10 包…）`，`R-1-HS-CFG-1` 的纯度判定零命中。
3. **既有面守卫仍绿**：`tests/faces-layout.spec.ts` 的 `src/shared/**` 纯度用例（含 schemastery 判定）在本次全绿套件里通过。

### 5. 范围与边界

- 只做值面：schema（`behaviors/config.ts`，5.3）、i18n（5.2）、设置卡（5.4）一律未碰；`behaviors/config.ts` 仍是骨架的空 schema，`src/index.ts` 未改。
- 无环境变量、无通用配置框架、无第三处默认值：四项默认值只出现在 `CONFIG_DEFAULTS`，测试里也不复制默认字面量之外的键表（键表断言按票面要求钉全集）。
- 验证日志 `impl-5.1.log` 时间晚于末次源改动（末次改动是 oxfmt 重排，重排后重跑了整段四条命令）：`RC=0` 四行均在文件内。
