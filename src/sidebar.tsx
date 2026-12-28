import { homePath, PiMark, useLinkHref, useMessages, usePageSlot } from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";

import { linearPlugin } from "./plugin.ts";
import { grouped } from "./rail-state.tsx";

import styles from "./styles/rail.module.css";

export const messages = linearPlugin.messages({
  en: {
    favorites: "Favorites",
    star: "Add to favorites",
    unstar: "Remove from favorites",
    other: "Other items",
    byMachine: "Group by machine",
    ready: "Available (last known)",
    offline: "Unavailable",
    waiting: "Needs your attention",
    createProject: "New project",
    projectName: "Project name",
    create: "Create",
    changeFolder: "Change folder",
    search: "Search or run a command…",
    home: "Home",
    workspace: "Workspace",
    visibility: "Show in sidebar",
    none: "Places only",
    content: "Content",
    all: "All things",
  },
  fr: {
    favorites: "Favoris",
    star: "Ajouter aux favoris",
    unstar: "Retirer des favoris",
    other: "Autres éléments",
    byMachine: "Grouper par machine",
    ready: "Disponible (dernier état connu)",
    offline: "Indisponible",
    waiting: "En attente de ta réponse",
    createProject: "Nouveau projet",
    projectName: "Nom du projet",
    create: "Créer",
    changeFolder: "Changer de dossier",
    search: "Recherche et commandes…",
    home: "Accueil",
    workspace: "Espace",
    visibility: "Afficher dans la barre latérale",
    none: "Espaces",
    content: "Contenu",
    all: "Tout",
  },
  de: {
    favorites: "Favoriten",
    star: "Zu Favoriten hinzufügen",
    unstar: "Aus Favoriten entfernen",
    other: "Weitere Einträge",
    byMachine: "Nach Maschine gruppieren",
    ready: "Verfügbar (zuletzt bekannt)",
    offline: "Nicht verfügbar",
    waiting: "Eingabe erforderlich",
    createProject: "Neues Projekt",
    projectName: "Projektname",
    create: "Erstellen",
    changeFolder: "Ordner ändern",
    search: "Suchen oder Befehl ausführen…",
    home: "Startseite",
    workspace: "Arbeitsbereich",
    visibility: "In der Seitenleiste anzeigen",
    none: "Nur Orte",
    content: "Inhalte",
    all: "Alle Dinge",
  },
  "zh-Hant": {
    favorites: "我的最愛",
    star: "加入我的最愛",
    unstar: "從我的最愛移除",
    other: "其他項目",
    byMachine: "依機器分組",
    ready: "上次可用",
    offline: "無法使用",
    waiting: "需要你處理",
    createProject: "新增專案",
    projectName: "專案名稱",
    create: "建立",
    changeFolder: "變更資料夾",
    search: "搜尋或執行指令…",
    home: "首頁",
    workspace: "工作區",
    visibility: "側邊欄顯示項目",
    none: "僅位置",
    content: "內容",
    all: "所有項目",
  },
  "zh-Hans": {
    favorites: "收藏",
    star: "加入收藏",
    unstar: "取消收藏",
    other: "其他项目",
    byMachine: "按机器分组",
    ready: "上次可用",
    offline: "不可用",
    waiting: "需要你处理",
    createProject: "新建项目",
    projectName: "项目名称",
    create: "创建",
    changeFolder: "更改文件夹",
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
  const [byMachine, toggle] = usePageSlot(grouped, model.root);
  return (
    <div data-linear-workspace="">
      <h3>{t("workspace")}</h3>
      <button
        type="button"
        className={styles.toggle}
        aria-pressed={byMachine}
        title={t("byMachine")}
        aria-label={t("byMachine")}
        onClick={() => toggle(!byMachine)}
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          aria-hidden="true"
        >
          <rect x="1.5" y="2" width="13" height="5" rx="1.5" />
          <rect x="1.5" y="9" width="13" height="5" rx="1.5" />
          <path d="M4 4.5h2M4 11.5h2" />
        </svg>
      </button>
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
