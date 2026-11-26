import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveRunTargets, unmatchedFolderName } from "./selection";
import type { HazelFolder } from "./types";

const d: HazelFolder = { id: "d", path: "/Users/k/Downloads", paused: false, rules: [] };
const h: HazelFolder = { id: "h", path: "/Users/k/HazelTest", paused: false, rules: [] };
const folders = [d, h];

describe("resolveRunTargets", () => {
  it("matches a directory with a trailing slash", () => {
    assert.deepEqual(resolveRunTargets([{ path: "/Users/k/HazelTest/", isDirectory: true }], folders), {
      targets: [h],
      unmatched: [],
    });
  });

  it("maps a file to its parent folder", () => {
    assert.deepEqual(resolveRunTargets([{ path: "/Users/k/Downloads/a.pdf", isDirectory: false }], folders), {
      targets: [d],
      unmatched: [],
    });
  });

  it("does not match subfolders of a monitored folder", () => {
    assert.deepEqual(resolveRunTargets([{ path: "/Users/k/Downloads/Sub", isDirectory: true }], folders), {
      targets: [],
      unmatched: ["/Users/k/Downloads/Sub"],
    });
  });

  it("deduplicates targets", () => {
    const result = resolveRunTargets(
      [
        { path: "/Users/k/Downloads/a.pdf", isDirectory: false },
        { path: "/Users/k/Downloads", isDirectory: true },
        { path: "/Users/k/Downloads/b.pdf", isDirectory: false },
      ],
      folders,
    );
    assert.deepEqual(result, { targets: [d], unmatched: [] });
  });

  it("matches across Unicode normalization (NFD item, NFC folder)", () => {
    const nfc = "/Users/k/Zdjęcia";
    const nfd = nfc.normalize("NFD");
    assert.notEqual(nfc, nfd);
    const z: HazelFolder = { id: "z", path: nfc, paused: false, rules: [] };
    assert.deepEqual(resolveRunTargets([{ path: nfd, isDirectory: true }], [z]), { targets: [z], unmatched: [] });
  });

  it("handles an empty selection", () => {
    assert.deepEqual(resolveRunTargets([], folders), { targets: [], unmatched: [] });
  });
});

describe("unmatchedFolderName", () => {
  it("uses the folder's own name for a directory", () => {
    assert.equal(unmatchedFolderName({ path: "/Users/k/Pictures/", isDirectory: true }), "Pictures");
  });

  it("uses the parent folder's name for a file", () => {
    assert.equal(unmatchedFolderName({ path: "/Users/k/Pictures/a.png", isDirectory: false }), "Pictures");
  });
});
