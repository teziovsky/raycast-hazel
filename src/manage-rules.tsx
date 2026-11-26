import { Action, ActionPanel, Color, Icon, List, Toast, open, showToast } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { homedir } from "node:os";
import { useRef, useState } from "react";
import { RefreshAction, RuleActions, StartHazelAction, type HazelOps } from "./components/rule-actions";
import { HazelNotInstalledError, describeError } from "./lib/errors";
import { AUTOMATION_SETTINGS_URL, getHazelApp, getState } from "./lib/hazel";
import { folderLabel, normalizePath, tildify } from "./lib/paths";

export default function Command() {
  const hasData = useRef(false);
  const { data, error, isLoading, mutate, revalidate } = useCachedPromise(getState, [], {
    // Replaces the default toast, which dumps the raw osascript error. Without data the EmptyView explains the failure.
    onError: async (e) => {
      if (!hasData.current || e instanceof HazelNotInstalledError) return;
      const described = describeError(e);
      await showToast({ style: Toast.Style.Failure, title: described.title, message: described.message });
    },
  });
  hasData.current = data !== undefined;
  const { data: hazelPath } = useCachedPromise(async () => (await getHazelApp())?.path);
  const [filter, setFilter] = useState("all");
  const home = homedir();

  const folders = data?.folders ?? [];
  const activeFilter = filter !== "all" && folders.some((f) => f.id === filter) ? filter : "all";
  const visible = folders.filter((f) => (activeFilter === "all" || f.id === activeFilter) && f.rules.length > 0);
  const ops: HazelOps | undefined = data ? { state: data, mutate, revalidate } : undefined;

  const openHazel = hazelPath ? (
    <Action title="Open Hazel" icon={Icon.AppWindow} onAction={() => open(hazelPath)} />
  ) : null;

  function emptyView() {
    if (isLoading) return null;
    if (error) {
      if (error.name === "HazelNotInstalledError") {
        return (
          <List.EmptyView
            icon={Icon.XMarkCircle}
            title="Hazel Is Not Installed"
            description="Install Hazel to manage its rules from Raycast."
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Get Hazel" url="https://www.noodlesoft.com/" />
              </ActionPanel>
            }
          />
        );
      }
      const described = describeError(error);
      return (
        <List.EmptyView
          icon={Icon.ExclamationMark}
          title={described.title}
          description={described.message}
          actions={
            <ActionPanel>
              {described.kind === "permission" && (
                <Action
                  title="Open Automation Settings"
                  icon={Icon.Gear}
                  onAction={() => open(AUTOMATION_SETTINGS_URL)}
                />
              )}
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={() => revalidate()} />
            </ActionPanel>
          }
        />
      );
    }
    if (folders.length === 0) {
      return (
        <List.EmptyView
          icon={Icon.Folder}
          title="No Folders in Hazel"
          description="Add a folder in Hazel to see its rules here."
          actions={<ActionPanel>{openHazel}</ActionPanel>}
        />
      );
    }
    if (visible.length === 0) {
      return (
        <List.EmptyView
          icon={Icon.List}
          title="No Rules"
          description={activeFilter === "all" ? "No folders have rules." : "This folder has no rules."}
        />
      );
    }
    return null;
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search rules…"
      searchBarAccessory={
        <List.Dropdown tooltip="Filter by Folder" storeValue onChange={setFilter}>
          <List.Dropdown.Item title="All Folders" value="all" />
          {folders.map((f) => (
            <List.Dropdown.Item key={f.id} title={folderLabel(f, folders)} value={f.id} />
          ))}
        </List.Dropdown>
      }
    >
      {emptyView()}
      {data && !data.running && ops && (
        <List.Item
          title="Hazel Is Stopped"
          subtitle="Rules aren't being processed"
          icon={{ source: Icon.Warning, tintColor: Color.Orange }}
          actions={
            <ActionPanel>
              <StartHazelAction ops={ops} />
              {openHazel}
              <RefreshAction ops={ops} />
            </ActionPanel>
          }
        />
      )}
      {ops &&
        visible.map((folder) => {
          const label = folderLabel(folder, folders);
          return (
            <List.Section
              key={folder.id}
              title={label}
              subtitle={tildify(folder.path, home) + (folder.paused ? " · Paused" : "")}
            >
              {folder.rules.map((rule) => (
                <List.Item
                  key={rule.id}
                  title={rule.name}
                  keywords={[label, normalizePath(folder.path).split("/").pop() ?? label]}
                  icon={
                    rule.enabled
                      ? { source: Icon.CheckCircle, tintColor: folder.paused ? Color.SecondaryText : Color.Green }
                      : { source: Icon.Circle, tintColor: Color.SecondaryText }
                  }
                  accessories={rule.enabled ? [] : [{ tag: "Disabled" }]}
                  actions={<RuleActions ops={ops} folder={folder} rule={rule} hazelPath={hazelPath} />}
                />
              ))}
            </List.Section>
          );
        })}
    </List>
  );
}
