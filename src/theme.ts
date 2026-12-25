import { useLayoutEffect } from "react";

// Load the base theme before the surface overrides.
import styles from "./styles/theme.module.css";
import overlays from "./styles/overlays.module.css";
import settings from "./styles/settings.module.css";
import pages from "./styles/pages.module.css";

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

// Arrow navigation can leave part of a tab (including the focus ring) outside a narrow pane.
function revealFocusedTab(event: FocusEvent) {
  const target = event.target;
  if (!(target instanceof Element) || !target.matches('[role="tab"]:focus-visible')) return;
  const tab = target.closest('[data-coding-app="desktop"] [data-pane-tabs] [data-cut] [data-pane-tab]');
  tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

export function LinearTheme() {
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
