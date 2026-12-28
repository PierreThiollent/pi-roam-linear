import { sessionOf, thingsMessages, type Static, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import type { MachineId, MachineRow } from "@earendil-works/pi-roam/v1/environments";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { useMessages, usePageSlot } from "@earendil-works/pi-roam/v1/web";
import type { CodingRailSection, RailModel, RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { useMachines } from "@earendil-works/pi-roam/v1/web/environments";
import { useConversationLocation } from "@earendil-works/pi-roam/v1/web/sessions";
import { memo, useCallback, useLayoutEffect, useMemo, useState } from "react";

import { NewProject } from "./new-project.tsx";
import { useDevice, useProjectMachine } from "./project-machine.tsx";
import { Chevron, collapsed, grouped } from "./rail-state.tsx";
import { messages } from "./sidebar.tsx";

import styles from "./styles/rail.module.css";

type Tree = { model: RailModel; Places: CodingRailSection["component"] };
type Index = ReadonlyMap<WorkspaceId, MachineId>;
type Machine = Static<typeof MachineRow>;

type WatchProps = {
  workspace: WorkspaceId;
  report: (workspace: WorkspaceId, id: MachineId | undefined) => void;
};

// Track locations while a machine is folded, without opening any transcripts.
function useAssignment({ workspace, report }: WatchProps, machine: MachineId | undefined) {
  useLayoutEffect(() => {
    report(workspace, machine);
    return () => report(workspace, undefined);
  }, [report, workspace, machine]);
}

const WatchProject = memo(function WatchProject(props: WatchProps & { device: MachineId | undefined }) {
  const machine = useProjectMachine(props.workspace, props.device);
  useAssignment(props, machine);
  return null;
});

// Standalone sessions can run anywhere, independently of Global's defaults.
// A null choice explicitly means no location, not the local device.
const WatchSession = memo(function WatchSession(props: WatchProps) {
  const location = useConversationLocation(sessionOf(props.workspace), undefined);
  useAssignment(props, location.kind === "ready" ? location.chosen?.machine : undefined);
  return null;
});

export function MachineTree({ model, Places }: Tree) {
  const [enabled] = usePageSlot(grouped, model.root);
  const { t } = useMessages(thingsMessages);
  const [expanded, toggle] = usePageSlot(collapsed, `${model.root}:global-open`);
  const separate = model.rootPath.length === 1 && model.thingsShown === "all";
  const tree = useMemo(() => (separate ? rootView(model, false) : model), [separate, model]);
  const config = useMemo(() => (separate && expanded ? rootView(model, true) : null), [separate, expanded, model]);
  return (
    <>
      {enabled ? <Groups model={tree} Places={Places} /> : <Places root={model.root} model={tree} />}
      {separate && (
        <section className={styles.global}>
          <button type="button" className={styles.fold} onClick={() => toggle(!expanded)} aria-expanded={expanded}>
            <Chevron />
            {t("root")}
          </button>
          {config && <Places root={model.root} model={config} />}
        </section>
      )}
    </>
  );
}

// Keep the full native Global controls behind one disclosure. Do not change
// the reader's visibility setting, the content rows, or nested project levels.
function rootView(model: RailModel, config: boolean): RailModel {
  return {
    ...model,
    level(held) {
      const level = model.level(held);
      return config && level.workspace === model.root ? { ...level, places: [], sessions: [] } : level;
    },
    things(...args) {
      const result = model.things(...args);
      if (result.kind !== "ready" || args[0] !== model.root) return result;
      return config ? { ...result, content: [] } : { ...result, here: [], above: [], aboveCount: 0, hidden: [] };
    },
  };
}

function Groups({ model, Places }: Tree) {
  const { t } = useMessages(messages);
  const { root, rootPath } = model;
  const devices = useMachines(root);
  const device = useDevice(root);
  const facts = model.source.useFacts(root);
  const answer = model.source.useLevel(root, rootPath);
  const [index, setIndex] = useState<Index>(() => new Map());
  const report = useCallback(
    (key: WorkspaceId, value: MachineId | undefined) =>
      setIndex((prev) => {
        if (prev.get(key) === value) return prev;
        const next = new Map(prev);
        if (value === undefined) next.delete(key);
        else next.set(key, value);
        return next;
      }),
    [],
  );
  const machines = devices.kind === "ready" ? devices.rows : undefined;
  const groups = useMemo(() => {
    const byId = new Map<MachineId, Machine>();
    const assigned = new Map<WorkspaceId, MachineId>();
    for (const machine of machines ?? []) byId.set(machine.machine, machine);
    for (const [workspace, id] of index) if (byId.has(id)) assigned.set(workspace, id);
    return {
      ordered: [...byId.values()].sort((a, b) => Number(b.machine === device) - Number(a.machine === device)),
      assigned,
    };
  }, [machines, index, device]);
  if (!machines?.length || answer.kind !== "ready" || !answer.value.present)
    return <Places root={root} model={model} />;
  const level = model.level(answer.value);
  const projects = level.places.filter(isProject);
  const sessions = level.sessions.filter(
    (row) =>
      row.kind === "workspace" &&
      row.workspaceKind === SessionWorkspace.name &&
      row.presence.kind === "present" &&
      row.presence.marks["pi.coding.pinned"] !== true,
  );
  const canMake = facts.kind === "ready" && facts.value.makes.includes(Project.name);
  return (
    <div data-coding-places={root}>
      {projects.map(({ workspace }) => (
        <WatchProject key={workspace} workspace={workspace} device={device} report={report} />
      ))}
      {sessions.map(({ workspace }) => (
        <WatchSession key={workspace} workspace={workspace} report={report} />
      ))}
      {groups.ordered.map((machine) => (
        <Group
          key={machine.machine}
          model={model}
          Places={Places}
          machine={machine}
          local={machine.machine === device}
          canMake={canMake}
          assigned={groups.assigned}
        />
      ))}
      <section className={styles.other}>
        <h3>{t("other")}</h3>
        <Branch model={model} Places={Places} assigned={groups.assigned} />
      </section>
    </div>
  );
}
function isProject(row: RailRow) {
  return row.kind === "workspace" && row.workspaceKind === Project.name && row.presence.kind === "present";
}

function Group({
  machine,
  local,
  canMake,
  ...props
}: Tree & { machine: Machine; local: boolean; canMake: boolean; assigned: Index }) {
  const { t } = useMessages(messages);
  const { root } = props.model;
  const [fold, setFold] = usePageSlot(collapsed, `${root}:machine:${machine.machine}`);
  const name = local ? "Mac" : machine.name;
  const offline = machine.status === "unavailable";
  const status = offline ? t("offline") : t("ready");
  const count = [...props.assigned.values()].filter((id) => id === machine.machine).length;
  return (
    <section className={styles.group} data-linear-group={local ? "local" : "remote"}>
      <div className={styles.heading}>
        <button
          type="button"
          className={styles.fold}
          onClick={() => setFold(!fold)}
          aria-expanded={!fold}
          title={`${machine.name} · ${status}`}
        >
          <Chevron />
          <bdi>{name}</bdi>
          <span role="img" aria-label={status} className={styles.dot} data-offline={offline || undefined} />
          <span className={styles.count}>{count}</span>
        </button>
        {canMake && machine.access === "use" && (
          <NewProject
            root={root}
            machine={machine.machine}
            name={name}
            offline={offline}
            reveal={() => setFold(false)}
          />
        )}
      </div>
      {!fold && <Branch {...props} id={machine.machine} />}
    </section>
  );
}

// Only partition the displayed root. Projects and standalone sessions go to
// their machine; the final branch keeps content, other places and unresolved rows.
// Below the root the native section sees its original data, including pins,
// path expansion, menus (which have their own unfiltered source) and renames.
function Branch({ model, Places, id, assigned }: Tree & { id?: MachineId; assigned: Index }) {
  const branch = useMemo(() => branchOf(model, id, assigned), [model, id, assigned]);
  return <Places model={branch} root={model.root} />;
}

function branchOf(model: RailModel, id: MachineId | undefined, assigned: Index): RailModel {
  return {
    ...model,
    source: {
      ...model.source,
      useLevel(workspace, path) {
        const result = model.source.useLevel(workspace, path);
        if (workspace !== model.root || result.kind !== "ready") return result;
        const { value } = result;
        const children = value.children?.filter((child) => {
          const target =
            (child.kind === Project.name || child.kind === SessionWorkspace.name) && child.presence.kind === "present"
              ? assigned.get(child.workspace)
              : undefined;
          return target === id;
        });
        return { kind: "ready", value: { ...value, present: id === undefined && value.present, children } };
      },
    },
  };
}
