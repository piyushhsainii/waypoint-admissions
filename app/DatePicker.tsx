import { flushSync } from "react-dom";
import { useId, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { add, fmt } from "./data";
import "./calendar.css";

const monthStart = (day: string) => day.slice(0, 7) + "-01";
const monday = (day: string) =>
  add(day, -((new Date(day + "T12:00:00").getDay() + 6) % 7));

export default function DatePicker({
  label = "Session date",
  onChange,
  initial,
  today,
}: {
  label?: "Session date" | "Due date";
  onChange?: (date: string) => void;
  initial: string;
  today: string;
}) {
  const compact = label === "Due date";
  const popupId = useId();
  const popup = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [choice, setChoice] = useState(initial);
  const selected = choice < today ? today : choice;
  const [view, setView] = useState(monthStart(initial));
  const month = view < monthStart(today) ? monthStart(today) : view;
  const start = monday(month);
  const next = monthStart(add(month, 31));
  const week = monday(selected);
  const grid = useRef<HTMLDivElement>(null);
  const entry =
    monthStart(selected) === month ? selected : month < today ? today : month;
  function pick(button: HTMLButtonElement, date: string) {
    setChoice(date);
    setView(monthStart(date));
    onChange?.(date);
    if (compact) {
      popup.current?.hidePopover();
      trigger.current?.focus({ preventScroll: true });
      return;
    }
    const time = button.form?.elements.namedItem(
      "time",
    ) as HTMLInputElement | null;
    time?.setCustomValidity("");
  }
  function move(date: string) {
    const target = date < today ? today : date;
    if (monthStart(target) !== month)
      flushSync(() => setView(monthStart(target)));
    grid.current
      ?.querySelector<HTMLButtonElement>('[data-day="' + target + '"]')
      ?.focus();
  }
  const formatted = fmt(selected, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  function positionPopup() {
    const panel = popup.current;
    if (!panel?.matches(":popover-open") || !trigger.current) return;
    const field = trigger.current.getBoundingClientRect();
    const { offsetHeight: h, offsetWidth: w } = panel;
    const top = field.top >= h + 16 ? field.top - h - 8 : field.bottom + 8;
    panel.style.top =
      Math.max(8, Math.min(top, window.innerHeight - h - 8)) + "px";
    panel.style.left =
      Math.max(8, Math.min(field.left, window.innerWidth - w - 8)) + "px";
  }
  return (
    <div className="sessionCalendar" role="group" aria-label={label}>
      <input type="hidden" name="date" value={selected} />
      {compact ? (
        <>
          <div className="dateCaption">{label}</div>
          <button
            ref={trigger}
            className="dateTrigger"
            type="button"
            aria-label={label + ", " + formatted}
            popoverTarget={popupId}
            onClick={() => setView(monthStart(selected))}
          >
            {formatted}
            <CalendarDays size={17} />
          </button>
        </>
      ) : (
        <div className="dateCaption">
          {label}
          <strong aria-live="polite">{formatted}</strong>
        </div>
      )}
      <div
        className="datePanel"
        ref={popup}
        id={popupId}
        popover={compact ? "auto" : undefined}
        onToggle={(e) => {
          if (e.currentTarget.matches(":popover-open")) {
            positionPopup();
            grid.current
              ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
              ?.focus({ preventScroll: true });
          }
        }}
      >
        <div className="monthNav">
          <button
            type="button"
            aria-label="Previous month"
            disabled={month === monthStart(today)}
            onClick={() => setView(monthStart(add(month, -1)))}
          >
            <ChevronLeft size={16} />
          </button>
          <span aria-live="polite">
            {fmt(month, { month: "long", year: "numeric" })}
          </span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setView(next)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="dayNames" aria-hidden="true">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div ref={grid}>
          {Array.from({ length: 6 }, (_, i) => {
            const first = add(start, i * 7);
            return (
              <div
                key={first}
                className={"dateWeek" + (week === first ? " chosenWeek" : "")}
              >
                {Array.from({ length: 7 }, (_, j) => {
                  const day = add(first, j);
                  return (
                    <button
                      type="button"
                      key={day}
                      disabled={day < today}
                      data-day={day}
                      tabIndex={day === entry ? 0 : -1}
                      aria-label={fmt(day, { dateStyle: "full" })}
                      aria-pressed={selected === day}
                      aria-current={day === today ? "date" : undefined}
                      className={
                        monthStart(day) !== month ? "outsideMonth" : ""
                      }
                      onClick={(e) => pick(e.currentTarget, day)}
                      onKeyDown={(e) => {
                        const offsets: Record<string, number> = {
                          ArrowLeft: -1,
                          ArrowRight: 1,
                          ArrowUp: -7,
                          ArrowDown: 7,
                          Home: -j,
                          End: 6 - j,
                        };
                        if (Object.hasOwn(offsets, e.key)) {
                          e.preventDefault();
                          move(add(day, offsets[e.key]));
                        }
                      }}
                    >
                      <span>{Number(day.slice(-2))}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
