import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Components, componentOf, homePath, pageHold, PiMark, PiSettings, useLinkHref, useMessages } from "@earendil-works/pi-roam/v1/web";
import { CodingRailSections, type RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { composerPart, ComposerFooterView, type ComposerFooterViewProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useLayoutEffect, useRef } from "react";
import { linearPlugin } from "./plugin.ts";
import styles from "./theme.module.css";
import overlays from "./overlays.module.css";
import settings from "./settings.module.css";
import pages from "./pages.module.css";

const messages = linearPlugin.messages({
	en: { home: "Home", workspace: "Workspace", visibility: "Show in sidebar", none: "Places only", content: "Content", all: "All things" },
	de: { home: "Startseite", workspace: "Arbeitsbereich", visibility: "In der Seitenleiste anzeigen", none: "Nur Orte", content: "Inhalte", all: "Alle Dinge" },
	"zh-Hant": { home: "首頁", workspace: "工作區", visibility: "側邊欄顯示項目", none: "僅位置", content: "內容", all: "所有項目" },
	"zh-Hans": { home: "首页", workspace: "工作区", visibility: "侧栏显示项目", none: "仅位置", content: "内容", all: "所有项目" },
});

// Safari pans the visual viewport for the keyboard without shrinking the page's 100dvh layout.
function followKeyboard() {
	const viewport = window.visualViewport;
	if (!viewport) return;
	const root = document.documentElement;
	let frame = 0;
	const clear = () => {
		root.removeAttribute("data-linear-keyboard");
		root.style.removeProperty("--linear-visible-height");
		root.style.removeProperty("--linear-visible-top");
	};
	const measure = () => {
		frame = 0;
		// Leave pinch zoom, address bar changes and browsers that resize the layout alone.
		if (Math.abs(viewport.scale - 1) > 0.01 || root.clientHeight - viewport.height < 150) {
			if (root.hasAttribute("data-linear-keyboard")) clear();
			return;
		}
		root.style.setProperty("--linear-visible-height", `${viewport.height}px`);
		root.style.setProperty("--linear-visible-top", `${Math.max(0, viewport.offsetTop)}px`);
		root.setAttribute("data-linear-keyboard", "");
	};
	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(measure);
	};
	measure();
	viewport.addEventListener("resize", schedule);
	viewport.addEventListener("scroll", schedule);
	window.addEventListener("resize", schedule);
	return () => {
		viewport.removeEventListener("resize", schedule);
		viewport.removeEventListener("scroll", schedule);
		window.removeEventListener("resize", schedule);
		cancelAnimationFrame(frame);
		clear();
	};
}

// A draft can wrap without a newline. Measure only this composer's editable, including its chips.
function DraftLayout() {
	const anchor = useRef<HTMLSpanElement>(null);
	useLayoutEffect(() => {
		const panel = anchor.current?.closest("[data-composer-below]")?.previousElementSibling;
		const field = panel?.querySelector<HTMLElement>("[data-composer-field]");
		const prompt = field?.querySelector<HTMLElement>("[data-message]");
		if (!field || !prompt) return;
		let frame = 0;
		const measure = () => {
			frame = 0;
			if (!prompt.clientWidth) return;
			const style = getComputedStyle(prompt);
			const height = prompt.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
			let expanded = height > parseFloat(style.lineHeight) * 1.5;
			// Widening the editor can unwrap a line. Collapse only when it fits between the two buttons again.
			if (!expanded && field.hasAttribute("data-linear-expanded") && !prompt.hasAttribute("data-empty")) {
				const range = document.createRange();
				range.selectNodeContents(prompt);
				const box = getComputedStyle(field);
				const action = parseFloat(box.getPropertyValue("--linear-action"));
				const compact = field.clientWidth - parseFloat(box.paddingInlineStart) - parseFloat(box.paddingInlineEnd) - 2 * action;
				expanded = range.getBoundingClientRect().width + 2 * parseFloat(box.getPropertyValue("--linear-indent")) > compact;
			}
			field.toggleAttribute("data-linear-expanded", expanded);
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(measure);
		};
		const size = new ResizeObserver(schedule);
		const text = new MutationObserver(schedule);
		size.observe(prompt);
		text.observe(prompt, { childList: true, characterData: true, subtree: true });
		measure();
		return () => {
			size.disconnect();
			text.disconnect();
			cancelAnimationFrame(frame);
			field.removeAttribute("data-linear-expanded");
		};
	}, []);
	return <span ref={anchor} data-linear-measure="" hidden />;
}

// Arrow navigation can leave part of a tab (including the focus ring) outside a narrow pane.
function revealFocusedTab(event: FocusEvent) {
	const target = event.target;
	if (!(target instanceof Element) || !target.matches('[role="tab"]:focus-visible')) return;
	const tab = target.closest('[data-coding-app="desktop"] [data-pane-tabs] [data-cut] [data-pane-tab]');
	tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function LinearTheme() {
	useLayoutEffect(followKeyboard, []);
	useLayoutEffect(() => {
		document.addEventListener("focusin", revealFocusedTab);
		return () => document.removeEventListener("focusin", revealFocusedTab);
	}, []);
	useLayoutEffect(() => {
		// Elanor resolves its font and color aliases at the root, above the app and its portals.
		const classes = document.documentElement.classList;
		const theme = [styles.linear, overlays.linear, settings.linear, pages.linear];
		classes.add(...theme);
		return () => classes.remove(...theme);
	}, []);
	return null;
}

function SidebarHome() {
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

function WorkspaceTools({ model }: { model: RailModel }) {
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
				{visibility.map((value) => <option key={value} value={value}>{t(value)}</option>)}
			</select>
		</div>
	);
}

// The settings list stays mounted when a detail changes, but its buttons lack a current state.
function SettingsSelection() {
	const anchor = useRef<HTMLLIElement>(null);
	useLayoutEffect(() => {
		const list = anchor.current?.closest("[data-things-list]");
		const split = list?.closest("[data-coding-place-settings]");
		if (!list || !split) return;
		let current: Element | null = null;
		const sync = () => {
			const detail = split.querySelector<HTMLElement>(":scope > [data-coding-settings-detail]");
			const id = detail && CSS.escape(detail.dataset.codingSettingsDetail ?? "");
			const row = id ? list.querySelector(`[data-things-row="${id}"], [data-things-kind-item="${id}"]`) : null;
			if (row === current) return;
			current?.removeAttribute("aria-current");
			row?.setAttribute("aria-current", "page");
			current = row;
		};
		const observer = new MutationObserver(sync);
		observer.observe(split, { childList: true });
		observer.observe(list, { childList: true, subtree: true });
		sync();
		return () => {
			observer.disconnect();
			current?.removeAttribute("aria-current");
		};
	}, []);
	return <li ref={anchor} hidden />;
}

function SessionControls({ location, pickers, figures }: ComposerFooterViewProps) {
	return (
		<>
			<div data-linear-settings="">{location}{pickers}</div>
			<div data-linear-usage="">{figures}</div>
		</>
	);
}

export default defineFacet((_host, self) => {
	pageHold(self, LinearTheme);
	composerPart(self, { slot: "below", part: linearPlugin.id("draft-layout"), component: DraftLayout });
	self.contribute(Translations, messages.translations);
	self.contribute(PiSettings, [{ slot: "things", part: linearPlugin.id("settings-selection"), order: 0, component: SettingsSelection }]);
	self.contribute(CodingRailSections, [
		{ slot: "header", part: linearPlugin.id("home"), order: 1, component: SidebarHome },
		{ slot: "body", part: linearPlugin.id("workspace"), order: 49, component: WorkspaceTools },
	]);
	self.contribute(Components, [componentOf(ComposerFooterView, SessionControls, { replaces: true })]);
});
