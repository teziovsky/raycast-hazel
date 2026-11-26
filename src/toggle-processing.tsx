import { Toast, open, showHUD, showToast } from "@raycast/api";
import { HazelNotInstalledError, describeError } from "./lib/errors";
import { AUTOMATION_SETTINGS_URL, getRunning, startHazel, stopHazel } from "./lib/hazel";

export default async function Command() {
  try {
    const running = await getRunning();
    if (running) {
      await stopHazel();
      await showHUD("Hazel stopped");
    } else {
      await startHazel();
      await showHUD("Hazel started");
    }
  } catch (error) {
    if (error instanceof HazelNotInstalledError) {
      await showHUD("Hazel isn't installed");
      return;
    }
    const described = describeError(error);
    await showToast({
      style: Toast.Style.Failure,
      title: described.title,
      message: described.message,
      primaryAction:
        described.kind === "permission"
          ? { title: "Open Automation Settings", onAction: () => open(AUTOMATION_SETTINGS_URL) }
          : undefined,
    });
  }
}
