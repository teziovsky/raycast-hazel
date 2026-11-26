import type { HazelFolder } from "./types";

export function tildify(path: string, home: string): string {
  if (path === home) return "~";
  return path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path;
}

export function normalizePath(path: string): string {
  const nfc = path.normalize("NFC");
  return nfc.length > 1 ? nfc.replace(/\/+$/, "") || "/" : nfc;
}

function segments(path: string): string[] {
  return normalizePath(path).split("/").filter(Boolean);
}

function basename(path: string): string {
  return segments(path).at(-1) ?? "/";
}

export function folderLabel(folder: HazelFolder, all: HazelFolder[]): string {
  const name = basename(folder.path);
  const clash = all.some((f) => f.id !== folder.id && basename(f.path) === name);
  if (!clash) return name;
  const parent = segments(folder.path).at(-2);
  return parent ? `${name} (${parent})` : name;
}
