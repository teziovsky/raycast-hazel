import { Toast, showHUD, showToast } from "@raycast/api";
import { HazelNotInstalledError, describeError } from "./lib/errors";
import { getState, startHazel, stopHazel } from "./lib/hazel";

export default async function Command() {
  try {
    const { running } = await getState();
    if (running) {
      await stopHazel();
      await showHUD("Hazel stopped");
    } else {
      await startHazel();
      await showHUD("Hazel started");
    }
  } catch (error) {
    if (error instanceof HazelNotInstalledError) {
      await showHUD("Hazel is not installed");
      return;
    }
    const described = describeError(error);
    await showToast({ style: Toast.Style.Failure, title: described.title, message: described.message });
  }
}
