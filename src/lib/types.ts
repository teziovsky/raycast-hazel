export interface HazelRule {
  id: string;
  name: string;
  enabled: boolean;
}

export interface HazelFolder {
  id: string;
  path: string;
  paused: boolean;
  rules: HazelRule[];
}

export interface HazelState {
  running: boolean;
  folders: HazelFolder[];
}
