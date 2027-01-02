# dsh-session-notification

[简体中文](README.md) | English

A **session event reminder** plugin (host + client) for the DeepSeek Harness Web GUI: reminder decisions are made in the host process, and pages only play sounds and raise system notifications — when the main session and all of its subagents **settle as a whole tree** (a task has
finished: success, error and blocked still remind, an aborted turn stays silent), **ask you a question**, or **request approval**, the plugin reminds you, with optional waiting for background jobs and subagents, repeat reminders for unhandled requests, system notifications, and multiple quiet-hour ranges. Decisions do not depend on page state: multiple open pages do not ring twice, and decisions, repeat reminders and system notifications keep working while every page is closed. Nine configuration fields; the three events each have their own switch; you can preview the sound, upload your own mp3 to replace the built-in voice, and adjust the volume globally.

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

Prerequisites: Node (`engines` requires `^24.22.3 || >=26.13.1`), pnpm 11.x, dsh CLI `>=0.4.0-rc.1 <0.5.0` (`engines.dsh` in `package.json`). `<dir>` is the package directory name under the
repository's `packages` directory (this package = `dsh-session-notification`). The first installation requires **restarting `dsh web`**; the plugin row is injected by the bundle patch at startup.

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-session-notification build

# 装进 dsh web profile（需 dsh CLI `>=0.4.0-rc.1 <0.5.0`）
dsh plugin --profile web add ./packages/dsh-session-notification

# 重启 dsh web 后打开 http://127.0.0.1:3080
# 设置 → 插件 →「声音提醒」卡 → 配置各类事件开关与音频
```

- `http://127.0.0.1:3080` is the default `dsh web` address; if the port is taken it uses another one (for example 3081), so follow the actual output.
- The steps above are the minimal path for installing just this package; use `pnpm install:local` from the repository root README to install all plugins at once (see
  [repository README](../../README.md)).
- Upgrading from older versions needs no manual `settings.yaml` migration: legacy keys are normalized or ignored when read, and the settings namespace stays the same; missing new fields fall back to their default values.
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

- **Host-side decisions, one ring for many pages**: reminder decisions happen in the host process; pages only play sounds and raise system notifications from event-stream frames. Multiple open pages do not ring twice, and decisions, repeat reminders and system notifications keep working while every page is closed.
- **Three events, independent switches**: the whole session tree settling (success, error and blocked remind, an aborted turn stays silent), an agent question (waiting for your answer), and an agent approval request each have a switch; turning a row off means that event does not remind, without affecting the others.
- **No separate sound for subagents**: only events originating from a main session take part in decisions; a subagent's own busy/idle state, questions and approvals do not remind separately, and its activity only counts toward its main session's completion decision.
- **Completion reminders can wait**: with "Wait for background jobs" on, the completion decision waits for that session's background jobs to finish, for at most 30 seconds; with "Wait for subagents" on, it waits until every subagent has finished. The initial settle windows stay 250 ms (no descendants, or waiting for subagents off) / 1200 ms (with descendants and waiting for subagents on). Once the last wait condition clears or the background wait times out, a 1200 ms settle period follows; the reminder fires at its end only if the main session has not started running again and no running subagent or non-timed-out background job remains. Jobs that timed out are excluded by jobId and no longer trigger waiting or repeat reminders, while background jobs that appear after the timeout are still waited for. If the main session starts running again during waiting or the settle period, the round is cancelled; one idle stretch rings at most once.
- **Repeat reminders for unhandled requests**: questions and approvals remind again at the configured interval (5 / 10 / 15 / 30 minutes) after they appear, and stop once the request is answered, rejected, or cancelled; a new request that replaces an old one resets the timer. Completion events do not repeat.
- **System notifications**: when on, every qualifying reminder raises both a sound and a system notification — a desktop system notification on the desktop app, a browser notification on the web — and clicking the notification returns to the corresponding session (clicks are ignored if the session no longer exists). The notification title stays fixed at `DeepSeek Harness`. With a normalized session title the body uses the session-title and event template; completed notifications further distinguish the normalized reason (success, error, blocked), while an aborted turn stays silent with no sound or notification. When the title is missing, unreadable, or unavailable, the body falls back to the fixed wording for that event and reason. The title and reason apply only to the notification channel and never change sound triggering or playback, so a completed session you are currently viewing still plays its sound; notification content contains only the session title and reminder-type text, never message bodies, paths or credentials. When no `role=notify` page connection exists or delivery to the page fails, the host falls back to a native notification (Electron notification first, then the macOS / Linux / Windows command bridge); if neither is available or notification permission is missing, the reminder is skipped silently without affecting the sound. Reminders raised while every page is closed take exactly this native fallback path.
- **Quiet hours**: set multiple `HH:MM-HH:MM` ranges; any match silences every channel (sound, system notifications, and repeat reminders), and ranges may cross midnight (for example 23:00-08:00 covers 23:00 today through 08:00 the next day). Events suppressed during a range are not delivered afterwards.
- **Built-in voice**: plays the package's voice for that event in the current interface language (one set in Chinese, one in English); if the voice cannot be fetched or decoded, that event stays silent with no error and no impact on other features.
- **Preview and upload**: every row keeps "Preview" and "Upload" next to its switch; selecting a file uploads it immediately and the uploaded mp3 replaces the event's built-in voice, and "Clear" restores the built-in voice. Only mp3 files are accepted (≤ 2 MB); an invalid file shows an inline error and is not saved.
- **Volume and draft**: a shared slider from 0 to 100 (reading with `%`); edits only update the draft, and values take effect after clicking "Save"; every field has a "Restore default" text button.
- **First playback needs one user gesture**: click "Preview" on any event row in the settings page to unlock browser audio; after that arriving events play directly. If the browser blocks playback, it stays silent without an error.

## Configuration

Settings page → plugin configuration area "Sound alerts" card, or edit the `heavenzhen999-dsh-session-notification` namespace in `$DSH_HOME/settings.yaml` (`$DSH_HOME` defaults to `~/.dsh`; with a
custom `DSH_HOME` the path follows it):

| Field                   | Type      | Default | Description                                                                                   |
| ----------------------- | --------- | ------- | --------------------------------------------------------------------------------------------- |
| `volume`                | `number`  | `80`    | Master volume from 0 to 100.                                                                  |
| `completed.enabled`     | `boolean` | `true`  | Completion event switch.                                                                      |
| `question.enabled`      | `boolean` | `true`  | Question event switch.                                                                        |
| `approval.enabled`      | `boolean` | `true`  | Approval event switch.                                                                        |
| `waitForBackground`     | `boolean` | `true`  | Completion reminders wait for background jobs, for at most 30 seconds.                        |
| `waitForSubagents`      | `boolean` | `true`  | Completion reminders wait until every subagent has finished.                                  |
| `repeatIntervalMinutes` | `number`  | `10`    | Repeat reminder interval in minutes: `0` disables it, otherwise `5` / `10` / `15` / `30`.    |
| `systemNotification`    | `boolean` | `true`  | System notification switch (desktop system notification / browser notification on the web).   |
| `quietHours`            | `string`  | `''`    | Quiet hours, one `HH:MM-HH:MM` range per line, may cross midnight; empty disables silencing.  |

```yaml
# dsh-session-notification 配置片段（$DSH_HOME/settings.yaml）
heavenzhen999-dsh-session-notification:
  volume: 80
  completed: { enabled: true }
  question: { enabled: true }
  approval: { enabled: true }
  waitForBackground: true
  waitForSubagents: true
  repeatIntervalMinutes: 10
  systemNotification: true
  quietHours: ''
```

- Each event has only one `enabled` switch: turning it on plays the event's built-in voice, with no tone selection; turning it off mutes that event.
- Card edits stay in a draft and are written together when you click "Save"; an unsaved indicator is shown in the card header while changes are pending; quiet-hour lines with a malformed format or equal start and end show an inline error and are not written into the saved value.

## Other

- This package registers **no** slash commands and exposes **no** model tools.
- Reminder decisions run in the host process while playback and system notifications run in the client; the two `/host` endpoints (voice and event stream) are served by the host web server, and the event-stream endpoint only accepts loopback requests.
- Sounds and notifications are self-contained: no dependency on other reminder plugins; see [Known limitations](../../docs/limits/session-notification.md) for coexistence advice with an identically named
  legacy plugin.
- Audio is played and stored only in the local browser (uploaded audio stays in browser storage); nothing is sent to a remote host.
