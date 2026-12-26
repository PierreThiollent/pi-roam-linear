import { useSessionTabs } from "@earendil-works/pi-roam/v1/web/coding";
import type { ComposerFooterViewProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useLayoutEffect, useRef } from "react";

// A draft can wrap without a newline. Measure only this composer's editable, including its chips.
export function DraftLayout() {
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
        const compact =
          field.clientWidth - parseFloat(box.paddingInlineStart) - parseFloat(box.paddingInlineEnd) - 2 * action;
        expanded =
          range.getBoundingClientRect().width + 2 * parseFloat(box.getPropertyValue("--linear-indent")) > compact;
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

export function SessionControls({ location, pickers, figures }: ComposerFooterViewProps) {
  // Adding a view changes the shown pane without focusing its tab. The dock shares its session's tab model.
  const { area, shown } = useSessionTabs() ?? {};
  useLayoutEffect(() => {
    if (!area || !shown) return;
    const frame = requestAnimationFrame(() => {
      const tab = area.current?.querySelector(
        `[data-pane-tabs][data-focused] [data-cut] [data-pane-tab="${CSS.escape(shown)}"]`,
      );
      tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [area, shown]);

  return (
    <>
      <div data-linear-settings="">
        {location}
        {pickers}
      </div>
      <div data-linear-usage="">{figures}</div>
    </>
  );
}
