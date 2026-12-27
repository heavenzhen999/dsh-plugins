# T7.2 回执：装进宿主（落位 / 并存 / 读写 / 停用面）

**结论：票面要求逐项有结论，主判据（1.1 / 1.2 / 1.3 / 1.4 / 4.3 / 4.4）实机通过；两条只到组件级（1.5 前半、10.3）；两条按 D-01 记未核过 / 承接（1.5 后半、10.2）并进 8.1 未满足清单。**

逐项读数与重放命令见 `task-back/verify-host.md`（本票的可观察完成物）。读数落盘：`task-back/logs/T7.2-settings-tests.log`、`task-back/logs/T7.2-shared-page-spec.log`。

## 本票实际动作

1. 装宿主：`dsh plugin add` 装入三包构建产物到 `DSH_HOME=$HOME/.dsh-plugins-workspace` 的 `web` profile（figma 0.5.0 / open-in-editor 0.13.0 / git-worktree 0.15.0），复核 `lib/client.js` 的 `plugins.bundle.config` 命中 5 / 4 / 3、旧子槽字面量 0。
2. 用户重启宿主（3081）后逐项核对：三包详情页落位、聚合 Tab 并存、草稿与保存、底部单键、保存失败面。
3. 停用面按票面口径拆两半：实机不可达的两半如实记未核过，组件级那两半以 `dsh-plugin-shared` 的 `plugin-config-page.spec.tsx:300-317` 为证据，并重跑三包 settings spec 取新鲜读数（41 例全绿）。

## 偏差与处置

- **无实现改动**：本票不动 `src/**`，只做装宿主与读数（`_Boundary: 宿主运行实例`）。
- 试写保存失败面时曾临时把 `profiles/web` 目录置为 `0555`，已还原 `0755`；`cordis.patch.yml` 用开工前备份还原，md5 回到 `67d75575d88f85d5bd06c6659285d330`（明细见 `verify-host.md` 末节）。
- 8.1 收口须点名：1.5 后半、10.2（承接 `docs/todo/20261203-配置页迁移差异.md` 的 `D-01`）。
