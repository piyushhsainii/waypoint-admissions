import DragHandle from "./DragHandle";
import { useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Clock3, Check } from "lucide-react";
import "./time.css";

const pad = (n: number) => String(n).padStart(2, "0");
const hours = Array.from({ length: 12 }, (_, i) => pad(i + 1));
const minutes = Array.from({ length: 60 }, (_, i) => pad(i));
const periods = ["AM", "PM"];
function split(time: string) {
  const [h, m] = time.split(":");
  return [pad(Number(h) % 12 || 12), m, Number(h) < 12 ? "AM" : "PM"];
}
export type TimeField = { report: (message: string) => void };
export default function TimePicker({
  initial = "",
  ref,
  label = "Start time",
}: {
  initial?: string;
  ref: Ref<TimeField>;
  label?: string;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState(initial);
  const [draft, setDraft] = useState(split(initial || "09:00"));
  const [error, setError] = useState("");
  useImperativeHandle(
    ref,
    () => ({
      report(message) {
        setError(message);
        if (message) trigger.current?.focus();
      },
    }),
    [],
  );
  function choose(column: number, item: string) {
    setDraft((prev) => prev.map((v, i) => (i === column ? item : v)));
  }
  function show() {
    const el = panel.current;
    if (!el || !trigger.current || !el.matches(":popover-open")) return;
    const rect = trigger.current.getBoundingClientRect();
    const top =
      rect.top >= el.offsetHeight + 16
        ? rect.top - el.offsetHeight - 8
        : rect.bottom + 8;
    el.style.top =
      Math.max(8, Math.min(top, innerHeight - el.offsetHeight - 8)) + "px";
    el.style.left =
      Math.max(8, Math.min(rect.left, innerWidth - el.offsetWidth - 8)) + "px";
    el.querySelectorAll<HTMLElement>("[aria-checked=true]").forEach(
      (button) => {
        const list = button.parentElement!;
        list.scrollTop =
          button.offsetTop - (list.clientHeight - button.offsetHeight) / 2;
      },
    );
    el.querySelector<HTMLElement>("[aria-checked=true]")?.focus({
      preventScroll: true,
    });
  }
  function done() {
    const hour = (Number(draft[0]) % 12) + (draft[2] === "PM" ? 12 : 0);
    setValue(pad(hour) + ":" + draft[1]);
    setError("");
    panel.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  }
  const [h, m, period] = split(value || "09:00");
  return (
    <div className="timeField">
      <input type="hidden" name="time" value={value} />
      <div className="dateCaption">{label}</div>
      <button
        type="button"
        className="dateTrigger"
        ref={trigger}
        aria-label={
          label + ", " + (value ? h + ":" + m + " " + period : "Select time")
        }
        aria-invalid={!!error}
        aria-describedby={error ? id + "-error" : undefined}
        popoverTarget={id}
        onClick={() => setDraft(split(value || "09:00"))}
      >
        {value ? h + ":" + m + " " + period : "Select time"}
        <Clock3 size={17} />
      </button>
      {error && (
        <p id={id + "-error"} role="alert">
          {error}
        </p>
      )}
      <div
        className="datePanel timePanel"
        ref={panel}
        id={id}
        popover="auto"
        onToggle={show}
        role="dialog"
        aria-label="Choose local time"
      >
        <DragHandle />
        <div className="timeColumns">
          {[hours, minutes, periods].map((items, column) => {
            const name = ["Hour", "Minute", "Period"][column];
            return (
              <div key={name}>
                <small>{name}</small>
                <div role="radiogroup" aria-label={name}>
                  {items.map((item, index) => (
                    <button
                      type="button"
                      role="radio"
                      key={item}
                      aria-checked={draft[column] === item}
                      tabIndex={draft[column] === item ? 0 : -1}
                      onClick={() => choose(column, item)}
                      onKeyDown={(e) => {
                        const keys: Record<string, number> = {
                          ArrowDown: index + 1,
                          ArrowUp: index - 1,
                          Home: 0,
                          End: items.length - 1,
                        };
                        if (e.key === "Enter") {
                          e.preventDefault();
                          done();
                          return;
                        }
                        if (!Object.hasOwn(keys, e.key)) return;
                        e.preventDefault();
                        const next =
                          (keys[e.key] + items.length) % items.length;
                        choose(column, items[next]);
                        (
                          e.currentTarget.parentElement!.children[
                            next
                          ] as HTMLButtonElement
                        ).focus();
                      }}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="timeConfirm">
          <strong>
            {draft[0]}:{draft[1]} {draft[2]}
          </strong>
          <button type="button" className="primary" onClick={done}>
            <Check size={16} />
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
