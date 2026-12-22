import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  ListFilter,
  ChevronDown,
  MessagesSquare,
  ClipboardCheck,
  CalendarClock,
  ArrowUpRight,
  X,
} from "lucide-react";
import {
  students,
  stages,
  milestones,
  starts,
  add,
  dateKey,
  fmt,
  type Store,
  type Session,
} from "./data";
import "./schedule.css";

const kinds = ["Sessions", "Tasks", "Deadlines"] as const;
type Kind = (typeof kinds)[number];
const icons = [MessagesSquare, ClipboardCheck, CalendarClock];
type Props = {
  clock: number;
  today: string;
  day: string;
  setDay: (date: string) => void;
  sessions: Session[];
  data: Store;
  open: (id: number) => void;
  showAll: (type: Kind) => void;
};

function shiftMonth(day: string, delta: number) {
  const d = new Date(day + "T12:00:00");
  const original = d.getDate();
  d.setMonth(d.getMonth() + delta, 1);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(original, last));
  return dateKey(d);
}

export default function Schedule({
  clock,
  today,
  day,
  setDay,
  sessions,
  data,
  open,
  showAll,
}: Props) {
  const [finding, setFinding] = useState(false);
  const [kind, setKind] = useState<Kind>("Sessions");
  const [search, setSearch] = useState(""),
    [stage, setStage] = useState(""),
    [filter, setFilter] = useState(false);
  const [expanded, setExpanded] = useState("");
  const entries = {
    Sessions: sessions.map((s) => ({
      ...s,
      detail:
        new Date(s.date + "T" + s.time).toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        }) + (starts(s) <= clock ? " · Started" : " · Local time"),
    })),
    Tasks: data.tasks
      .filter((t) => !t.done)
      .map((t) => ({
        ...t,
        date: t.due,
        detail: t.review
          ? "Awaiting your review"
          : t.me
            ? "Assigned to you"
            : "Waiting on student",
      })),
    Deadlines: milestones(data)
      .filter((d) => !d.resolved)
      .map((d) => ({
        id: d.id,
        title: d.label,
        date: d.date,
        detail: "Application milestone",
      })),
  };
  const matchesFilter = (e: { id: number; title: string }) =>
    (!stage || students[e.id].stage === stage) &&
    (students[e.id].name + " " + e.title)
      .toLowerCase()
      .includes(search.toLowerCase().trim());
  const matches = entries[kind]
    .map((e, index) => ({ ...e, index }))
    .filter(matchesFilter);
  const list = matches.filter((e) => e.date === day);
  function change(date: string) {
    setExpanded("");
    setDay(date);
  }
  const step = (delta: number, unit: "month" | "day") => (
    <button
      className="step"
      aria-label={(delta < 0 ? "Previous " : "Next ") + unit}
      onClick={() =>
        change(unit === "month" ? shiftMonth(day, delta) : add(day, delta))
      }
    >
      {delta < 0 ? <ChevronLeft /> : <ChevronRight />}
    </button>
  );
  return (
    <section className="card schedule" aria-label="Schedule">
      <header>
        <h2>
          <CalendarDays />
          Schedule
        </h2>
        <div>
          {day !== today && (
            <button className="jump" onClick={() => change(today)}>
              Today
            </button>
          )}
          <button
            className="agendaSearch"
            aria-expanded={finding}
            aria-label="Toggle schedule search"
            onClick={() => {
              setFinding(!finding);
              setSearch("");
            }}
          >
            <Search />
          </button>
          <button
            aria-label="Filter schedule by stage"
            aria-expanded={filter}
            className={stage ? "hasFilter" : ""}
            onClick={() => setFilter(!filter)}
          >
            <ListFilter />
          </button>
          <button
            className="see"
            onClick={() => showAll(kind)}
            aria-label={"View all " + kind.toLowerCase()}
          >
            See all
          </button>
        </div>
      </header>
      <div className="month">
        {step(-1, "month")}
        <strong aria-live="polite">
          {fmt(day, { month: "short", year: "numeric" })}
        </strong>
        {step(1, "month")}
      </div>
      <div className="days">
        {step(-1, "day")}
        {[-2, -1, 0, 1, 2].map((offset) => {
          const date = add(day, offset);
          const hasItems = matches.some((e) => e.date === date);
          return (
            <button
              key={offset}
              className="day"
              aria-current={date === today ? "date" : undefined}
              aria-pressed={date === day}
              aria-label={fmt(date, { dateStyle: "full" })}
              onClick={() => change(date)}
            >
              <span>{fmt(date, { weekday: "short" })}</span>
              <b>{date.slice(-2)}</b>
              {hasItems && <i />}
            </button>
          );
        })}
        {step(1, "day")}
      </div>
      {finding && (
        <div className="findEvent">
          <Search />
          <input
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSearch("");
                setFinding(false);
              }
            }}
            type="search"
            value={search}
            aria-label="Search schedule"
            placeholder="Search..."
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            aria-label="Close schedule search"
            onClick={() => {
              setSearch("");
              setFinding(false);
            }}
          >
            <X />
          </button>
        </div>
      )}
      {filter && (
        <div className="scheduleFilter">
          <select
            aria-label="Schedule stage"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
          >
            <option value="">All stages</option>
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            aria-label="Clear stage filter"
            onClick={() => {
              setFilter(false);
              setStage("");
            }}
          >
            <X />
          </button>
        </div>
      )}
      <div className="kinds" role="group" aria-label="Schedule type">
        {kinds.map((v, i) => {
          const Icon = icons[i];
          const count = entries[v].filter(
            (e) => e.date === day && matchesFilter(e),
          ).length;
          return (
            <button
              aria-pressed={kind === v}
              key={v}
              onClick={() => {
                setKind(v);
                setExpanded("");
              }}
            >
              <Icon />
              <span className="kindCount">({count})</span> {v}
            </button>
          );
        })}
      </div>
      <div className="agendaList">
        {list.map((e) => {
          const student = students[e.id],
            key = [kind, e.index, e.id, e.date, e.title, e.detail].join("-");
          const isOpen = expanded === key;
          const task = data.tasks.find((t) => t.id === e.id && !t.done);
          return (
            <article key={key} className={"booking tone" + (e.id % 3)}>
              <button
                className="bookingTop"
                aria-expanded={isOpen}
                onClick={() => setExpanded(isOpen ? "" : key)}
              >
                <span>
                  <strong>{e.title}</strong>
                  <span>{e.detail}</span>
                </span>
                <ChevronDown />
              </button>
              <button className="participant" onClick={() => open(e.id)}>
                <span className={"avatar av" + (e.id % 7)}>
                  {student.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </span>
                <strong>{student.name}</strong>
                <small>
                  {
                    [
                      "Interview",
                      "Primary",
                      "MCAT",
                      "Essays",
                      "Activities",
                      "Schools",
                    ][stages.indexOf(student.stage)]
                  }
                </small>
              </button>
              {isOpen && (
                <div className="expandedBooking">
                  <p>
                    {data.profiles?.[e.id]?.School ||
                      student.school ||
                      "School not provided"}{" "}
                    · {student.stage}
                  </p>
                  {task && kind !== "Tasks" && (
                    <p>
                      Next task · {task.title} ({fmt(task.due)})
                    </p>
                  )}
                  <button onClick={() => open(e.id)}>
                    Open student <ArrowUpRight />
                  </button>
                </div>
              )}
            </article>
          );
        })}
        {!list.length && (
          <div className="empty">
            <p>
              No {search || stage ? "matching " : ""}
              {kind.toLowerCase()} for {fmt(day)}.
            </p>
            {(search || stage) && (
              <button
                onClick={() => {
                  setSearch("");
                  setStage("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
