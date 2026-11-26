import assert from "node:assert/strict";
import test from "node:test";
import { parseState, withFolderPaused, withRuleEnabled, withRunning } from "./state";
import type { HazelState } from "./types";

const sample = (): HazelState => ({
  running: true,
  folders: [
    {
      id: "f1",
      path: "/a",
      paused: false,
      rules: [
        { id: "r1", name: "Zażółć", enabled: true },
        { id: "r2", name: "Other", enabled: true },
      ],
    },
    { id: "f2", path: "/b", paused: false, rules: [{ id: "r1", name: "Same id", enabled: true }] },
  ],
});

test("parseState parses valid JSON", () => {
  const json =
    '{"running":true,"folders":[{"id":"f1","path":"/a","paused":false,"rules":[{"id":"r1","name":"Zażółć","enabled":true}]}]}';
  assert.deepEqual(parseState(json), {
    running: true,
    folders: [{ id: "f1", path: "/a", paused: false, rules: [{ id: "r1", name: "Zażółć", enabled: true }] }],
  });
});

test("parseState rejects malformed input", () => {
  const msg = /Unexpected response from Hazel/;
  assert.throws(() => parseState("not json"), msg);
  assert.throws(() => parseState('{"running":"yes","folders":[]}'), msg);
  assert.throws(
    () =>
      parseState(
        '{"running":true,"folders":[{"id":"f1","path":"/a","paused":false,"rules":[{"id":"r1","name":"x"}]}]}',
      ),
    msg,
  );
  assert.throws(() => parseState("null"), msg);
});

test("withRuleEnabled changes only the targeted rule, immutably", () => {
  const s = sample();
  const next = withRuleEnabled(s, "f1", "r1", false);
  assert.deepEqual(s, sample());
  assert.equal(next.folders[0].rules[0].enabled, false);
  assert.equal(next.folders[0].rules[1].enabled, true);
  assert.equal(next.folders[1].rules[0].enabled, true);
  assert.notEqual(next, s);
});

test("withRuleEnabled with unknown ids returns an equal state", () => {
  const s = sample();
  assert.deepEqual(withRuleEnabled(s, "nope", "r1", false), s);
  assert.deepEqual(withRuleEnabled(s, "f1", "nope", false), s);
});

test("withFolderPaused changes only the targeted folder, immutably", () => {
  const s = sample();
  const next = withFolderPaused(s, "f2", true);
  assert.deepEqual(s, sample());
  assert.equal(next.folders[1].paused, true);
  assert.equal(next.folders[0].paused, false);
  assert.deepEqual(withFolderPaused(s, "nope", true), s);
});

test("withRunning changes running, immutably", () => {
  const s = sample();
  const next = withRunning(s, false);
  assert.equal(next.running, false);
  assert.equal(s.running, true);
  assert.deepEqual(next.folders, s.folders);
});
