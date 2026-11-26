import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeError } from "./errors";

describe("describeError", () => {
  it("maps -1743 to permission", () => {
    const r = describeError(new Error("execution error: Not authorized to send Apple events to Hazel. (-1743)"));
    assert.deepEqual(r, {
      kind: "permission",
      title: "Raycast can't control Hazel",
      message: "Allow it in System Settings → Privacy & Security → Automation.",
    });
  });

  it("maps -600 and 'isn't running' to not-running", () => {
    assert.equal(describeError(new Error("Application isn't running. (-600)")).kind, "not-running");
    assert.equal(describeError(new Error("Hazel isn't running")).kind, "not-running");
    assert.equal(describeError(new Error("x (-600)")).title, "Hazel isn't running");
  });

  it("maps -1728 and Can't get to not-found", () => {
    const r = describeError(new Error("Can't get folder id 1. (-1728)"));
    assert.deepEqual(r, {
      kind: "not-found",
      title: "Rule or folder no longer exists",
      message: "The list will refresh.",
    });
    assert.equal(describeError(new Error("Error: Can't get object.")).kind, "not-found");
  });

  it("falls back to unknown with first line, max 200 chars", () => {
    const r = describeError(new Error("boom\nsecond line"));
    assert.deepEqual(r, { kind: "unknown", title: "Hazel command failed", message: "boom" });
    assert.equal(describeError("a".repeat(500)).message?.length, 200);
  });

  it("handles non-Error values", () => {
    assert.equal(describeError(undefined).kind, "unknown");
    assert.equal(describeError("(-1743)").kind, "permission");
  });
});
