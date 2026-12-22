import { flushSync } from "react-dom";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { add, fmt } from "./data";
import "./calendar.css";

const monthStart = (day: string) => day.slice(0, 7) + "-01";
const monday = (day: string) =>
  add(day, -((new Date(day + "T12:00:00").getDay() + 6) % 7));

export default function SessionCalendar({
  initial,
  today,
}: {
  initial: string;
  today: string;
}) {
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
  return (
    <div className="sessionCalendar" role="group" aria-label="Session date">
      <input type="hidden" name="date" value={selected} />
      <div className="dateCaption">
        Session date{" "}
        <strong aria-live="polite">
          {fmt(selected, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </strong>
      </div>
      <div className="datePanel">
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
