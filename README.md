# Hazel

Toggle, run and manage your [Hazel](https://www.noodlesoft.com/) rules and folders from Raycast.

_This is an unofficial extension and is not affiliated with Noodlesoft._

## Commands

- **Manage Rules** – Browse every monitored folder and its rules, search them, and filter by folder (⌘P). For the selected rule or folder:
  - Enable / Disable Rule (↵)
  - Run Rules in `<folder name>` (⌘R). If Hazel is stopped you get a "Start Hazel first" prompt instead, and nothing runs
  - Pause / Resume Folder (⌘⇧P)
  - Open Hazel (⌘O)
  - Show Folder in Finder (⌘⇧F)
  - Copy Rule Name (⌘⇧C)
  - Start / Stop Hazel (⌘⇧H)
  - Refresh (⌘⇧R)
- **Toggle Rule Processing** – Start or stop Hazel rule processing.
- **Run Rules on Finder Selection** – Run Hazel rules for the folders currently selected in Finder.

## Requirements

- macOS with [Hazel 6](https://www.noodlesoft.com/) installed (tested with Hazel 6.1.2).

## Permissions

On first use macOS asks whether Raycast may control Hazel (and Finder, for Run Rules on Finder Selection). Allow both. If you denied a prompt, re-enable it in System Settings → Privacy & Security → Automation → Raycast.

## Known behavior

- Running rules runs **every** rule of the folder, not a single rule. Hazel may still be processing after the "Rules triggered" toast appears.
- If the Hazel app window was quit, any command relaunches it hidden in the background. No window appears, and Hazel's rule engine keeps running either way.
- Hazel occasionally ignores a change. The extension re-reads the state afterwards and shows "Hazel didn't apply the change" when that happens.
- Run Rules on Finder Selection needs Finder to be the frontmost app, and never starts Hazel: if Hazel is stopped it shows "Start Hazel first". It only matches folders Hazel monitors directly. A subfolder of a monitored folder isn't matched; a selected file uses its containing folder.
