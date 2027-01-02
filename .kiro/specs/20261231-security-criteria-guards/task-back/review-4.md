---
VERDICT: APPROVED
TASK: 4
RC: 0
EVIDENCE: task-back/review-4.md
---

## 结论

按 kiro-review 复核整改版：B1 已关闭，判据、负例、条款与登记四处对齐，机械门禁全绿，四类（现五类）负例各只命中一条目标消息，无新增阻塞项，予以通过。

## 通过理由（逐条核对派发点名的判据）

1. **B1 已关闭**：新增 `isHomedirCall()`（`scripts/oxlint-plugin-dsh/r-test-isolation.mjs:110-116`）同时识别零参标识符 `homedir()` 与非计算成员 `*.homedir()`。用 `oxc-parser` 构造 ESTree 后直接驱动规则的 `create()` / `Program()` 实测：`writeFileSync(os.homedir(), 'x')` → `homeDir`；`writeFileSync(join(os.homedir(), 'a'), 'x')` → `homeDir`；裸 `homedir()` 仍 → `homeDir`；单参 `homedir(1)`、`join(homedir, 'x')`（未调用）→ 不报。条款（标准 05:90 与规则头:9）点名的 `os.homedir()` 形态现在真正被判据覆盖，无需改措辞。
2. **条款/规则头/登记一致**：三处仍分别表述同一口径（条款与规则头同文，门禁规范**零参 `homedir()`** 属同一形态的简写，不再与实现冲突）；`pnpm check:gov` RC=0（152 条规则）机械确认规则头与条款逐字一致。
3. **网络判定与写调用名单保留**：`isNetworkNode` 与 `network` 消息未改（`fetch`、`axios.get` 实测命中）；HEAD 版 21 个写调用名逐一保留，拆为单路径 15 / 双路径 6，合集仍 21。
4. **成员调用（含 `fs.promises`）**：`os.writeFileSync('/etc/a')`、`fs.promises.writeFile('/etc/b')` 均报 `absolutePath`；`fs.writeFileSync('/outside/…')` 负例命中。
5. **路径位置单/双参数**：单路径查第 0 个实参；`rename(tmpdir(), '/i')` 仅第 1 个绝对 → 命中；`rename('/g','/h')`、`cp('/p','/q')` 命中；读调用 `readFileSync('/v')` 不报。
6. **子树扫描形态**：零参 `homedir()` / `os.homedir()`、`'~/c'`、`` `/e` ``（无插值模板）、`'/etc/a'`、`'C:\\d'`、`'C:/d'` 全部命中；插值模板 `${tmpdir()}/f` 不判（非字面量，与条款「字面量」一致）。
7. **期望值比较不报**：`expect(x).toBe(homedir())` 零报告；全仓 `pnpm lint` RC=0，覆盖 `amr-config` / `dsh-home` / `store` / `editors-core` 等处同类写法；仓内除负例自身外无 `*.homedir()` 调用点，扩面未引入误报。
8. **临时目录派生不误报**：`mkdtempSync(join(tmpdir(), …))` 后 `join(dir, 'k')`、`join(tmpdir(), 'm')`、相对路径均零报告；25 个 `tmpdir()` 测试文件 lint 全绿。
9. **不判范围三处一致**：条款第 4 条、规则头第 10 行、`docs/门禁规范.md:40` 都列「变量赋值 / 函数返回值 / 条件推导」并写明未被自动保证；`const p='/l'; writeFileSync(p)` 与跨行 `homedir()` 变量实测零报告，与登记一致（未把静态判不出的说成已保证）。
10. **负例真实命中且只制造目标违规**：直接驱动规则跑 `scripts/rule-cases/r-test-isolation.cases.mjs` 六个案例 → `network` / `homeDir` / `homeDir` / `absolutePath` / `absolutePath` / `homeDir`，各 1 条，无第二条消息混入；新增第 6 例正是 `os.homedir()` 形态。按指令未跑会写共享夹具的 `check:rule-cases`（任务 5 正在同仓写文件），改以进程内驱动核验。
11. **全仓 lint 零违规与边界**：`pnpm lint` RC=0；任务 4 改动只在四个文件（规则、负例、标准 05、门禁规范），未越界——`docs/规范维护.md`、`docs/standards/10-*.md`、`scripts/check/r-gov/**` 属任务 5 的在写产物。
12. **占位与凭据**：四文件无 `TBD` / `TODO` / `FIXME` / `HACK` / `XXX`，无硬编码凭据；`impl-4.md` 已同步 `*.homedir()` 与第 6 例。

## 剩余非阻塞项（不构成整改要求，可留待后续）

- S1 · `fs['writeFileSync'](...)` 计算成员仍不判（`memberName` 对 `computed` 返回 `undefined`），条款「命名空间成员调用」未设此豁免。下次动该规则时建议识别字符串常量键，或在不判范围里点名该形态。
- S2 · 成员写调用按方法名匹配，`store.writeFileSync('/o', 'x')` 这类同名自定义方法同样会报（实测）。design 已列为可接受风险，条款用「`fs` 等命名空间成员调用」的「等」兜住。
- FYI · 裸 `'~'`（长度 1）报 `homeDir`，与 design「起始为 `~`」一致，但 Node 里 `'~'` 是普通文件名，属轻微过报；现仓无此写法。

## 机械检查

- Tests：本任务无包级测试面；`pnpm lint` RC=0、`pnpm check:gov` RC=0（152 条规则）、`pnpm check:docs` RC=0（12 项）、任务 4 四文件 `oxfmt --check` RC=0。
- 全仓 `pnpm fmt:check`：本次未单独复跑（同仓任务 5 的在写文件会污染结果）；父代理已跑得 RC=0，四文件单独校验通过。
- TBD/TODO grep：CLEAN；Secrets grep：CLEAN；Static checks：PASS。
- Boundary：WITHIN（四文件）；Boundary audit：CLEAN（扩面限于 `isHomedirCall()`，未引入跨边界耦合）。
- RED 证据：N/A（规则判据任务，取证方式为负例命中 + 全仓零违规）。

SUMMARY：`os.homedir()` 形态补齐后条款与判据一致、负例逐条命中、全仓门禁绿，通过。
