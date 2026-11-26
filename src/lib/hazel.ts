import { type Application, getApplications } from "@raycast/api";
import { runAppleScript } from "@raycast/utils";
import { HazelNotInstalledError } from "./errors";
import {
  GET_RUNNING,
  GET_STATE,
  RUN_FOLDER,
  SET_FOLDER_PAUSED,
  SET_RULE_ENABLED,
  START,
  STOP,
  type HazelScript,
} from "./scripts";
import { parseState } from "./state";
import type { HazelState } from "./types";

export const HAZEL_BUNDLE_ID = "com.noodlesoft.Hazel";
const DEFAULT_TIMEOUT = 15_000;
const RUN_TIMEOUT = 60_000;

export const AUTOMATION_SETTINGS_URL = "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation";

let hazelAppLookup: Promise<Application | undefined> | undefined;

// Memoized; the memo is dropped when Hazel isn't found or the lookup fails, so installing Hazel later works.
export function getHazelApp(): Promise<Application | undefined> {
  if (!hazelAppLookup) {
    const lookup = getApplications()
      .then((apps) => apps.find((a) => a.bundleId === HAZEL_BUNDLE_ID))
      .then((app) => {
        if (!app && hazelAppLookup === lookup) hazelAppLookup = undefined;
        return app;
      });
    lookup.catch(() => {
      if (hazelAppLookup === lookup) hazelAppLookup = undefined;
    });
    hazelAppLookup = lookup;
  }
  return hazelAppLookup;
}

export async function isHazelInstalled(): Promise<boolean> {
  return (await getHazelApp()) !== undefined;
}

async function exec(script: HazelScript, args: string[] = [], timeout = DEFAULT_TIMEOUT): Promise<string> {
  if (!(await isHazelInstalled())) throw new HazelNotInstalledError();
  return runAppleScript(script.source, args, { language: script.language, timeout });
}

export async function getState(): Promise<HazelState> {
  return parseState(await exec(GET_STATE));
}

export async function getRunning(): Promise<boolean> {
  return (await exec(GET_RUNNING)).trim() === "true";
}

export async function setRuleEnabled(folderId: string, ruleId: string, enabled: boolean): Promise<void> {
  await exec(SET_RULE_ENABLED, [folderId, ruleId, String(enabled)]);
}

export async function setFolderPaused(folderId: string, paused: boolean): Promise<void> {
  await exec(SET_FOLDER_PAUSED, [folderId, String(paused)]);
}

export async function runFolder(folderId: string): Promise<void> {
  await exec(RUN_FOLDER, [folderId], RUN_TIMEOUT);
}

export async function startHazel(): Promise<void> {
  await exec(START);
}

export async function stopHazel(): Promise<void> {
  await exec(STOP);
}
