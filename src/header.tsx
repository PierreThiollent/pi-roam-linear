import { useCommandKeys, useMe, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { TitleBarViewProps } from "@earendil-works/pi-roam/v1/web/chrome";
import { CommandMenuButton, OpenMenu } from "@earendil-works/pi-roam/v1/web/commands";
import type { ReactNode } from "react";

import { messages } from "./sidebar.tsx";

import styles from "./styles/header.module.css";

// Keep the host's drag regions, folding, status chips and actual account link. A shared
// tab row belongs to the panes; a phone already has its own search and account menu.
export function LinearHeader(props: TitleBarViewProps) {
  const { BuiltIn, title, account, form } = props;
  if (form !== "desktop") return <BuiltIn {...props} />;
  return (
    <BuiltIn
      {...props}
      title={
        <div className={styles.middle}>
          {title}
          <CommandBar />
        </div>
      }
      account={<Profile>{account}</Profile>}
    />
  );
}

function CommandBar() {
  const keys = useCommandKeys({ id: OpenMenu.id, title: OpenMenu.title });
  const { t } = useMessages(messages);
  return (
    <div className={styles.command}>
      <CommandMenuButton tipSide="bottom">
        <span className={styles.query}>{t("search")}</span>
        {keys && <kbd aria-hidden="true">{keys}</kbd>}
      </CommandMenuButton>
    </div>
  );
}

function Profile({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me?.kind !== "person" || !me.name.trim()) return children;
  const initial = Array.from(me.name.trim())[0]?.toLocaleUpperCase();
  return (
    <div className={styles.profile}>
      {children}
      <span className={styles.avatar} aria-hidden="true">
        {initial}
      </span>
    </div>
  );
}
