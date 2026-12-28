import { Sidebar } from "@earendil-works/elanor-react";
import { messages as coding } from "@earendil-works/pi-roam/v1/coding";
import {
  Apps,
  DockToRightIcon,
  homePath,
  InboxIcon,
  PiMark,
  SettingsIcon,
  useLinkHref,
  useMessages,
  useRegistry,
} from "@earendil-works/pi-roam/v1/web";
import type { RailFootModel } from "@earendil-works/pi-roam/v1/web/coding";

import { messages } from "./sidebar.tsx";

import styles from "./styles/rail-foot.module.css";

// A single destination, including when Pick Up is also the host's default.
// Resolve it from the live registry so disabling Pick Up restores Pi's home.
export function LinearFoot({ model }: { model: RailFootModel }) {
  const { frame, inbox, settings } = model;
  const { t } = useMessages(coding);
  const home = useMessages(messages).t("home");
  const href = useLinkHref();
  const apps = useRegistry(Apps);
  const pickup = Array.from(apps?.byId.values() ?? []).find(({ value }) => value.id === "tenpi.pickup.app")?.value.id;
  const compact = frame.kind === "sidebar" && frame.collapsed;
  const gear = t("settings");
  const collapse = t(compact ? "expandRail" : "collapseRail");
  return (
    <div data-coding-rail-foot="" className={compact ? styles.compact : styles.foot}>
      <a
        className={styles.item}
        data-coding-pi-mark=""
        href={href(homePath([], pickup))}
        aria-label={home}
        title={compact ? home : undefined}
      >
        <PiMark size={16} />
        {!compact && <span>{home}</span>}
      </a>
      {frame.kind === "sidebar" && (
        <Sidebar.Trigger
          data-coding-rail-collapse=""
          className={styles.trigger}
          aria-expanded={!compact}
          aria-pressed={undefined}
          aria-label={collapse}
        >
          <DockToRightIcon aria-hidden="true" />
        </Sidebar.Trigger>
      )}
      {inbox && (
        <button
          type="button"
          className={styles.item}
          data-coding-inbox-entry=""
          aria-label={inbox.label}
          title={compact ? inbox.label : undefined}
          aria-current={inbox.pressed ? "page" : undefined}
          aria-pressed={inbox.pressed}
          onClick={inbox.toggle}
        >
          <InboxIcon aria-hidden="true" />
          {!compact && <span>{inbox.tip}</span>}
          {inbox.waiting && <i aria-hidden="true" data-coding-inbox-badge="" />}
        </button>
      )}
      {settings && (
        <button
          type="button"
          className={styles.item}
          data-coding-pi-settings={settings.pressed ? "on" : "off"}
          aria-label={gear}
          title={compact ? gear : undefined}
          aria-pressed={settings.pressed}
          onClick={settings.toggle}
        >
          <SettingsIcon aria-hidden="true" />
          {!compact && <span>{gear}</span>}
        </button>
      )}
    </div>
  );
}
