import { NAME_MAX, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import type { MachineId } from "@earendil-works/pi-roam/v1/environments";
import type { ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import {
  AddIcon,
  ErrorLine,
  PrivateChoice,
  RowList,
  SheetFrame,
  type Sheet,
  useAction,
  useLinks,
  useMessages,
  useSheet,
  useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { FolderPicker } from "@earendil-works/pi-roam/v1/web/files";
import { ModelPicker, useSessionModels } from "@earendil-works/pi-roam/v1/web/providers";
import { useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import { useState } from "react";

import { messages } from "./sidebar.tsx";

import styles from "./styles/rail.module.css";

type Target = { root: WorkspaceId; machine: MachineId; name: string; offline: boolean; reveal: () => void };
const info = ["info"] as const;
export function NewProject(props: Target) {
  const sheet = useSheet();
  const { t } = useMessages(messages);
  const title = `${t("createProject")} · ${props.name}`;
  return (
    <>
      <button
        type="button"
        className={styles.add}
        disabled={props.offline}
        aria-label={title}
        title={props.offline ? t("offline") : title}
        onClick={() => sheet.open("project")}
      >
        <AddIcon />
      </button>
      {sheet.isOpen("project") && (
        <SheetFrame title={title} onClose={sheet.close}>
          <ProjectForm {...props} sheet={sheet} />
        </SheetFrame>
      )}
    </>
  );
}

function ProjectForm({ root, machine, offline, reveal, sheet }: Target & { sheet: Sheet }) {
  const { t } = useMessages(messages);
  const held = useWorkspace(root, info);
  const action = useAction(held.kind === "ready" ? held.held : undefined);
  const make = held.kind === "ready" ? held.held.can.make : undefined;
  const links = useLinks();
  const nearest = useNearestDefaults(root);
  const models = useSessionModels(root, "new");
  const [choice, setChoice] = useState<ModelChoice | null>();
  const model = choice === undefined ? (nearest.kind === "ready" ? (nearest.defaults?.model ?? null) : null) : choice;
  const [folder, pick] = useState<string>();
  const [browsing, browse] = useState(true);
  const [name, rename] = useState("");
  const [priv, makePrivate] = useState(false);
  const [made, finish] = useState(false);
  const error = offline
    ? t("offline")
    : nearest.kind === "failed"
      ? nearest.error
      : held.kind === "failed"
        ? held.error
        : action.error;
  const blocked = offline || !folder || !name.trim() || !make || action.pending || made || nearest.kind !== "ready";
  if (browsing)
    return (
      <FolderPicker
        frame="inline"
        workspace={root}
        machine={machine}
        {...(folder ? { start: folder } : {})}
        onClose={sheet.close}
        onPick={(path) => {
          if (!name.trim() || name === folder?.split("/").pop()) rename(path.split("/").pop() ?? "");
          pick(path);
          browse(false);
        }}
      />
    );
  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        if (blocked || !make || !folder) return;
        void action.run(async (ctx) => {
          const result = await make.makeWorkspace(
            {
              kind: Project.name,
              name: name.trim(),
              input: { machine, folder, model, ...(priv ? { private: true } : {}) },
            },
            ctx,
          );
          if (!sheet.isOpen("project")) return;
          finish(true);
          reveal();
          links.open({ kind: "workspace", workspace: result.workspace });
        });
      }}
    >
      <label>
        {t("projectName")}
        <input maxLength={NAME_MAX} required value={name} onChange={(event) => rename(event.currentTarget.value)} />
      </label>
      <button
        type="button"
        title={t("changeFolder")}
        className={styles.folder}
        disabled={action.pending}
        onClick={() => browse(true)}
      >
        <bdi>{folder}</bdi> · {t("changeFolder")}
      </button>
      <RowList>
        <ModelPicker
          models={models.kind === "ready" ? models.rows : undefined}
          value={model}
          onChange={setChoice}
          variant="rows"
        />
        <PrivateChoice checked={priv} onChange={makePrivate} />
      </RowList>
      {error && <ErrorLine text={error} />}
      <button type="submit" disabled={blocked}>
        {t("create")}
      </button>
    </form>
  );
}
