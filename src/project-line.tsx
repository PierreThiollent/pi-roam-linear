import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { useMessages, useWorkspace } from "@earendil-works/pi-roam/v1/web";
import type { RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { TimeAgo } from "@earendil-works/pi-roam/v1/web/sessions";

import { ProjectMachine } from "./project-machine.tsx";
import { messages } from "./sidebar.tsx";

import styles from "./styles/rail.module.css";

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

// An existing emoji wins. Otherwise give the project a stable, muted monogram.
export function ProjectIcon({ row }: { row: RailRow }) {
  const name = row.name.trim();
  const first = graphemes.segment(name).containing(0)?.segment ?? "";
  const emoji = /\p{Extended_Pictographic}/u.test(first);
  const tone = emoji ? "emoji" : String((first.codePointAt(0) ?? 0) % 5);
  if (first === "." || !first)
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="M1.5 4Q1.5 3 2.5 3H6L8 5H13.5Q14.5 5 14.5 6V12Q14.5 13 13.5 13H2.5Q1.5 13 1.5 12Z" />
      </svg>
    );
  return (
    <span aria-hidden="true" className={styles.monogram} data-tone={tone}>
      {first.toUpperCase()}
    </span>
  );
}

export function ProjectLine({ row }: { row: RailRow }) {
  if (row.kind !== "workspace" || row.presence.kind !== "present") return null;
  return (
    <>
      <ProjectMachine row={row} />
      <Preview workspace={row.workspace} />
    </>
  );
}

// Only the project's child list, never the contents of a conversation.
const children = ["children"] as const;
function Preview({ workspace }: { workspace: WorkspaceId }) {
  const hold = useWorkspace(workspace, children);
  const { t } = useMessages(messages);
  const rows = hold.kind === "ready" ? hold.held.data.children.rows : undefined;
  let latest;
  for (const row of rows ?? []) {
    if (row.kind !== SessionWorkspace.name || row.presence.kind !== "present") continue;
    if (!latest || row.presence.touchedAt > latest.touchedAt)
      latest = { name: row.name, attention: row.presence.attention, touchedAt: row.presence.touchedAt };
  }
  const state = latest?.attention;
  const detail =
    state === "working" ? t("working") : state === "needs-you" ? t("waiting") : state === "failed" ? t("failed") : null;
  return (
    <span data-linear-preview="" className={styles.preview}>
      <bdi>{latest?.name ?? (rows ? t("emptyProject") : "")}</bdi>
      {latest && <span data-activity={state}>{detail ?? <TimeAgo at={latest.touchedAt} />}</span>}
    </span>
  );
}
