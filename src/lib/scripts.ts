// Scripts for controlling Hazel (bundle id com.noodlesoft.Hazel). Dynamic values arrive via argv only.
// Kept free of @raycast imports so they can be live-tested under plain node.

// Behavior notes (Hazel 6.1.2, checked against ~/HazelTest only):
// - RUN_FOLDER returns in ~0.16s on an empty folder. Whether it waits for the rules to finish is unverified, so
//   callers treat it as fire-and-forget ("Rules triggered").
// - While Hazel is stopped, START/STOP return in ~0.1s. Writes (rule enabled, folder paused) raise no error, and the
//   read-back of a rule write was unreliable in that state, so the stopped state is detected via the running property.
// - JXA's built-in h.running() only reports whether the Hazel.app UI process is alive. The scripts read
//   h.properties().running instead (false while stopped, true again after START).
// - If the Hazel.app UI is quit (HazelHelper keeps processing), any script relaunches Hazel.app hidden (not
//   frontmost, no visible window). GET_STATE then takes about 1s.

export interface HazelScript {
  language: "AppleScript" | "JavaScript";
  source: string;
}

// Bulk property reads (`f.rules.name()`) on purpose: iterating `f.rules()` specifiers and calling `r.name()`
// fails with "Can't convert types (-1700)" for some folders, while bulk reads work for all of them.
export const GET_STATE: HazelScript = {
  language: "JavaScript",
  source: `function run() {
  const h = Application("com.noodlesoft.Hazel");
  // h.running() is JXA's built-in (is the Hazel.app UI process alive), NOT Hazel's running property.
  const running = h.properties().running;
  const ids = h.folders.id();
  const paths = h.folders.path();
  const paused = h.folders.paused();
  const folders = ids.map((id, i) => {
    const f = h.folders.byId(id);
    const rids = f.rules.id();
    const names = f.rules.name();
    const enabled = f.rules.enabled();
    return {
      id: String(id),
      path: paths[i],
      paused: paused[i],
      rules: rids.map((rid, j) => ({ id: String(rid), name: names[j], enabled: enabled[j] })),
    };
  });
  return JSON.stringify({ running, folders });
}`,
};

// Cheap read of Hazel's running property only (no folder/rule traversal).
export const GET_RUNNING: HazelScript = {
  language: "JavaScript",
  source: `function run() {
  return String(Application("com.noodlesoft.Hazel").properties().running);
}`,
};

// Both setters read the value back (bulk read, same process) because Hazel can silently ignore writes
// (seen with a stale Hazel.app UI process). A mismatch throws HAZEL_NOT_APPLIED.
export const SET_RULE_ENABLED: HazelScript = {
  language: "JavaScript",
  source: `function run(argv) {
  const want = argv[2] === "true";
  const h = Application("com.noodlesoft.Hazel");
  const rules = h.folders.byId(argv[0]).rules;
  rules.byId(argv[1]).enabled = want;
  const i = rules.id().map(String).indexOf(argv[1]);
  if (i < 0 || rules.enabled()[i] !== want) throw new Error("HAZEL_NOT_APPLIED: Hazel didn't apply the change");
}`,
};

export const SET_FOLDER_PAUSED: HazelScript = {
  language: "JavaScript",
  source: `function run(argv) {
  const want = argv[1] === "true";
  const h = Application("com.noodlesoft.Hazel");
  h.folders.byId(argv[0]).paused = want;
  const i = h.folders.id().map(String).indexOf(argv[0]);
  if (i < 0 || h.folders.paused()[i] !== want) throw new Error("HAZEL_NOT_APPLIED: Hazel didn't apply the change");
}`,
};

// AppleScript on purpose: in JXA, Application#run is the app-launch method and may shadow Hazel's \`run\` command.
// SAFETY: runs ALL rules of the folder. Never call against a folder other than ~/HazelTest in tests.
export const RUN_FOLDER: HazelScript = {
  language: "AppleScript",
  source: `on run argv
  set fid to item 1 of argv
  tell application id "com.noodlesoft.Hazel"
    run (first folder whose id is fid)
  end tell
end run`,
};

export const START: HazelScript = {
  language: "AppleScript",
  source: `tell application id "com.noodlesoft.Hazel" to start`,
};

export const STOP: HazelScript = {
  language: "AppleScript",
  source: `tell application id "com.noodlesoft.Hazel" to stop`,
};
