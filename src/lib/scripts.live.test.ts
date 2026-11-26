import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { describe, it } from "node:test";
import { GET_RUNNING, GET_STATE, RUN_FOLDER, SET_FOLDER_PAUSED, SET_RULE_ENABLED, type HazelScript } from "./scripts";
import { parseState } from "./state";

const live = process.env.HAZEL_LIVE === "1";
const TEST_PATH = `${homedir()}/HazelTest`;
const RULE_NAME = "Sort into subfolders";

function run(script: HazelScript, ...argv: string[]): string {
  return execFileSync("osascript", ["-l", script.language, "-e", script.source, ...argv], {
    encoding: "utf8",
    timeout: 60_000,
  }).trim();
}

function find() {
  const folder = parseState(run(GET_STATE)).folders.find((f) => f.path.replace(/\/$/, "") === TEST_PATH);
  assert.ok(folder, "HazelTest folder not found");
  const rule = folder.rules.find((r) => r.name === RULE_NAME);
  assert.ok(rule, "test rule not found");
  return { folder, rule };
}

describe("Hazel scripts (live)", { skip: !live }, () => {
  it("GET_STATE parses and contains HazelTest", () => {
    const state = parseState(run(GET_STATE));
    assert.equal(typeof state.running, "boolean");
    find();
  });

  it("GET_RUNNING matches GET_STATE running", () => {
    assert.equal(run(GET_RUNNING), String(parseState(run(GET_STATE)).running));
  });

  it("SET_RULE_ENABLED toggles and reverts", () => {
    const { folder, rule } = find();
    try {
      run(SET_RULE_ENABLED, folder.id, rule.id, String(!rule.enabled));
      assert.equal(find().rule.enabled, !rule.enabled);
    } finally {
      run(SET_RULE_ENABLED, folder.id, rule.id, String(rule.enabled));
    }
    assert.equal(find().rule.enabled, rule.enabled);
  });

  it("SET_FOLDER_PAUSED toggles and reverts", () => {
    const { folder } = find();
    try {
      run(SET_FOLDER_PAUSED, folder.id, String(!folder.paused));
      assert.equal(find().folder.paused, !folder.paused);
    } finally {
      run(SET_FOLDER_PAUSED, folder.id, String(folder.paused));
    }
    assert.equal(find().folder.paused, folder.paused);
  });

  it("RUN_FOLDER on HazelTest completes", () => {
    const { folder } = find();
    assert.equal(folder.path.replace(/\/$/, ""), TEST_PATH); // safety: never run another folder
    const t0 = Date.now();
    run(RUN_FOLDER, folder.id);
    console.log(`RUN_FOLDER wall time: ${Date.now() - t0}ms`);
  });
});
