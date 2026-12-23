import { useRef, type PointerEvent } from "react";

export function dismissSheet(done: () => void) {
  const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
  if (!dialog || !matchMedia("(max-width: 700px)").matches) return done();
  if (dialog.hasAttribute("data-closing")) return;
  dialog.setAttribute("data-closing", "");
  dialog.style.removeProperty("--pull");
  const exit = dialog
    .getAnimations()
    .find(
      (a) => a instanceof CSSTransition && a.transitionProperty === "translate",
    );
  if (exit) exit.finished.then(done, done);
  else done();
}

export default function DragHandle({ close }: { close?: () => void }) {
  const drag = useRef<{
    start: number;
    time: number;
    panel: HTMLElement;
  } | null>(null);

  function begin(e: PointerEvent<HTMLDivElement>) {
    const panel = e.currentTarget.closest<HTMLElement>("dialog, [popover]");
    if (
      !panel ||
      !e.isPrimary ||
      e.button !== 0 ||
      panel.hasAttribute("data-closing")
    )
      return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { start: e.clientY, time: e.timeStamp, panel };
    panel.setAttribute("data-dragging", "");
  }

  function finish(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !e.isPrimary) return;
    const { start, time, panel } = drag.current;
    drag.current = null;
    const distance = e.clientY - start;
    const fast =
      distance > 32 && distance / Math.max(1, e.timeStamp - time) > 0.55;
    panel.removeAttribute("data-dragging");
    if (
      e.type === "pointerup" &&
      (fast || distance >= Math.min(110, panel.offsetHeight * 0.3))
    ) {
      if (close) close();
      else panel.hidePopover();
    }
    panel.style.removeProperty("--pull");
  }

  return (
    <div
      className="dragHandle"
      aria-hidden="true"
      onPointerDown={begin}
      onPointerMove={(e) => {
        if (!e.isPrimary || !drag.current) return;
        const { start, panel } = drag.current;
        panel.style.setProperty(
          "--pull",
          Math.max(0, e.clientY - start) + "px",
        );
      }}
      onLostPointerCapture={finish}
      onPointerUp={finish}
      onPointerCancel={finish}
    />
  );
}
