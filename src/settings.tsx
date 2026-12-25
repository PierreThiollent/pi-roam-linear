import { useLayoutEffect, useRef } from "react";

// The settings list stays mounted when a detail changes, but its buttons lack a current state.
export function SettingsSelection() {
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
