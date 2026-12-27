# dsh-session-notification

[简体中文](README.md) | English

A **session event sound notification** plugin (host + client) for the DeepSeek Harness Web GUI: when the main session and all of its subagents **settle as a whole tree** (a task has finished, whether
it succeeded or not), **ask you a question**, or **request approval**, it plays that event's sound in the browser. Each of the three events has its own switch; you can preview the sound, upload your
own mp3 to replace the built-in voice, and adjust the volume globally. **Sound only**: it creates no system notifications, page toasts, or title flashes.

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

Prerequisites: Node (`engines` allows `^22.19.0 || >=24.0.0`), pnpm 11.x, dsh CLI `>=0.2.2-rc.2 <0.3.0` (`dsh.engines.dsh` in `package.json`). `<dir>` is the package directory name under the
repository's `packages` directory (this package = `dsh-session-notification`). The first installation requires **restarting `dsh web`**; the plugin row is injected by the bundle patch at startup.

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-session-notification build

# 装进 dsh web profile（需 dsh CLI `>=0.2.2-rc.2 <0.3.0`）
dsh plugin --profile web add ./packages/dsh-session-notification

# 重启 dsh web 后打开 http://127.0.0.1:3080
# 设置 → 插件 →「声音提醒」卡 → 配置各类事件开关与音频
```

- `http://127.0.0.1:3080` is the default `dsh web` address; if the port is taken it uses another one (for example 3081), so follow the actual output.
- The steps above are the minimal path for installing just this package; use `pnpm install:local` from the repository root README to install all plugins at once (see
  [repository README](../../README.md)).
- Upgrading from older versions needs no manual `settings.yaml` migration: legacy keys are normalized or ignored when read, and the settings namespace stays the same.
- Rollback:

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-session-notification
```

### npm mode

After the plugin package is published to npm, run this from any directory (no local clone or build needed):

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-session-notification
```

Uninstall:

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-session-notification
```

## Features

- **Three events, independent switches**: sounds play for the whole session tree settling (a task has finished, regardless of success or failure), an agent question while waiting for your answer, and
  an agent approval request; all three are enabled by default, each with its own switch; turning a row off silences that event without affecting the others.
- **No separate sound for subagents**: subagent activity only counts toward its main session, so a single completion sound plays when the whole tree settles; subagent questions and approvals stay
  silent.
- **Built-in voice**: when an event switch is on, the package's voice mp3 for that event plays in the current interface language (one set in Chinese, one in English); if the voice cannot be fetched or
  decoded, that event stays silent with no error and no impact on other features, and there is no synthesized fallback.
- **Preview and upload**: every row keeps "Preview" and "Upload" next to its switch (no extra hint sentence); selecting a file uploads it immediately and the uploaded mp3 replaces the event's built-in
  voice, and "Clear" restores the built-in voice. Only mp3 files are accepted (≤ 2 MB); an invalid file shows an inline error and is not saved. During an upload, that row's "Preview" and "Upload" are
  disabled and the button shows "Uploading…", while other rows are unaffected; on success the row shows "Uploaded" (hover for the full file name) and "Clear", and on failure the buttons become
  clickable again with an inline error.
- **Volume**: a shared slider from 0 to 100 (reading with `%` and a "Restore default" button); dragging only updates the reading and draft, and the value takes effect only after clicking "Save"; the
  volume field has no hint sentence and the volume area has no separate "Preview" row.
- **First playback needs one user gesture**: click "Preview" on any event row in the settings page to unlock browser audio; after that arriving events play directly. If the browser blocks playback, it
  stays silent without an error.

## Configuration

Settings page → plugin configuration area "Sound alerts" card, or edit the `heavenzhen999-dsh-session-notification` namespace in `$DSH_HOME/settings.yaml` (`$DSH_HOME` defaults to `~/.dsh`; with a
custom `DSH_HOME` the path follows it):

| Field               | Type      | Default | Description                  |
| ------------------- | --------- | ------- | ---------------------------- |
| `volume`            | `number`  | `80`    | Master volume from 0 to 100. |
| `completed.enabled` | `boolean` | `true`  | Completion event switch.     |
| `question.enabled`  | `boolean` | `true`  | Question event switch.       |
| `approval.enabled`  | `boolean` | `true`  | Approval event switch.       |

```yaml
# dsh-session-notification 配置片段（$DSH_HOME/settings.yaml）
heavenzhen999-dsh-session-notification:
  volume: 80
  completed: { enabled: true }
  question: { enabled: true }
  approval: { enabled: true }
```

- Each event has only one `enabled` switch: turning it on plays the event's built-in voice, with no tone selection; turning it off mutes that event.
- Card edits stay in a draft and are written together when you click "Save"; an unsaved indicator is shown in the card header while changes are pending.

## Other

- This package registers **no** slash commands and exposes **no** model tools.
- Sound playback is self-contained: it does not depend on other sound plugins; see [Known limitations](../../docs/limits/session-notification.md) for coexistence advice with an identically named
  legacy plugin.
- Audio is played and stored only in the local browser (uploaded audio stays in browser storage); nothing is sent to a remote host.
