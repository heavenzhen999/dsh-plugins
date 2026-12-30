# dsh-cost-panel

[简体中文](README.md) | English

Read-only usage and balance panel for the DeepSeek Harness Web GUI (a **host + client** plugin): the unit of configuration is a **Config Provider instance** — one instance = one associated DSH
provider + one quota kind + one set of three-window thresholds; the same provider can have multiple instances. A single instance quota strip sits permanently in the sidebar, the package configuration
page renders the instance list, and the model gets two read-only tools: `session_usage` (reads the current session's token usage) and `cost_route_pick` (reads the current quota-routing verdict).
**Display and readouts only**: no session usage is persisted, no amounts are output, no notifications, no alerts, no quota interception, no billing write-back.

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

Prerequisites: Node `^24.22.3 || >=26.13.1` (`package.json` `engines`), pnpm 11.x, dsh CLI `>=0.4.0-rc.1 <0.5.0` (`engines.dsh`). `<dir>` = the package directory name under the repository
`packages` directory (this package = `dsh-cost-panel`).

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-cost-panel build

# 装进 dsh web profile（需 dsh CLI `>=0.4.0-rc.1 <0.5.0`）
dsh plugin --profile web add ./packages/dsh-cost-panel
```

- **How it takes effect**: after the first install (or after changing the host half), **restart dsh web**, then open `http://127.0.0.1:3080`; after that, changing only the client half and rebuilding
  is hot-reloaded by the official `dsh-client-hmr` without a restart. `pnpm run dev:web` starts the dsh web shell and has **no effect** on repository plugins (it does not handle plugin build
  artifacts).
- **Rollback**:

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-cost-panel
```

See the [root README](../../README.md) for repository-wide one-step install / uninstall (`install:local` / `uninstall:local`).

### npm mode

After the plugin package is published to npm, run this from any directory (no local clone or build needed):

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-cost-panel
```

Uninstall:

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-cost-panel
```

## Features

### Sidebar instance quota strip

- The slot permanently hosts one **instance quota strip** (a fixed-height two-line 250×48 grid that does not grow with instance count): the first line shows the instance name and last refresh time,
  the second line shows the remaining quota of each window for that instance; with multiple instances they rotate within the **same strip**, which marks the current position and total count.
- The card face has two forms by the instance's quota kind (`kind`): amount-based (DeepSeek / OpenRouter) shows absolute balance and remaining ratio per window; subscription-window-based (OpenCode Go
  / Command Code / Open Design) shows only each window's used percentage and reset time. The current billing tier (`flat` / peak / off-peak) is determined by the host from the time.
- Clicking the strip opens the **instance detail dialog**: it lists the instance's provider name, quota kind, quota verdict, three-window thresholds and last refresh time, with a "刷新余额" (refresh
  balances) button at the foot (full refresh); each section's refresh time comes from that instance's own fetch time, with no synchronized header time.
- The same instance shows byte-identical readings on all three surfaces — strip, detail dialog and settings card; non-`ok` verdicts never land a numeric value on any surface, and the failure reason
  appears only in the strip and detail dialog, which have room for it.
- When data is unavailable, show the em dash `—` or a reason sentence (`余额获取失败` / `无公开余额接口` / `未配置凭据`), **never `0`**, and no danger color; broken instances are excluded from the fetch queue and keep
  an empty balance slot.
- Both refresh triggers exist and fetch per instance: scheduled (`refreshMs`) and manual (the strip's / detail dialog's "刷新余额", full); a single instance's failure affects only its own verdict and does
  not hold up other instances.
- The collapsed sidebar (`wide=false`) does not render the strip; logged in [Known limitations](../../docs/limits/cost-panel.md).
- Read-only display: this package **does not** top up, debit, or rewrite any billing data.

### Settings card

- This package's configuration page renders an **instance list** plus an "add instance" entry; with zero instances it is an empty state with that entry. The unit of configuration is the instance (one
  card = one instance); the same provider can have any number of instances, each with its own thresholds.
- Instance card: the title is the instance name (falling back to the provider name when empty), and the second line has two segments, "current value + thresholds" — the current value is the instance's
  `quota` (`—` when there is no data), and the thresholds are the lower bounds of remaining percentage for three windows (`5h` / week / month), editable inline. Provider and quota kind are immutable
  after creation; to change them you must delete and recreate.
- Adding an instance uses a two-step dialog: the first step picks a currently configured DSH provider, the second picks a quota kind; both are required. When the name is missing, the base name is the
  provider brand; duplicates under the same provider get ` 2`, ` 3`… appended.
- Two entries share the foot of the instance list: "add instance" uses the two-step dialog above, while "Quick add" refreshes `/state` first and then opens a dialog listing only the channels the host can **determine** a reading scheme for (official channels by official identity; custom channels only when the address exactly matches a registered official endpoint; proxies / self-hosted gateways, empty and ambiguous addresses are left out), all selected by default and individually deselectable. On confirm the selected instances are created one by one in list order: when all succeed the dialog closes and the instance list refreshes; on partial failure the dialog stays open, names the failed entries and allows confirming again to retry; nothing can be submitted with an empty selection or while creating. Cancelling / closing creates no instance and changes no configuration; existing instances and the manual entry are unaffected.
- Credentials are **not on the instance**: neither the settings card nor the instance card has credential inputs, credential status marks, or an entry into a credential screen. Credentials are
  discovered automatically through host services — the discovery probe reads the channel's `apiKeyEnv` reference name from the redacted settings projection and resolves it with
  `credentials.resolve(ref)`; multiple instances of the same provider share that provider's single credential in the DSH model configuration and give the same quota verdict. The only exception is
  open-design: it does not use the host credential service and only reads the local AMR profile's `profiles.prod.controlKey` (`source: 'amr-profile'`).
- Credential status (`configured` / `source` / `masked` / `writable`) comes entirely from the host `credentials.describe(ref)`, except the open-design AMR synthetic entry (`amr-profile` /
  `masked: null` / not writable); `masked` is supplied by the host and is `null` when unavailable.
- Broken state: when the channel (DSH provider) associated with an instance disappears on the DSH side, the card stays and is marked "已损坏" (broken) — content editing is disabled, only deletion
  remains, and the card explains that fixing the provider on the DSH side restores it automatically; recovery needs no user action.
- Deletion removes only the target instance; other instances keep their readings; deleting down to zero returns to the empty state.

### Model tools

- `session_usage`: read-only read of the current session's four token buckets (uncached input / cache read / cache write / output), cumulative reasoning, and the `reasoning/output` ratio, plus
  `coverage` metadata saying whether that ratio is trustworthy. Readings **exclude pricing and amounts** and offer no time-window / turn / model filters. Optionally include descendant sessions
  (`scope='session-with-subagents'`) or return the delta since the previous call in this session (`mode='delta'`); read-only with no side effects — no network requests, no disk writes.
- `cost_route_pick`: read-only read of the current quota-routing verdict (which tier to use); it recommends one entry by descending order of the settings-page priority list and explains why the
  remaining entries were not chosen; missing data and explicit unavailability are expressed separately. Threshold and unavailable modes are judged by each instance's own configured limit mode;
  read-only — no network requests, no disk writes, no refresh, no re-evaluation.
- This package has **no** write tools and registers no slash commands.

## Configuration

**The single source of truth for instances and routing is the host persistence domain `cost_panel`**: version 1, single table `state`, unique key `current`, holding two optional fields
`configProviders` and `route` (a missing field means never persisted, strictly distinct from a persisted empty array / empty map). The write path validates with zod and writes asynchronously; after
success the data is immediately readable, and **instances and routing are no longer written back into plugin configuration and no longer remount the plugin**. Not-ready / invalid-shape / backend
persistence failures propagate unchanged; endpoints return `500 write-failed` and the previous valid data is not overwritten. When the host does not provide the service, the package degrades to
read-only: reads fall back to the projection of legacy configuration keys and every write fails; when the service appears later, the next read opens the domain lazily and restores reads and writes
(see [Known limitations](../../docs/limits/cost-panel.md)).

settings namespace = `dsh-cost-panel`. **Plugin configuration keeps only legacy migration keys and the host-side refresh parameter**: when the domain is empty and legacy configuration still has
`configProviders` / `route`, values are normalized into a domain record and persisted first; only then are those two legacy keys cleared (a failed clear only warns, the domain remains authoritative,
and it is retried on the next startup or successful write; that clear goes through host reconciliation and remounts the plugin once). Legacy `providers` rows are kept for migration only and are never
migrated, retired or rewritten.

### Domain record fields (`cost_panel` `state/current`)

- **`configProviders`**
  - Type：object[]
  - Default：field absent = not persisted
  - Description：Instance array. **A missing field != an empty array**: when missing, instances are generated from legacy `providers` rows by the existing rules; `[]` = the user deleted them all
- **`configProviders[].id`**
  - Type：string
  - Default：none (required)
  - Description：Stable id, not reused after deletion; migrated instances get `legacy-<providerId>`
- **`configProviders[].label`**
  - Type：string
  - Default：`''`
  - Description：Instance name; empty string = unnamed (display falls back to the provider name); whitespace-only counts as "the user gave a name" and is saved as-is
- **`configProviders[].sourceProviderId`**
  - Type：`ChannelId`
  - Default：none (required)
  - Description：Associated DSH provider channel id (any non-empty string), immutable after creation
- **`configProviders[].kind`**
  - Type：`ConfigProviderKind`
  - Default：none (required)
  - Description：Quota kind (one of five schemes), immutable after creation
- **`configProviders[].thresholds`**
  - Type：object
  - Default：`{ rolling: 20, weekly: 10, monthly: 10 }`
  - Description：Three-window **remaining** percentage lower bounds (strictly below means unavailable), each clamped to `[0,100]`
- **`route`**
  - Type：object
  - Default：field absent = default routing
  - Description：Entry array order is priority; orphan keys in the limit-mode map (deleted instances) are preserved as-is, in the same record and written together with `configProviders`

### Plugin configuration keys (settings namespace `dsh-cost-panel`)

- **`configProviders`**
  - Type：object[]
  - Default：`[]` (schema default; legacy-key import still uses the loader's raw config presence)
  - Description：**Legacy upgrade key**: imported once only when the domain is empty on first enable, cleared after successful persistence, and no longer read/written after that
- **`route`**
  - Type：object
  - Default：schema default empty route (missing raw key = no import)
  - Description：**Legacy upgrade key**: same as above
- **`providers.<id>.apiKey`**
  - Type：string (`secret`)
  - Default：`''`
  - Description：Legacy row key: used by the migration gate and backoff signature digest; fetch credentials go through the host credential service (the scheduler default resolver falls back to it only
    when not injected). The `role('secret')` declaration keeps plaintext out of the settings snapshot
- **`providers.<id>.baseUrl`**
  - Type：string
  - Default：`''`
  - Description：Legacy row key with no read point: it only participates in the migration gate; billing endpoints now come from the discovery probe's settings projection `baseURL`
- **`refreshMs`**
  - Type：number
  - Default：`300000`
  - Description：Balance refresh interval, clamped to `[30000, 3600000]`

- Default sources = the `DEFAULT_*` constants in `src/shared/config.ts` and the schema `.default(...)` in `src/host/behaviors/config.ts` and `src/host/behaviors/storage-domain.ts`; the settings card
  does not keep a second copy
- **Legacy `providers` editable fields have no card write surface after instantiation**: `warnThreshold` / `lowThresholdPercent` / `progress.dimension` / `quota.*` are still read (consumed by progress
  dimensions and quota-routing thresholds); to change them, edit the host provider configuration (the profile's `cordis.patch.yml`, effective through the settings service). Per-instance thresholds
  belong on the instance
- **Removed keys are not migrated**: `idleBusy`, `priceTable`, `priceOverrides`, and the removed `enabled`, `forceInCarousel`, `autoDisabledAt` / `autoDisableReason`, top-level `autoDisable`
  and per-provider `progress.show` (progress bar visibility). Residual entries in old configuration files **do not fail or crash**; they are passed through by the schema and ignored, and have no read
  point

## Other

- Privacy boundary: reads local runtime data only; does not read session JSONL and uploads nothing.
- Credentials are always discovered automatically; neither the settings card nor the instance card offers credential inputs, and plaintext credentials never enter the settings snapshot.
