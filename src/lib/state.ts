import type { HazelFolder, HazelRule, HazelState } from "./types";

const INVALID = "Unexpected response from Hazel";

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parseRule(v: unknown): HazelRule {
  if (!isObject(v) || typeof v.id !== "string" || typeof v.name !== "string" || typeof v.enabled !== "boolean") {
    throw new Error(INVALID);
  }
  return { id: v.id, name: v.name, enabled: v.enabled };
}

function parseFolder(v: unknown): HazelFolder {
  if (
    !isObject(v) ||
    typeof v.id !== "string" ||
    typeof v.path !== "string" ||
    typeof v.paused !== "boolean" ||
    !Array.isArray(v.rules)
  ) {
    throw new Error(INVALID);
  }
  return { id: v.id, path: v.path, paused: v.paused, rules: v.rules.map(parseRule) };
}

export function parseState(json: string): HazelState {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error(INVALID);
  }
  if (!isObject(data) || typeof data.running !== "boolean" || !Array.isArray(data.folders)) {
    throw new Error(INVALID);
  }
  return { running: data.running, folders: data.folders.map(parseFolder) };
}

export function withRuleEnabled(s: HazelState, folderId: string, ruleId: string, enabled: boolean): HazelState {
  return {
    ...s,
    folders: s.folders.map((f) =>
      f.id === folderId ? { ...f, rules: f.rules.map((r) => (r.id === ruleId ? { ...r, enabled } : r)) } : f,
    ),
  };
}

export function withFolderPaused(s: HazelState, folderId: string, paused: boolean): HazelState {
  return { ...s, folders: s.folders.map((f) => (f.id === folderId ? { ...f, paused } : f)) };
}

export function withRunning(s: HazelState, running: boolean): HazelState {
  return { ...s, running };
}
