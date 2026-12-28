import { type KindName, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { CodingApp, messages as coding, Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
  AddIcon,
  AddThing,
  CheckIcon,
  homePath,
  Menu,
  MoreHorizIcon,
  navigate,
  Recommended,
  useKindIcon,
  useMessages,
  useMessageText,
  useNames,
  usePageSlot,
  useRegistry,
} from "@earendil-works/pi-roam/v1/web";
import type { RailModel, RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { useMemo, useState } from "react";

import { MachineTree } from "./machine-tree.tsx";
import { linearPlugin } from "./plugin.ts";
import { ProjectMachine } from "./project-machine.tsx";
import { favorites, Chevron, collapsed } from "./rail-state.tsx";
import { messages, SidebarHome, WorkspaceTools } from "./sidebar.tsx";

import styles from "./styles/rail.module.css";
function Star() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
      <path fill="currentColor" d="m8 1 2.2 4.5 5 .7-3.6 3.5.8 5-4.4-2.4-4.4 2.4.8-5L.8 6.2l5-.7Z" />
    </svg>
  );
}

function Waiting() {
  const { t } = useMessages(messages);
  return (
    <span role="img" title={t("waiting")} aria-label={t("waiting")} className={styles.waiting}>
      !
    </span>
  );
}

// Decorate the model, not the DOM: the built-in row owns links, focus, drags,
// menus, rename and expansion. Keep native working, error and unread marks.
function useRail(model: RailModel, ids: readonly WorkspaceId[], change: (id: WorkspaceId) => void): RailModel {
  return useMemo(
    () => ({
      ...model,
      look(row) {
        const look = model.look(row);
        if (
          row.kind === "workspace" &&
          row.workspaceKind === SessionWorkspace.name &&
          row.presence.kind === "present" &&
          row.presence.attention === "needs-you"
        )
          return { ...look, mark: Waiting };
        return look;
      },
      menus: {
        ...model.menus,
        menu(row, levels) {
          const menu = model.menus.menu(row, levels);
          if (
            menu.kind !== "ready" ||
            row.kind !== "workspace" ||
            row.workspaceKind !== Project.name ||
            row.presence.kind !== "present" ||
            row.path.at(-2) !== model.root
          )
            return menu;
          const title = messages.message(ids.includes(row.workspace) ? "unstar" : "star");
          return {
            ...menu,
            items: [
              {
                kind: "run",
                icon: Star,
                id: linearPlugin.id("favorite"),
                title,
                danger: false,
                run: async () => change(row.workspace),
              },
              ...menu.items,
            ],
          };
        },
      },
    }),
    [model, ids, change],
  );
}

export function LinearRail({ model: base }: { model: RailModel }) {
  const { t } = useMessages(coding);
  const text = useMessageText();
  const { t: label } = useMessages(messages);
  const [ids, set] = usePageSlot(favorites, base.root);
  const change = useMemo(
    () => (id: WorkspaceId) => set((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    [set],
  );
  const model = useRail(base, ids, change);
  const { root, sections } = model;
  return (
    <nav className={styles.rail} data-coding-rail={root} aria-label={t("rail")}>
      <div className={styles.toolbar} data-coding-rail-actions="">
        <h2>{label("projects")}</h2>
        <div className={styles.tools}>
          <WorkspaceTools model={model} />
          {sections.map(({ part, slot, component: Section }) =>
            slot === "header" && part === "pi.coding.search" ? <Section key={part} root={root} model={model} /> : null,
          )}
          <NewAction key={root} model={model} />
        </div>
      </div>
      {sections.map(({ part, slot, component: Section }) =>
        slot === "header" && part !== "pi.coding.search" ? <Section key={part} root={root} model={model} /> : null,
      )}
      <div className={styles.browse} data-coding-browse="">
        {sections.map(({ part, slot, component: Section, title }) =>
          slot === "body" && part !== "tenpi.pickup.shortcut" ? (
            <section data-coding-section={part} key={part}>
              {part === "pi.coding.pinned-section" && ids.length > 0 && (
                <Favorites model={model} ids={ids} change={change} />
              )}
              {title !== undefined && <h3>{text(title)}</h3>}
              {part === "pi.coding.places" ? (
                <MachineTree key={root} model={model} Places={Section} />
              ) : (
                <Section root={root} model={model} />
              )}
            </section>
          ) : null,
        )}
      </div>
      <div className={styles.shortcuts}>
        <SidebarHome />
        {sections.map(({ part, component: Section }) =>
          part === "tenpi.pickup.shortcut" ? <Section key={part} root={root} model={model} /> : null,
        )}
      </div>
    </nav>
  );
}

function Favorites({
  model,
  ids,
  change,
}: {
  model: RailModel;
  ids: readonly WorkspaceId[];
  change: (id: WorkspaceId) => void;
}) {
  const { t } = useMessages(messages);
  const answer = model.source.useLevel(model.root, model.rootPath);
  const [fold, setFold] = usePageSlot(collapsed, `${model.root}:favorites`);
  if (answer.kind !== "ready") return null;
  const visible = model
    .level(answer.value)
    .places.filter(
      (row) =>
        row.kind === "workspace" &&
        row.workspaceKind === Project.name &&
        row.presence.kind === "present" &&
        ids.includes(row.workspace),
    );
  if (!visible.length) return null;
  return (
    <section>
      <button type="button" className={styles.fold} aria-expanded={!fold} onClick={() => setFold(!fold)}>
        <Chevron />
        {t("favorites")}
      </button>
      {!fold &&
        visible.map((row) => (
          <Favorite key={row.workspace} row={row} model={model} remove={() => change(row.workspace)} />
        ))}
    </section>
  );
}
function Favorite({ model, row, remove }: { model: RailModel; row: RailRow; remove: () => void }) {
  const { t } = useMessages(messages);
  const active = model.state.useSelected(row);
  return (
    <div className={styles.favorite}>
      <button type="button" onClick={remove} aria-label={`${t("unstar")} · ${row.name}`} title={t("unstar")}>
        <Star />
      </button>
      <a href={model.linkOf(row)} aria-current={active ? "page" : undefined}>
        <span>{row.name}</span>
        <ProjectMachine row={row} />
      </a>
    </div>
  );
}
// New is not a contributed section. Use Roam's own session route, recommended
// kinds and AddThing sheet (including third-party make forms).
function NewAction({ model }: { model: RailModel }) {
  const { t } = useMessages(coding);
  const { t: label } = useMessages(messages);
  const facts = model.source.useFacts(model.root);
  const recommended = useRegistry(Recommended);
  const names = useNames();
  const icon = useKindIcon();
  const [adding, setAdding] = useState<KindName | null>();
  const rootFacts = facts.kind === "ready" ? facts.value : undefined;
  const offered = model.offersAny(rootFacts);
  const makes = rootFacts?.makes ?? [];
  const items = new Set<KindName | null>();
  for (const row of rootFacts ? (recommended?.get(rootFacts.kind) ?? []) : []) {
    if (row.app !== undefined && row.app !== CodingApp) continue;
    for (const entry of row.kinds) if (makes.includes(entry.name)) items.add(entry.name);
  }
  if (offered) items.add(null);
  const choose = (key: KindName | null) =>
    key === SessionWorkspace.name ? navigate(homePath(["~new", model.root], CodingApp)) : setAdding(key);
  const close = () => setAdding(undefined);
  return (
    <div className={styles.newAction}>
      <Menu.Root>
        <Menu.Trigger
          aria-label={`${t("newMore")} · ${label("visibility")}`}
          title={label("visibility")}
          data-coding-new-more=""
        >
          <MoreHorizIcon />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner align="end" sideOffset={4}>
            <Menu.Popup data-coding-new-menu="" finalFocus={adding === undefined ? undefined : false}>
              {[...items].map((key) => {
                const Icon = key ? icon(key) : AddIcon;
                const title =
                  key === null
                    ? t("newAny")
                    : key === Project.name
                      ? t("newProject")
                      : key === SessionWorkspace.name
                        ? t("newSession")
                        : t("newKind", names.kind(key));
                return (
                  <Menu.Item closeOnClick key={key ?? "any"} icon={<Icon />} onClick={() => choose(key)}>
                    {title}
                  </Menu.Item>
                );
              })}
              {offered && <Menu.Separator />}
              {(["none", "content", "all"] as const).map((key) => (
                <Menu.Item
                  key={key}
                  closeOnClick
                  icon={model.thingsShown === key ? <CheckIcon /> : undefined}
                  onClick={() => model.showThings(key)}
                >
                  {label(key)}
                </Menu.Item>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      {offered && (
        <button
          type="button"
          data-coding-new=""
          aria-label={t("new")}
          title={makes.includes(SessionWorkspace.name) ? t("newSession") : t("newAny")}
          onClick={() => choose(makes.includes(SessionWorkspace.name) ? SessionWorkspace.name : null)}
        >
          <AddIcon />
        </button>
      )}
      {adding !== undefined && (
        <AddThing
          workspace={model.root}
          opens
          {...(adding ? { start: { kind: adding } } : {})}
          onClose={close}
          onAdded={close}
        />
      )}
    </div>
  );
}
