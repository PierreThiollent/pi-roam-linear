import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { type MachineId, ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { useThings } from "@earendil-works/pi-roam/v1/web";
import type { RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { useMachines } from "@earendil-works/pi-roam/v1/web/environments";
import { useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";

import styles from "./styles/project-machine.module.css";

const deviceKind = { kind: ThisDevice } as const;

// A project owns fixed session defaults. The location is its starting machine,
// not necessarily the machine of every individual conversation underneath it.
export function ProjectMachine({ row }: { row: RailRow }) {
  if (row.kind !== "workspace" || row.presence.kind !== "present") return null;
  return <MachineBadge workspace={row.workspace} />;
}

export function useProjectMachine(workspace: WorkspaceId, device: MachineId | undefined) {
  const nearest = useNearestDefaults(workspace);
  if (nearest.kind !== "ready" || nearest.home !== workspace || !nearest.defaults) return undefined;
  const location = nearest.defaults.location;
  return location?.kind === "folder" ? location.location.machine : (location?.machine ?? device);
}
export function useDevice(workspace: WorkspaceId) {
  const devices = useThings(workspace, deviceKind);
  return devices.kind === "ready" ? (devices.rows[0]?.thing as MachineId | undefined) : undefined;
}
function MachineBadge({ workspace }: { workspace: WorkspaceId }) {
  const device = useDevice(workspace);
  const id = useProjectMachine(workspace, device);
  const machines = useMachines(workspace);
  if (machines.kind !== "ready" || !id) return null;
  const machine = machines.rows.find((entry) => entry.machine === id);
  if (!machine) return null;

  // Compare identities, never a path, machine name or the visiting browser's OS.
  const local = machine.machine === device;
  const label = local ? "Mac" : machine.name;
  return (
    <span className={styles.badge} data-linear-machine={local ? "local" : "remote"} title={machine.name}>
      <MachineIcon local={local} />
      <bdi>{label}</bdi>
    </span>
  );
}

export function MachineIcon({ local }: { local: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {local ? (
        <>
          <rect x="2.5" y="2.5" width="11" height="8.5" rx="1.2" />
          <path d="M1 13.5h14" />
        </>
      ) : (
        <>
          <rect x="1.5" y="2" width="13" height="5" rx="1.4" />
          <rect x="1.5" y="9" width="13" height="5" rx="1.4" />
          <path d="M4 4.5h.5M4 11.5h.5" />
        </>
      )}
    </svg>
  );
}
