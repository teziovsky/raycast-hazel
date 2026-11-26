import { Action, ActionPanel, Icon, Keyboard, Toast, open, showInFinder, showToast } from "@raycast/api";
import type { MutatePromise } from "@raycast/utils";
import { HazelNotInstalledError, describeError } from "../lib/errors";
import { runFolder, setFolderPaused, setRuleEnabled, startHazel, stopHazel } from "../lib/hazel";
import { folderLabel } from "../lib/paths";
import { withFolderPaused, withRuleEnabled, withRunning } from "../lib/state";
import type { HazelFolder, HazelRule, HazelState } from "../lib/types";

export interface HazelOps {
  state: HazelState;
  mutate: MutatePromise<HazelState | undefined>;
  revalidate: () => void;
}

function optimistic(update: (s: HazelState) => HazelState) {
  return (data: HazelState | undefined) => (data ? update(data) : data);
}

function showStartHazelFirst(ops: HazelOps, message: string) {
  return showToast({
    style: Toast.Style.Failure,
    title: "Start Hazel first",
    message,
    primaryAction: {
      title: "Start Hazel",
      onAction: (toast) => {
        void toast.hide();
        void startHazelAction(ops);
      },
    },
  });
}

async function reportFailure(error: unknown, ops: HazelOps, canStart: boolean) {
  if (error instanceof HazelNotInstalledError) {
    await showToast({ style: Toast.Style.Failure, title: "Hazel isn't installed" });
    return;
  }
  const described = describeError(error);
  if (canStart && !ops.state.running && (described.kind === "not-applied" || described.kind === "unknown")) {
    await showStartHazelFirst(ops, "Hazel is stopped and can't apply changes.");
    return;
  }
  await showToast({ style: Toast.Style.Failure, title: described.title, message: described.message });
  if (described.kind === "not-found") ops.revalidate();
}

async function perform(
  ops: HazelOps,
  messages: { progress: string; success: string },
  write: () => Promise<void>,
  update: (s: HazelState) => HazelState,
  canStart = true,
) {
  const toast = await showToast({ style: Toast.Style.Animated, title: messages.progress });
  try {
    await ops.mutate(write(), { optimisticUpdate: optimistic(update) });
    toast.style = Toast.Style.Success;
    toast.title = messages.success;
  } catch (error) {
    await toast.hide();
    await reportFailure(error, ops, canStart);
  }
}

export function toggleRule(ops: HazelOps, folder: HazelFolder, rule: HazelRule) {
  const enabled = !rule.enabled;
  return perform(
    ops,
    { progress: enabled ? "Enabling rule…" : "Disabling rule…", success: enabled ? "Rule enabled" : "Rule disabled" },
    () => setRuleEnabled(folder.id, rule.id, enabled),
    (s) => withRuleEnabled(s, folder.id, rule.id, enabled),
  );
}

export function toggleFolderPaused(ops: HazelOps, folder: HazelFolder) {
  const paused = !folder.paused;
  return perform(
    ops,
    { progress: paused ? "Pausing folder…" : "Resuming folder…", success: paused ? "Folder paused" : "Folder resumed" },
    () => setFolderPaused(folder.id, paused),
    (s) => withFolderPaused(s, folder.id, paused),
  );
}

export function startHazelAction(ops: HazelOps) {
  return perform(
    ops,
    { progress: "Starting Hazel…", success: "Hazel started" },
    () => startHazel(),
    (s) => withRunning(s, true),
    false,
  );
}

export function stopHazelAction(ops: HazelOps) {
  return perform(
    ops,
    { progress: "Stopping Hazel…", success: "Hazel stopped" },
    () => stopHazel(),
    (s) => withRunning(s, false),
    false,
  );
}

async function runRules(ops: HazelOps, folder: HazelFolder, label: string) {
  if (!ops.state.running) {
    await showStartHazelFirst(ops, "Hazel is stopped and won't run rules.");
    return;
  }
  const toast = await showToast({ style: Toast.Style.Animated, title: `Running rules in ${label}…` });
  try {
    await runFolder(folder.id);
    toast.style = Toast.Style.Success;
    toast.title = "Rules triggered";
  } catch (error) {
    await toast.hide();
    await reportFailure(error, ops, true);
  }
}

export function StartHazelAction({ ops }: { ops: HazelOps }) {
  return <Action title="Start Hazel" icon={Icon.Play} onAction={() => startHazelAction(ops)} />;
}

export function RefreshAction({ ops }: { ops: HazelOps }) {
  return (
    <Action
      title="Refresh"
      icon={Icon.ArrowClockwise}
      shortcut={{ modifiers: ["cmd", "shift"], key: "r" }}
      onAction={() => ops.revalidate()}
    />
  );
}

export function RuleActions({
  ops,
  folder,
  rule,
  hazelPath,
}: {
  ops: HazelOps;
  folder: HazelFolder;
  rule: HazelRule;
  hazelPath?: string;
}) {
  const label = folderLabel(folder, ops.state.folders);
  return (
    <ActionPanel>
      <Action
        title={rule.enabled ? "Disable Rule" : "Enable Rule"}
        icon={rule.enabled ? Icon.Circle : Icon.CheckCircle}
        onAction={() => toggleRule(ops, folder, rule)}
      />
      <Action
        title={`Run Rules in ${label}`}
        icon={Icon.Play}
        // Common.Refresh is ⌘R, the shortcut the spec assigns to running rules (satisfies lint's prefer-common-shortcut).
        shortcut={Keyboard.Shortcut.Common.Refresh}
        onAction={() => runRules(ops, folder, label)}
      />
      <Action
        title={folder.paused ? `Resume ${label}` : `Pause ${label}`}
        icon={folder.paused ? Icon.Play : Icon.Pause}
        shortcut={{ modifiers: ["cmd", "shift"], key: "p" }}
        onAction={() => toggleFolderPaused(ops, folder)}
      />
      {hazelPath && (
        <Action
          title="Open Hazel"
          icon={Icon.AppWindow}
          shortcut={Keyboard.Shortcut.Common.Open}
          onAction={() => open(hazelPath)}
        />
      )}
      <Action
        title="Show Folder in Finder"
        icon={Icon.Finder}
        shortcut={{ modifiers: ["cmd", "shift"], key: "f" }}
        onAction={() => showInFinder(folder.path)}
      />
      <Action.CopyToClipboard title="Copy Rule Name" content={rule.name} shortcut={Keyboard.Shortcut.Common.Copy} />
      <Action
        title={ops.state.running ? "Stop Hazel" : "Start Hazel"}
        icon={ops.state.running ? Icon.Stop : Icon.Play}
        shortcut={{ modifiers: ["cmd", "shift"], key: "h" }}
        onAction={() => (ops.state.running ? stopHazelAction(ops) : startHazelAction(ops))}
      />
      <RefreshAction ops={ops} />
    </ActionPanel>
  );
}
