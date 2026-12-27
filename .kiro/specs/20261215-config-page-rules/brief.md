# Brief: 20261215-config-page-rules

## Problem

2026-12-15 定稿的 01 / 02 / 03 三屏稿面与现行配置页条款冲突，导致功能 spec `20261215-config-page-form-revision` 停在 design 之前、无法在不违反条款的前提下出设计。维护者在改条款或写实现时找不到一个既符合新稿又不打补丁的口径。

## Current State

- 稿面已有：Open Design 项目 `dsh-plugins` 的 01 / 02 / 03 三屏已按新口径定稿（00 底座操作行、02 自动读取、03 音量滑块）。
- 功能 spec `20261215-config-page-form-revision` 已生成 requirements（5 条），在 `/kiro-spec-design` 阶段发现下列冲突后停在 `requirements-generated`。
- 现行条款（`docs/standards/2-client-配置页形态.md`，均为人工判定、无 `check:repo` 机械判据）与新稿冲突面：
  - `R-2-CL-CFG-12`：配置字段只允许八种形态，滑块被明确列为违规控件；派生约束要求不可编辑字段呈不可用态、不得整字段隐藏。
  - `R-2-CL-CFG-19`：MCP 类配置页固定「参数 → 验证 → 状态」三段；「测试」按钮与状态展示分两行、不属同一行容器；状态段不被测试结果回填。
  - `R-2-CL-CFG-20`：状态段由徽章、状态点与一句状态说明构成。
  - `R-2-CL-CFG-21`：徽章取状态句首个分句。
  - `R-2-CL-CFG-22`：状态说明句须含一个可执行动作，进行中/现状描述不合规。
  - `R-2-CL-CFG-17`：「测试」以编辑区当前草稿值发起，不读已保存取值。
  - `R-2-CL-CFG-8`：每个配置项常驻「恢复默认」文字按钮；`R-2-CL-CFG-14` 的字段标签数与复位按钮数计数受其牵连。
- `R-2-CL-CFG-24`（操作行：标题行 + 描述行内状态点与状态句同行 + 右侧一枚动作按钮）与新稿一致，不属冲突面。
- `docs/standards/2-client-设计稿.md` 的字段几何条款只覆盖单行文本、数字、下拉、多行文本、布尔/勾选，滑块没有对应口径。
- `docs/standards/README.md` 登记条款区间与摘要，由 `pnpm check:standards` 与各文件头部、条款标题三处一致性判定。

## Desired Outcome

- 条款口径与新稿一致，`20261215-config-page-form-revision` 可继续 design / tasks / 实现而不违反条款：
  1. 滑块成为合法的配置字段形态，并在设计标准中有对应的几何与读数口径。
  2. MCP 配置页可用操作行描述行承载连接状态（状态点 + 状态句，无独立状态段与徽章）；测试结果与状态读数在同一描述行的呈现关系有明确规则；状态说明句的动作要求适用面同步收口。
  3. 无编辑区、由插件自动读取本机安装信息的插件：测试与保存以当场重新读取的最新配置为准，不读已保存快照、测试不写盘（保存仍是唯一写入口）。
  4. 不在页面呈现、但需持久化的内部配置值的归属有明确口径（不算配置项，或按选定口径写明），不受「每项配置带恢复默认」与「不可编辑字段须呈不可用态」直接约束。
- 规则面只改文档（条款正文与索引），`pnpm check:all` 9/9 保持绿。

## Approach

**单份规则面 spec，就地改写现行条款并同步索引。** 4 组冲突集中在 `2-client-配置页形态.md` 与 `2-client-设计稿.md` 两份标准文件，同属配置页形态一个领域，且功能 spec 只等这批口径收口；拆多份会重复编辑同一批条款并多次刷新索引。

- 不采用「给三屏开最小例外」：会留下两套并行口径（旧形态仍是标准、三屏例外），后续新页与人工判定都难落；00 操作行已经是 `R-2-CL-CFG-24` 的方向。
- 不改机械判据：冲突条款均为人工判定，`scripts/**` 零改动。
- 具体改写形态（哪些条款合并、是否新增条款与编号、旧口径括注）留到本 spec 的 requirements / design 阶段定。

## Scope

- **In**：`docs/standards/2-client-配置页形态.md` 的 `R-2-CL-CFG-8`、`-12`、`-14`、`-17`、`-19`、`-20`、`-21`、`-22`（以实际冲突为准，含新增/合并条款与编号区间）；`docs/standards/2-client-设计稿.md` 的滑块字段几何与读数口径；`docs/standards/README.md` 的条款区间与摘要；受影响条款的判定方式 / 负例复验 / 立据核查栏按规范口径同步。
- **Out**：功能实现（`20261215-config-page-form-revision` 承接）；`scripts/**` 判据与门禁改动；设计稿再生成与视觉取值；其余五屏配置页；`20261214-config-page-design-alignment` 的既有实现；需求 12 与 `R-1-CM-RT-2` / `-10`。

## Boundary Candidates

- **字段形态**：滑块纳入字段形态封闭集的写法，以及不在页面呈现的内部配置值的归属。
- **MCP 状态承载**：用操作行描述行替代独立状态段与徽章后，`-19/-20/-21/-22` 的改写或合并，以及测试结果与状态读数在同一描述行的优先关系。
- **测试与保存取值来源**：无编辑区插件以当场重新读取的最新配置为准（`-17` 口径），与「测试不写盘」的关系。
- **设计标准几何**：滑块（`input[type=range]` + 当前读数）的几何与宿主声明比对口径。

## Out of Boundary

- 共享层 `ActionRow` / `SettingsFieldRow` 的具体实现与 API（功能 spec 的 design 决定）。
- 人工判定条款的自动化判据（保持无门禁）。
- 稿面生成、像素级视觉回归。

## Upstream / Downstream

- **Upstream**：现行条款两份与 `docs/standards/README.md`、`docs/规范维护.md` 的条款维护口径、00 底座与 01 / 02 / 03 已定稿稿面。
- **Downstream**：`20261215-config-page-form-revision` 的 design / tasks / 实现按本 spec 收口后的条款编号与文字引用；后续新增配置页沿用新口径。

## Existing Spec Touchpoints

- **Extends**：无（规则面单独立项）。
- **Adjacent / Supersedes**：`20261211-config-page-basics-rules` 的条款口径（被新稿推翻的部分由本 spec 改写，`-24` 方向保留）；`20261215-config-page-form-revision`（被本 spec 阻塞，依赖本 spec 收口）；`20261214-config-page-design-alignment`（既有实现由功能 spec 承接迁移）。

## Constraints

- 规则面单独立项：本 spec 的提交只装规则修改（`docs/standards/**` 与索引；无 `scripts/**`），不与功能代码或版本发布混批。
- 规格产物只由 kiro 链路生成（`.kiro/specs/**` 的 requirements / design / tasks / ui-design 由 `/kiro-spec-*` 写）。
- `pnpm check:all` 9/9 绿；`pnpm check:standards` 的索引 / 区间 / 条目断言通过。
- 无新增依赖；不推远端（非部署）；验收命令输出 ≤40 行 + 退出码。
