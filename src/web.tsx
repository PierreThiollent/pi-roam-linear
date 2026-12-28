import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { Components, componentOf, pageHold, PiSettings } from "@earendil-works/pi-roam/v1/web";
import { TitleBarView } from "@earendil-works/pi-roam/v1/web/chrome";
import { CodingRailRows, CodingRailSections, RailView } from "@earendil-works/pi-roam/v1/web/coding";
import { composerPart, ComposerFooterView } from "@earendil-works/pi-roam/v1/web/transcript";

import { DraftLayout, SessionControls } from "./composer.tsx";
import { LinearHeader } from "./header.tsx";
import { linearPlugin } from "./plugin.ts";
import { ProjectMachine } from "./project-machine.tsx";
import { LinearRail } from "./rail.tsx";
import { SettingsSelection } from "./settings.tsx";
import { messages, SidebarHome, WorkspaceTools } from "./sidebar.tsx";
import { LinearTheme } from "./theme.ts";

export default defineFacet((_host, self) => {
  pageHold(self, LinearTheme);
  composerPart(self, { slot: "below", part: linearPlugin.id("draft-layout"), component: DraftLayout });
  self.contribute(Translations, messages.translations);
  self.contribute(PiSettings, [
    { slot: "things", part: linearPlugin.id("settings-selection"), order: 0, component: SettingsSelection },
  ]);
  self.contribute(CodingRailRows, [{ kind: Project.name, line: ProjectMachine }]);
  self.contribute(CodingRailSections, [
    { slot: "header", part: linearPlugin.id("home"), order: 1, component: SidebarHome },
    { slot: "body", part: linearPlugin.id("workspace"), order: 49, component: WorkspaceTools },
  ]);
  self.contribute(Components, [
    componentOf(RailView, LinearRail, { replaces: true }),
    componentOf(TitleBarView, LinearHeader, { replaces: true }),
    componentOf(ComposerFooterView, SessionControls, { replaces: true }),
  ]);
});
