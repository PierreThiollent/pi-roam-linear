import { arr, bool, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { plugin } from "@earendil-works/pi-roam/v1/web";

import styles from "./styles/rail.module.css";
const web = plugin("limouren.linear");
export const favorites = web.pageSlot<readonly WorkspaceId[]>("favorites", {
  initial: [],
  stored: { version: 1, schema: arr(WorkspaceId) },
});
export const grouped = web.pageSlot("grouped", { initial: true, stored: { version: 1, schema: bool() } });
export const collapsed = web.pageSlot("machine-fold", { initial: false, stored: { version: 1, schema: bool() } });

export function Chevron() {
  return (
    <svg className={styles.chevron} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="m4 2.5 3.5 3.5L4 9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
