import assert from "node:assert/strict";
import test from "node:test";
import { folderLabel, normalizePath, tildify } from "./paths";
import type { HazelFolder } from "./types";

const folder = (id: string, path: string): HazelFolder => ({ id, path, paused: false, rules: [] });

test("tildify", () => {
  assert.equal(tildify("/Users/kuba/Downloads", "/Users/kuba"), "~/Downloads");
  assert.equal(tildify("/Users/kuba", "/Users/kuba"), "~");
  assert.equal(tildify("/Volumes/X", "/Users/kuba"), "/Volumes/X");
  assert.equal(tildify("/Users/kubaX", "/Users/kuba"), "/Users/kubaX");
});

test("normalizePath strips trailing slash and keeps root", () => {
  assert.equal(normalizePath("/Users/kuba/HazelTest/"), "/Users/kuba/HazelTest");
  assert.equal(normalizePath("/"), "/");
});

test("normalizePath unifies NFD and NFC", () => {
  const nfd = "/a/Przeń";
  const nfc = "/a/Przeń";
  assert.notEqual(nfd, nfc);
  assert.equal(normalizePath(nfd), normalizePath(nfc));
  assert.equal(normalizePath(nfd), nfc);
});

test("folderLabel uses basename when unique", () => {
  const all = [folder("1", "/Users/kuba/Downloads"), folder("2", "/x/Other")];
  assert.equal(folderLabel(all[0], all), "Downloads");
});

test("folderLabel disambiguates duplicate basenames with the parent", () => {
  const a = folder("1", "/x/Praca/Faktury");
  const b = folder("2", "/y/Dom/Faktury");
  assert.equal(folderLabel(a, [a, b]), "Faktury (Praca)");
  assert.equal(folderLabel(b, [a, b]), "Faktury (Dom)");
});
