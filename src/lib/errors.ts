export class HazelNotInstalledError extends Error {
  constructor() {
    super("Hazel isn't installed");
    this.name = "HazelNotInstalledError";
  }
}

export type HazelErrorKind = "permission" | "not-running" | "not-found" | "not-applied" | "unknown";

export interface DescribedError {
  title: string;
  message?: string;
  kind: HazelErrorKind;
}

export function describeError(e: unknown): DescribedError {
  const raw = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  if (raw.includes("HAZEL_NOT_APPLIED")) {
    return { kind: "not-applied", title: "Hazel didn't apply the change", message: "Try again, or open Hazel." };
  }
  if (raw.includes("-1743")) {
    return {
      kind: "permission",
      title: "Raycast can't control Hazel",
      message: "Allow it in System Settings → Privacy & Security → Automation.",
    };
  }
  if (raw.includes("-600") || raw.includes("isn't running")) {
    return { kind: "not-running", title: "Hazel isn't running" };
  }
  if (raw.includes("-1728") || raw.includes("Can't get")) {
    return { kind: "not-found", title: "Rule or folder no longer exists", message: "The list will refresh." };
  }
  return { kind: "unknown", title: "Hazel command failed", message: raw.split("\n")[0].slice(0, 200) || undefined };
}
