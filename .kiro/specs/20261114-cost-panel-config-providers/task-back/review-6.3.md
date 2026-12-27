---
- STATUS: APPROVED
- VERDICT: APPROVED
---

# 评审 6.3 新增链路测试（补测票）

- TASK: 6.3 新增链路测试（`_Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_`）
- 评审对象：`git status --porcelain -uall` 实显 **2 条未跟踪新增**，零改动：`tests/client/components/settings/add-instance-chain.spec.tsx`（383 行）+ `task-back/impl-6.3.md`
- 证据全文：`task-back/review-6.3.log`（11 条变异原始输出、还原 `cmp`、六项门禁、增量测量）

**STATUS: APPROVED** ／ **VERDICT: APPROVED**

一句话结论：补测票的**增量是真的**——N1/N2 落在「真实 `makeRoutes` 的 `POST /instances` handler × 真实 `createApiClient` × 真实 store × 真实设置卡」这条此前无人的接缝上（我以 M11/M12 证明它确实经写缝落盘、不是 mock 返回值），四条覆盖点的「1、2 已覆盖 / 3、4 新增」判定经我自己跑变异核实为**诚实**，N1/N2 均非恒真，`src/` 零改动、`tasks.md` 零改动、六项门禁全绿。

---

## 一、四条覆盖点判定是否诚实（实测判据）

| # | 覆盖点 | 实现者判定 | 我的判定 | 实测判据（我跑出来的） |
|---|---|---|---|---|
| 1 | 空候选禁用 | 已覆盖 | **诚实** | M6（`add-provider-dialog.tsx:130-134` 缺项块 → `{null}`）→ `3 failed`，红的是 C5 / C9 / **D4**，全部 `AssertionError`。D4 在真实设置卡上断「点名叫 `instanceNoProviders`」+「确认 `disabled`」，故链路层确有其事，不重抄成立。 |
| 2 | 类型未选禁用 | 已覆盖 | **诚实** | M5（`ready` 去掉 `kind` 项）→ `3 failed`：C1 / C3 / **D1**；M4（删 `disabled={!ready}`）→ `6 failed`：C1/C3/C5/C6/D1/D4。D1 断「点击既不 `createInstance` 也不关窗」，有判别力。 |
| 3 | 确认后列表新增一张卡 | 新写 N1 | **诚实（真增量）** | 既有 D2/D3 的新列表由替身 `push` 给出、`instances-integration` 止于 `/state` JSON。M11（`instance-collection.ts:74` 跳过写缝）/ M12（写缝落空数组）→ N1:318 红（`got 2` / `got +0`），而 D2/D3 **不红**——证明 N1 断的是「真落盘 → 反弹 `/state`」这一段，既有用例断不到。 |
| 4 | 重名自动加序号 | 新写 N2 | **诚实（层不同，事实与端点 L1 同构且已自述）** | M1（`defaultLabelFor` 恒返回基名）→ N2:372 红；M7（我给更大空位 `taken.size+9`）→ N2:373 红（`'DeepSeek 10'` ≠ `'DeepSeek 2'`）。M7 同时红掉 instance-label L2–L6 与端点 L1，说明 N2 的**增量在跨层可观察**（client 与卡面在场），不在断言新事实——实现者回执 L73–75 已明写此分工，非隐瞒。 |

## 二、N1/N2 判别力分析（非恒真理由）

- **N1 非恒真**：M2（删 `reload()`）→ `:318` `expected [...] to have a length of 3 but got 2`；M3（`instance-collection.ts:114` 改插首位）→ `:324` `expected 'inst-b' to be 'inst-1'`；M11/M12（写缝不落/落空）→ `:318` 长度 0 或 2。三条独立退化都被打红，不存在恒真。
  - 「fixture 预置两条」的必要性成立：空列表下 `after[after.length-1]` 恒是新卡、首末位不可分；预置两条后 `:324` 才有判据。
- **N2 非恒真**：M1（恒基名）→ `:372` `expected 'DeepSeek' not to be 'DeepSeek'`；M3（插首位）→ `:368` `expected 'inst-1' not to be 'inst-1'`；M7（非最小空位）→ `:373`；M9（渲染反转）→ `:378`；M8（端点不调 `defaultLabelFor`）→ `:359` `expected '' to be 'DeepSeek'`。五条各自打红不同断言。
- **`second.label === first.label + ' 2'` 的刚性**：两轮创建时只有基名被占，` 2` 是该算法在两轮场景下的唯一正确值，**不涉及**「最小空位 vs 更大空位」的策略选择；M7 之所以红，是因为那条变异已不是「取最小空位」。故这是**与 instance-label.spec L2 同口径的规格固化**，非脆弱断言；代价是将来若改序号起点需两处同改（见 Suggestion-3）。
- **三段同源名实相符**：真路由（`makeRoutes` 四路由 + `routeFor` 真调 `handler`，`POST /instances` 未被绕过）／真 api（`createApiClient({fetchImpl})`，路径拼装与信封解码走真实代码）／真 store（`setCostPanelStore` 后设置卡 `getCostPanelStore()?.reload()` 真读）／真设置卡。替身只有宿主侧 `configEditor.edit` 与 `node:http` 形状对象，属合理最小替身。

## 三、变异实验表（11 条，全部语法有效，红因全为 `AssertionError`）

| # | 文件:行 | 原 → 改 | 红掉的用例 | 失败 |
|---|---|---|---|---|
| M1 | `instance-ops.ts:196-202` | 占用判定+序号循环 → `return base` | N2、instance-label L2–L6、instances.spec L1 | 7/3 文件 |
| M2 | `cost-panel-settings-card.tsx:263-266` | 删 `reload()` | N1、N2、D2、D3 | 4/2 |
| M3 | `instance-collection.ts:114` | 追尾 → 插首 | N1、N2、端点「成功：落盘新数组」、L1、L2、集成「创建：响应回声」 | 6/3 |
| M4 | `add-provider-dialog.tsx:168` | 删 `disabled={!ready}` | C1、C3、C5、C6、D1、D4 | 6/2 |
| M5 | `add-provider-dialog.tsx:101` | `ready` 去 `kind` | C1、C3、D1 | 3/2 |
| M6 | `add-provider-dialog.tsx:130-134` | 缺项块 → `{null}` | C5、C9、D4 | 3/2 |
| **M7** | `instance-ops.ts:196-202` | 基名占用 → `taken.size+9` | N2（:373）、instance-label L2–L6、L1 | 7/3 |
| **M8** | `instance-collection.ts:113` | 不调 `defaultLabelFor` | N1（:339）、N2（:359）、L1 | 3/2 |
| **M9** | `cost-panel-settings-card.tsx:355` | 渲染顺序 `.reverse()` | N1（:333）、N2（:378）、R2、A1、D2、D3 | 6/2 |
| **M10** | `config-provider-card.tsx:262` | 卡面名加尾空格 | N1（:341）、N2（:379）+ C19b/C24/R5/S1/S1b/S3 | 8/3 |
| **M12** | `instance-collection.ts:74` | 写缝收 `next.slice(0,0)`（类型干净） | N1（:318）、N2、L1、L2、端点 3 条、集成 1 条 | 7/3 |

加粗为评审者自选（任务要求 ≥3 条含 M1）。**M11 第一版用 `if (false)` 得 `typecheck RC=2`，已弃用、不作判别力证据，由 M12 重做。**

**红因核对**：逐条 `grep -c '^AssertionError'` 恰等于失败数（7/4/6/6/3/3/7/3/6/8/7）；`TypeError|SyntaxError|PARSE_ERROR` 命中仅 2 次，均为 N1 源码注释第 320 行的「变成 TypeError」文字，非真实错误行。**无 PARSE_ERROR 冒充红**。

## 四、还原证明（`cmp` 逐字节，未用 `git checkout --` / `restore` / `stash`）

```
cmp routes/shared/instance-ops.ts             /tmp/mut-6-3/instance-ops.ts.bak             → OK
cmp client/settings/cost-panel-settings-card.tsx /tmp/mut-6-3/cost-panel-settings-card.tsx.bak → OK
cmp routes/instance-collection.ts             /tmp/mut-6-3/instance-collection.ts.bak      → OK
cmp client/settings/add-provider-dialog.tsx   /tmp/mut-6-3/add-provider-dialog.tsx.bak     → OK
cmp client/settings/config-provider-card.tsx  /tmp/mut-6-3/config-provider-card.tsx.bak    → OK
```

还原后工作区与开工基线逐字相同：`?? impl-6.3.md` + `?? add-instance-chain.spec.tsx`（另增本次评审的两份未跟踪产物）；`git diff --name-only -- packages/dsh-cost-panel/src | wc -l` = **0**。

## 五、门禁（还原后重跑一遍，六项全跑）

| 门禁 | 基线 RC | 还原后 RC |
|---|---|---|
| `typecheck` | 0 | 0 |
| `test` | 0（1300 passed / 48 files） | 0（1300 passed / 48 files） |
| `build` | 0 | 0 |
| `lint` | 0 | 0 |
| `fmt:check` | 0 | 0 |
| `check:repo` | 0 | 0 |

增量独立测量：`vitest run --exclude '**/add-instance-chain.spec.tsx'` → RC=0、**1298 passed / 47 files**，与回执「1298→1300（+2）」一致。

## 六、机械检查

| 检查 | 结果 |
|---|---|
| `src/` 零改动 | ✅ `git diff --name-only -- packages/dsh-cost-panel/src \| wc -l` = 0 |
| `tasks.md` 未动（不许勾选） | ✅ `git diff -- tasks.md` 空；`6.3` 仍为 `[ ]`（:150） |
| `R-1-CM-TYPE-2` 无 `as never` | ✅ 零命中（`RC=1`） |
| `TBD/TODO/FIXME/HACK/XXX` | ✅ 零命中 |
| 明文凭据 | ✅ 零命中（`credentialRef: ''` 为空串） |
| `.only/.skip/test.todo` | ✅ 零命中 |
| 测试位置 `R-1-CM-TEST-1` | ✅ `tests/client/components/settings/` 镜像 `src/client/components/settings/`；文件名 kebab-case（`R-1-CM-TEST-2`）；用例标题行为化（`R-1-CM-TEST-5`） |
| `any` 全形态 | ✅ 零；`as unknown as` 3 处（`node:http` 形状替身），同目录 settings 5 / instances 2 / integration 4，属既有惯例，不触 `R-1-CM-TYPE-1` |
| 跨文件重抄用例 | ✅ 无。N1/N2 与 D2/D3（替身 store）、instances.spec L1（端点单面）、instance-label（纯函数）**事实有交集、断言面不同**，且文件头注释与回执均明写分工 |
| `.log` 未 `git add` | ✅ `impl-6.3.log` 命中 `.gitignore:15 *.log`，保持未跟踪；本评审日志同样不入库 |

## 七、发现

**Blocker：0 条**

**Suggestion-1（回执措辞）**：M1 行的括号注「L1、L2…L6（`instance-label.spec`）」把 `instances.spec.ts` 的 L1 也算进了纯函数文件；实测 M1 红 = instance-label **L2–L6（5）** + instances.spec **L1（1）** + N2 = 7。表格数字对、归属注记错一处，正文 L86「纯函数 L1–L6 与端点 L1」才是准确表述。建议把表格括号注改成「instance-label L2–L6、instances L1」以免后续复核者按注记去错文件里找。

**Suggestion-2（helper 重复）**：`listOf`（:241）与 `entryOrderOf`（:248）与 `settings.spec.tsx:1108/1121` 逐字近似。当前合规（`R-1-CM-TEST-3` 只约束宿主替身进 `stubs/`），但 DOM 标记变更需两处同改。若后续再加链路 spec，可考虑提到共享 helper。

**Suggestion-3（规格固化点）**：N2:373 的 `=== 基名 + ' 2'` 与 instance-label.spec L2 同口径固化「起自 2」。这是规格本义、非脆弱断言，但若将来调整序号起点需同步两处；可在断言旁补一行注记指向 6.2 裁决。

**FYI-1**：N1/N2 的 `toBeDefined()` 守卫（:321/:356）虽在，但长度断言（:318/:355）排在其前，变异下先红的是长度断言；若将来有人删掉长度断言，`if (created === undefined) throw new Error(...)`（:323/:358）会退化为 `Error` 而非 `AssertionError`。当前不构成缺陷。

**FYI-2**：`created.id === 'inst-1'`（:324）依赖注入缝 `newInstanceId` 首次返回 `inst-1` 且与 seed 的 `inst-a/inst-b` 不撞，属白盒依赖；与既有 `instances.spec` 同法，可接受。

**FYI-3**：本 spec import 跨 `client/settings`、`client/behaviors`、`routes` 三面，落 `tests/client/components/settings/`。`R-1-CM-TEST-7` 只规定「只 import 单一面/单一 client 二级目录」的落点，对跨面文件无明文，`check:repo` 亦不报（RC=0）；按就近惯例放置可读，但该空白值得将来在标准里补一条。
