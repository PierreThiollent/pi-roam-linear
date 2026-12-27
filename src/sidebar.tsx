import { homePath, PiMark, useLinkHref, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";

import { linearPlugin } from "./plugin.ts";

export const messages = linearPlugin.messages({
  en: {
    search: "Search or run a command…",
    home: "Home",
    workspace: "Workspace",
    visibility: "Show in sidebar",
    none: "Places only",
    content: "Content",
    all: "All things",
  },
  fr: {
    search: "Recherche et commandes…",
    home: "Accueil",
    workspace: "Espace",
    visibility: "Afficher dans la barre latérale",
    none: "Espaces",
    content: "Contenu",
    all: "Tout",
  },
  de: {
    search: "Suchen oder Befehl ausführen…",
    home: "Startseite",
    workspace: "Arbeitsbereich",
    visibility: "In der Seitenleiste anzeigen",
    none: "Nur Orte",
    content: "Inhalte",
    all: "Alle Dinge",
  },
  "zh-Hant": {
    search: "搜尋或執行指令…",
    home: "首頁",
    workspace: "工作區",
    visibility: "側邊欄顯示項目",
    none: "僅位置",
    content: "內容",
    all: "所有項目",
  },
  "zh-Hans": {
    search: "搜索或运行命令…",
    home: "首页",
    workspace: "工作区",
    visibility: "侧栏显示项目",
    none: "仅位置",
    content: "内容",
    all: "所有项目",
  },
});

export function SidebarHome() {
  const href = useLinkHref();
  const { t } = useMessages(messages);
  return (
    <a data-linear-home="" href={href(homePath([]))} aria-label={`Pi Roam — ${t("home")}`} title={t("home")}>
      <PiMark size={18} />
      <span>Pi Roam</span>
    </a>
  );
}

const visibility = ["none", "content", "all"] as const;

export function WorkspaceTools({ model }: { model: RailModel }) {
  const { t } = useMessages(messages);
  return (
    <div data-linear-workspace="">
      <h3>{t("workspace")}</h3>
      <select
        aria-label={t("visibility")}
        title={t("visibility")}
        value={model.thingsShown}
        onChange={(event) => {
          const choice = visibility[event.currentTarget.selectedIndex];
          if (choice !== undefined) model.showThings(choice);
        }}
      >
        {visibility.map((value) => (
          <option key={value} value={value}>
            {t(value)}
          </option>
        ))}
      </select>
    </div>
  );
}
