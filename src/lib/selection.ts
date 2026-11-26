import { basename, dirname } from "node:path";
import { normalizePath } from "./paths";
import type { HazelFolder } from "./types";

export interface SelectedItem {
  path: string;
  isDirectory: boolean;
}

export function resolveRunTargets(
  items: SelectedItem[],
  folders: HazelFolder[],
): { targets: HazelFolder[]; unmatched: string[] } {
  const byPath = new Map(folders.map((f) => [normalizePath(f.path), f]));
  const targets: HazelFolder[] = [];
  const unmatched: string[] = [];
  for (const item of items) {
    const key = normalizePath(item.isDirectory ? item.path : dirname(normalizePath(item.path)));
    const folder = byPath.get(key);
    if (!folder) unmatched.push(item.path);
    else if (!targets.includes(folder)) targets.push(folder);
  }
  return { targets, unmatched };
}

export function unmatchedFolderName(item: SelectedItem): string {
  const path = normalizePath(item.path);
  return basename(item.isDirectory ? path : dirname(path));
}
