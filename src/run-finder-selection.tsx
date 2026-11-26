import { Toast, getFrontmostApplication, getSelectedFinderItems, open, showHUD, showToast } from "@raycast/api";
import { runAppleScript } from "@raycast/utils";
import { statSync } from "node:fs";
import { HazelNotInstalledError, describeError } from "./lib/errors";
import { AUTOMATION_SETTINGS_URL, getState, runFolder } from "./lib/hazel";
import { folderLabel } from "./lib/paths";
import { type SelectedItem, resolveRunTargets, unmatchedFolderName } from "./lib/selection";

const FINDER_BUNDLE_ID = "com.apple.finder";

const FRONT_WINDOW_FOLDER = `tell application "Finder"
  if (count of Finder windows) is 0 then return ""
  return POSIX path of (target of front window as alias)
end tell`;

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

class FinderPermissionError extends Error {}

// Only a permission error is surfaced. Any other failure (front window is Recents, AirDrop, a search, ...) means
// there is no folder target.
async function getFrontWindowFolder(): Promise<SelectedItem[]> {
  try {
    const path = (await runAppleScript(FRONT_WINDOW_FOLDER)).trim();
    return path ? [{ path, isDirectory: true }] : [];
  } catch (error) {
    if (describeError(error).kind === "permission") throw new FinderPermissionError();
    return [];
  }
}

async function isFinderFrontmost(): Promise<boolean> {
  try {
    return (await getFrontmostApplication()).bundleId === FINDER_BUNDLE_ID;
  } catch {
    return false;
  }
}

// The selection and the front-window fallback are only trusted while Finder is frontmost; otherwise the front
// Finder window may be a background window the user didn't point at.
async function getItems(): Promise<SelectedItem[]> {
  if (!(await isFinderFrontmost())) return [];
  try {
    const selected = await getSelectedFinderItems();
    if (selected.length > 0) return selected.map((i) => ({ path: i.path, isDirectory: isDirectory(i.path) }));
  } catch {
    // Nothing selected; fall back to the front window.
  }
  return getFrontWindowFolder();
}

export default async function Command() {
  try {
    const items = await getItems();
    if (items.length === 0) {
      await showHUD("Select a folder in Finder");
      return;
    }
    const { running, folders } = await getState();
    const { targets, unmatched } = resolveRunTargets(items, folders);
    if (targets.length === 0) {
      const item = items.find((i) => i.path === unmatched[0]) ?? items[0];
      await showHUD(`Not a Hazel folder: ${unmatchedFolderName(item)}`);
      return;
    }
    if (!running) {
      await showHUD("Start Hazel first");
      return;
    }
    for (const folder of targets) await runFolder(folder.id);
    await showHUD(
      targets.length === 1
        ? `Ran rules in ${folderLabel(targets[0], folders)}`
        : `Ran rules in ${targets.length} folders`,
    );
  } catch (error) {
    if (error instanceof HazelNotInstalledError) {
      await showHUD("Hazel isn't installed");
      return;
    }
    const permission = error instanceof FinderPermissionError || describeError(error).kind === "permission";
    if (permission) {
      await showToast({
        style: Toast.Style.Failure,
        title: error instanceof FinderPermissionError ? "Raycast can't control Finder" : "Raycast can't control Hazel",
        message: "Allow it in System Settings → Privacy & Security → Automation.",
        primaryAction: { title: "Open Automation Settings", onAction: () => open(AUTOMATION_SETTINGS_URL) },
      });
      return;
    }
    const described = describeError(error);
    await showToast({ style: Toast.Style.Failure, title: described.title, message: described.message });
  }
}
