import { Toast, getSelectedFinderItems, showHUD, showToast } from "@raycast/api";
import { runAppleScript } from "@raycast/utils";
import { statSync } from "node:fs";
import { basename } from "node:path";
import { HazelNotInstalledError, describeError } from "./lib/errors";
import { getState, runFolder } from "./lib/hazel";
import { folderLabel } from "./lib/paths";
import { type SelectedItem, resolveRunTargets } from "./lib/selection";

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

async function getFrontWindowFolder(): Promise<SelectedItem[]> {
  try {
    const path = (await runAppleScript(FRONT_WINDOW_FOLDER)).trim();
    return path ? [{ path, isDirectory: true }] : [];
  } catch (error) {
    if (describeError(error).kind === "permission") throw new FinderPermissionError();
    throw error;
  }
}

async function getItems(): Promise<SelectedItem[]> {
  try {
    const selected = await getSelectedFinderItems();
    if (selected.length > 0) return selected.map((i) => ({ path: i.path, isDirectory: isDirectory(i.path) }));
  } catch {
    // Nothing selected or Finder not frontmost; fall back to the front window.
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
    const { folders } = await getState();
    const { targets, unmatched } = resolveRunTargets(items, folders);
    if (targets.length === 0) {
      await showHUD(`Not a Hazel folder: ${basename(unmatched[0])}`);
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
      await showHUD("Hazel is not installed");
      return;
    }
    if (error instanceof FinderPermissionError) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Raycast can't control Finder",
        message: "Allow it in System Settings → Privacy & Security → Automation.",
      });
      return;
    }
    const described = describeError(error);
    await showToast({ style: Toast.Style.Failure, title: described.title, message: described.message });
  }
}
