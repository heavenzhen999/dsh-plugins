---
STATUS: APPROVED
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.md
---

## 变更摘要

- 越界检查：`git status --porcelain` 仅新增 `packages/dsh-cost-panel/tests/stubs/storage-domain.ts`、`storage-domain.spec.ts` 与 `task-back/impl-1.3.md`；`src/**`、既有测试、`package.json`/lockfile、`tasks.md`（1.3 仍未勾选）均未改动，落在 `_Boundary: StorageDomainTestFixture_` 内。
- 契约对齐（design 518–536、tasks 23–29）：`open(spec)` 用 spec 的 zod schema 校验存量记录（`invalid-record` 带 `detail.table/key`+cause）、按域名单开（`already-open`）、`close()` 排空写链后释放名称、关闭后读抛 `closed`/写拒绝、`update` 缺键 `missing-key`；同步 `get/entries/keys/size`；写链「持久化 → 内存 → `domain/changed`」；`failWrites`/`failWritesUnknownState`（隔离读写、`close()` 可用）/`failOpen`/`holdWrites`/`seed`/`persisted`/`history`/`events`/`emit`/`emitChange` 均在位。
- 独立实测（非引用实现者报告）：typecheck RC=0；定向 spec 21 passed RC=0；全包 86 文件/1924 用例 RC=0；`check:repo` RC=0；oxlint 0/0。
- 测试质量以变异验证（文件已按 sha256 复原）：内存先于持久化 / 去掉写链串行 / 去掉 `unknown-state` 隔离 / open 失败不释放名称，四处注入各自使对应用例转红（2/1/1/1 failed）。
- 无真实 `~/.dsh`、文件系统、网络访问；仅 `import type` 取宿主类型，未用宿主私有测试导出；`StorageDomainFacilitySeam` 赋值兼容（泛型 `open<S>` 实例化到 `typeof costPanelDomainSpec` 即可）。

## 证据明细

| 检查 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0，无诊断；`tsconfig.json` include 覆盖 `tests/**/*.ts`，夹具在类型检查面内 |
| 定向用例 | `pnpm -C packages/dsh-cost-panel exec vitest run tests/stubs/storage-domain.spec.ts --maxWorkers=1` | RC=0，21 passed |
| 全包回归 | `pnpm -C packages/dsh-cost-panel test` | RC=0，86 files / 1924 tests passed |
| 仓门禁 | `node scripts/check-repo.mjs` | RC=0（25 段 / 9 包） |
| 静态检查 | `pnpm exec oxlint <两个新增文件>` | 0 warnings / 0 errors；无 TBD/TODO/FIXME/HACK/XXX、无坐标注释、无密钥 |
| 边界 | `git status --porcelain` / `git ls-files` | WITHIN：仅 `tests/stubs/storage-domain{,.spec}.ts` 与 `task-back/impl-1.3.md` |
| 禁止访问面 | `rg 'node:fs|fetch\(|process\.env|\.dsh/'` 两文件 | 无匹配 |
| 重复夹具 | `rg -ln 'storageDomain' tests`（排除本夹具） | 无既有同名夹具，无与 `host-services.ts` 的重叠 |
| RED / 守护力 | 变异注入 4 处后跑定向用例，再按 sha256 复原 | 4/4 处转红；`restored-sha-ok=True`，`git status` 复原 |

变异验证明细（每处单独注入、单跑定向用例）：

| 注入的破坏 | 期望被守护的行为 | 结果 |
| --- | --- | --- |
| `put` 先改内存再 `await save` | 持久化成功前内存与事件不变 | RC=1，2 failed |
| `enqueue` 去掉 `this.chain.then(run)` | 写链串行、后一次 `update` 读到前一次结果 | RC=1，1 failed |
| `unknown-state` 不置 `failure` | 隔离后读/后续写均拒绝、close 后重开读回旧值 | RC=1，1 failed |
| open 失败不 `reserved.delete` | 注入 open 失败后名称释放、再开成功 | RC=1，1 failed |

## FINDINGS

1. `Suggestion` — `packages/dsh-cost-panel/tests/stubs/storage-domain.ts:188` 用 `domain as unknown as Domain<S>` 双断言返回，类型检查因此不校验夹具与宿主 `Domain` 的结构一致；未自验的面包括 `global` 抛错、`keys()`、`deleteMany()`（其中 `deleteMany` 的去重/计数/多事件逻辑无任何用例）。若后续任务只经 store 消费（只用到 `open`/`table().get|put|update|delete`/`close`）则风险低；可考虑加一条类型层断言或补 `deleteMany` 用例。
2. `Suggestion` — `task-back/impl-1.3.md` 首段四行未用 `---` 围栏，与 `impl-1.1.md`、`impl-1.2.md`、`review-1.2.md` 的既有形态不一致（该文件随任务提交，建议补齐）。
3. `FYI`（越界承接，不属本任务）— 宿主 `@deepseek-ai/dsh-storage-domain@0.2.2-rc.5` 的 peer `@deepseek-ai/dsh-storage@0.2.2-rc.5` 未安装，`node -e "import('@deepseek-ai/dsh-storage-domain')"` 报 ERR_MODULE_NOT_FOUND（本评审复现）。夹具只用 `import type` 故本任务不受影响；任务 2.1 起 `src/behaviors/storage-domain.ts` 需运行期 `defineDomain`/`domainTable`，届时 store/apply 测试会在模块加载期失败，须由依赖面（1.2 已收口，建议 2.1 开头补 devDependency+lockfile）承接。
4. `FYI` — design 期望夹具「用导入的真实 `costPanelDomainSpec` 的 schema 在 open 时校验」；夹具做成 spec 泛型、自验用本地等价 schema（真实 spec 属 P1，尚未存在），机制与意图一致；建议 2.1 合入真实 spec 后由 store 用例走真 schema，避免两套 schema 长期并行。

## 判定

APPROVED：夹具与 design 的 `StorageDomainTestFixture` 契约逐条对齐，21 个自验用例经变异验证确能守护关键行为，改动全部落在 `_Boundary: StorageDomainTestFixture_` 内，未触生产源码、既有测试与依赖面；上述 Finding 1/2 为非阻断改进项，Finding 3 为下一任务的依赖面前置。
