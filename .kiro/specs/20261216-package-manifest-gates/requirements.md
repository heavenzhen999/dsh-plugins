# 需求文档

## 引言

本 spec 修订 package.json 相关的四条规则条款并新增一条发布结构扫描条款：放行公开清单所需导出与文件条目、允许根 `LICENSE`、以顶层 `engines.dsh` 为唯一兼容声明口径、禁止插件包保留 `./src/*` 源码导出与旧嵌套引擎字段，并让门禁对 8 个插件包的发布字段及配套文件给出可定位的违规报错。本 spec 只改规则面，不改 `packages/**`、`docs/todo/**` 或任何许可证、图标、截图资产，也不执行发布动作。

## 边界上下文（可选）

- **范围内**：`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-2/8/10/11` 修订与新增 package.json 发布结构扫描条款；`scripts/check-repo.mjs` 对应判据与负例复验；`docs/门禁规范.md` 及必要的条款索引 / 计数同步。
- **范围外**：8 个插件包的 `package.json` 实际字段值、MIT `LICENSE` 文件、图标、`screenshots.json`、`locale` / `package.json` 描述文案与 `docs/todo` 条目（由后续功能面 spec `20261216-plugin-publish-metadata` 承接）；实际 npm publish、GitHub Release、dshmarket / awesome-dsh-plugin 收录；README 本体改写；宿主代码与界面。
- **相邻期望**：功能面 spec 依赖本 spec 放行公开清单字段并受新扫描规则约束；当前阶段 8 个插件包保留 `private: true`，等真正发布时再另立规则变更解除。

## 需求

### 需求 1：公开导出键集且不发布源码

**目标：** 作为插件作者，我希望公开包不再被要求导出源码，同时保留必要产物与 locale 导出，以便发布包只携带运行所需内容。

#### 验收标准

1. 当非共享插件包的 `exports` 只包含其包形态的产物入口键（`.`，双侧包另含 `./client`）、`./package.json` 与按需的 `./locale/*.json` 时，`R-1-CM-RT-2` 门禁应当不报违规。
2. 如果非共享插件包的 `exports` 出现 `./src/*`，那么 `R-1-CM-RT-2` 门禁应当报违规。
3. 当产物入口键 `.`（以及双侧包的 `./client`）缺少 `types` / `default` 或指向错误产物时，`R-1-CM-RT-2` 门禁应当继续报违规。
4. 当非共享插件包存在 `locale/` 目录时，`R-1-CM-RT-2` 门禁应当要求声明 `./locale/*.json` 且目标值为 `./locale/*.json`；不存在 `locale/` 目录时应当不强制该键。
5. 当共享库包 `dsh-plugin-shared` 的 `exports` 直指 `./src/**` 时，`R-1-CM-RT-2` 门禁应当保持既有放行口径，不受本需求影响。
6. 当非共享插件包的 `exports` 出现允许集之外的任意键时，`R-1-CM-RT-2` 门禁应当报违规。

### 需求 2：公开文件白名单与根 LICENSE

**目标：** 作为插件作者，我希望把许可证、图标与截图清单等公开文件列入打包清单且不被误报，同时继续阻止源码和测试进入发布包。

#### 验收标准

1. 当插件包的 `files` 包含 `lib`、`cordis.patch.yml`、`README.md`、`locale`、`LICENSE`、`icon.svg`、`screenshots.json`、`assets` 或 `SKILL.md` 时，`R-1-CM-RT-10` 门禁应当不报违规。
2. 如果插件包的 `files` 出现 `src`、`tests` 或其他允许集之外的条目，那么 `R-1-CM-RT-10` 门禁应当报违规。
3. 当仓库根存在 `LICENSE` 文件时，`R-1-CM-RT-11` 的根目录白名单应当放行它，不报违规。
4. 当仓库根出现白名单之外的根级文件或一级目录时，`R-1-CM-RT-11` 门禁应当继续报违规。

### 需求 3：顶层 engines.dsh 为唯一兼容声明口径

**目标：** 作为发布维护者，我希望兼容范围声明落在宿主实际读取的位置，使宿主与市场能识别插件的 DSH 兼容区间。

#### 验收标准

1. 当插件包在顶层 `engines.dsh` 声明全仓统一范围 `>=0.2.2-rc.2 <0.3.0` 时，`R-1-CM-RT-8` 门禁应当认可该声明。
2. 如果插件包只在 `dsh.engines.dsh` 声明兼容范围而缺少顶层 `engines.dsh`，那么 `R-1-CM-RT-8` 门禁应当报违规。
3. 如果插件包的 `dsh` 对象仍包含 `dsh.engines`（含 `dsh.engines.dsh`），那么 `R-1-CM-RT-8` 门禁应当报违规。
4. 当插件包顶层 `engines.dsh` 的取值偏离全仓统一范围时，`R-1-CM-RT-8` 门禁应当报违规。
5. 当共享库包 `dsh-plugin-shared` 未声明 `engines.dsh` 时，门禁应当不因本需求对其报违规。

### 需求 4：package.json 发布字段结构扫描

**目标：** 作为发布维护者，我希望门禁能一次报出不完整或取值不符合发布约定的插件包清单，避免到真正发布时才发现缺字段。

#### 验收标准

1. 当带 `dsh.bundle` 的插件包缺少 `description`、`license`、`repository`、`homepage`、`keywords`、`publishConfig`、`dsh.manifestVersion`、`dsh.client.platform` 或顶层 `icon` 任一发布字段时，新增结构扫描应当报出定位到该包 `package.json` 的违规。
2. 当插件包的 `license` 不是 `MIT` 时，结构扫描应当报违规。
3. 当插件包的 `repository` 不是指向 `heavenzhen999/dsh-plugins` 的规范 Git 地址，或 `repository.directory` 不等于 `packages/<包目录名>` 时，结构扫描应当报违规。
4. 当插件包的 `homepage` 不是非空 https 地址、`keywords` 不是非空字符串数组，或 `publishConfig` 未同时声明 `access: "public"` 与 npm 官方 registry 时，结构扫描应当报违规。
5. 当插件包的 `dsh.manifestVersion` 不等于 `1` 或 `dsh.client.platform` 不等于 `"web"` 时，结构扫描应当报违规。
6. 当插件包未保持 `private: true` 时，结构扫描应当报违规；共享库包 `dsh-plugin-shared` 也应当保持 `private: true`，但不因缺少发布字段被报违规。

### 需求 5：发布文件与声明的一致性扫描

**目标：** 作为发布维护者，我希望清单声明的图标、许可证与截图文件真实存在且可打包，避免发布包出现失效引用。

#### 验收标准

1. 当插件包声明顶层 `icon` 时，结构扫描应当要求 `icon` 为包内相对路径、对应文件存在、扩展名属于 SVG / PNG / JPEG / WebP、文件不超过 256 KiB，并且该文件列入 `files`。
2. 当插件包缺少包根 `LICENSE` 文件或 `LICENSE` 未列入 `files` 时，结构扫描应当报违规。
3. 当插件包缺少 `screenshots.json`，或其内容不是 1–8 条有效截图路径 / https 地址时，结构扫描应当报违规。
4. 当 `screenshots.json` 的相对路径跳出包目录或指向不存在的文件，或绝对地址不是 GitHub 托管的 https 地址时，结构扫描应当报违规。
5. 当仓库根缺少 `LICENSE` 文件时，结构扫描应当报违规。

### 需求 6：规则记录、门禁登记与负例复验同步

**目标：** 作为维护规范的人，我希望条款、判据与登记表同步更新，使规则文档和实际门禁不会各说一套。

#### 验收标准

1. 当规则面修订完成时，`docs/standards/1-common-工程基线.md` 中 `R-1-CM-RT-2/8/10/11` 的条款正文、判定方式与负例复验应当与新判据逐条一致，并写明新增的发布结构扫描条款。
2. 当新增或修订条款落地时，`docs/门禁规范.md` 的归属表与条款索引应当同步登记，使每条规则都能查到对应门禁入口。
3. 对每条新增或修订规则，应当完成「注入违规 → 门禁报错 → 恢复 → 门禁归零」的负例复验，并在对应条款的负例复验段记录消息与结果。
4. 当规则面与配套功能面改动都在最终分支时，`pnpm check:all` 应当 9/9 通过并以退出码 0 结束；若规则提交单看因功能面尚未迁移而出现预期失败，提交说明应当写明由后续提交承接。
5. 当门禁命中违规时，输出应当沿用 `<文件>[:<行>]: <条款编号>: <消息>` 形态并返回退出码 1；全部通过时返回退出码 0。
6. 本 spec 的交付范围应当只包含规则面文件，不包含 `packages/**`、`docs/todo/**` 或许可证 / 图标 / 截图资产。
