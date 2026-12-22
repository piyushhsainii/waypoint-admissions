"use client";
import PriorityPills from "./PriorityPills";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  Moon,
  Sun,
  PanelLeft,
  LayoutGrid,
  Users,
  CalendarDays,
  CheckSquare,
  Flag,
  Clock3,
  FileText,
  Search,
  ChevronRight,
  ChevronLeft,
  CircleAlert,
  Plus,
  SlidersHorizontal,
  X,
  ArrowRight,
  ArrowUpDown,
  Menu,
  Layers,
  Video,
  CalendarPlus,
  CheckCircle2,
  ListChecks,
  ArrowUpRight,
  CalendarClock,
} from "lucide-react";
import {
  students,
  seed,
  add,
  cases,
  deadlines,
  fmt,
  dateKey,
  relative,
  labels,
  stages,
  type Store,
} from "./data";

const pages = [
  "Overview",
  "Students",
  "Tasks",
  "Sessions",
  "Overdue",
  "Awaiting review",
  "No session",
];
const icons = [
  LayoutGrid,
  Users,
  CheckSquare,
  CalendarDays,
  Clock3,
  FileText,
  CalendarClock,
];
const storage = "rounds.dashboard.v1";
function Avatar({ id }: { id: number }) {
  return (
    <span className={"avatar av" + (id % 7)}>
      {students[id].name
        .split(" ")
        .map((w) => w[0])
        .join("")}
    </span>
  );
}
function Status({ level }: { level: number }) {
  const Icon = [Flag, Clock3, CheckCircle2][level];
  return (
    <span className={"badge l" + level}>
      <Icon size={13} fill={level === 0 ? "currentColor" : "none"} />
      {labels[level]}
    </span>
  );
}
function time(t: string) {
  const h = Number(t.slice(0, 2));
  return (h % 12 || 12) + t.slice(2) + (h < 12 ? " AM" : " PM");
}
function Sheet({
  children,
  close,
  label,
}: {
  children: ReactNode;
  close: () => void;
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="sheet">
        <header>
          <strong>{label}</strong>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
export default function Dashboard() {
  const [taskView, setTaskView] = useState("All tasks");
  const [today, setToday] = useState(""),
    [data, setData] = useState<Store | null>(null);
  const [dark, setDark] = useState(false);
  function toggleTheme() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem("rounds.theme", theme);
    } catch {
      setWarning("Your theme will last for this visit only.");
    }
  }
  const [showAgenda, setShowAgenda] = useState(false);
  const [page, setPage] = useState(0),
    [active, setActive] = useState(-1),
    [query, setQuery] = useState(""),
    [stage, setStage] = useState(""),
    [owner, setOwner] = useState(""),
    [alpha, setAlpha] = useState(false);
  const [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false);
  const [modal, setModal] = useState(""),
    [id, setId] = useState(0),
    [day, setDay] = useState(""),
    [review, setReview] = useState(false),
    [form, setForm] = useState(""),
    [warning, setWarning] = useState("");
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
    const now = dateKey(new Date());
    setToday(now);
    setDay(now);
    try {
      const saved = localStorage.getItem(storage);
      setData(saved ? JSON.parse(saved) : seed(now));
    } catch {
      setData(seed(now));
      setWarning(
        "Browser storage unavailable. Changes will only last for this visit.",
      );
    }
    let current = now;
    const tick = setInterval(() => {
      const next = dateKey(new Date());
      if (next !== current) {
        const previous = current;
        current = next;
        setToday(next);
        setDay((d) => (d === previous ? next : d));
      }
    }, 60000);
    function keys(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        search.current?.focus();
      }
    }
    window.addEventListener("keydown", keys);
    return () => {
      clearInterval(tick);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  if (!data || !today) return <div className="loading">Loading caseload…</div>;
  const monday = add(today, -((new Date(today + "T12:00").getDay() + 6) % 7));
  const reviewed = data.week === monday ? data.reviewed : [];
  const all = cases(data, today),
    student = all.find((s) => s.id === id)!;
  const sessions = [...data.sessions].sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time),
  );
  const nextSessions = sessions.filter((s) => s.date >= today);
  const due = deadlines
    .map((d) => ({ ...d, date: add(data.anchor, d.days) }))
    .filter((d) => d.date >= today);
  const todays = sessions.filter((s) => s.date === today);
  const byPage = all.filter((s) =>
    page === 4
      ? s.tasks.some((t) => t.due < today)
      : page === 5
        ? s.tasks.some((t) => t.me && /review|feedback/i.test(t.title))
        : page === 6
          ? !nextSessions.some((t) => s.id === t.id)
          : true,
  );
  const match = (idx: number) =>
    students[idx].name.toLowerCase().includes(query.trim().toLowerCase());
  const pool = byPage.filter(
    (s) =>
      match(s.id) &&
      (!stage || s.stage === stage) &&
      (!owner || s.tasks.some((t) => t.me === (owner === "Me"))),
  );
  const rows = pool.filter((s) =>
    active === 3 ? s.level < 2 : active === -1 || active === s.level,
  );
  if (active >= 0)
    rows.sort((a, b) =>
      (
        a.tasks[0]?.due ||
        (a.deadline && add(data.anchor, a.deadline.days)) ||
        "z"
      ).localeCompare(
        b.tasks[0]?.due ||
          (b.deadline && add(data.anchor, b.deadline.days)) ||
          "z",
      ),
    );
  if (alpha) rows.sort((a, b) => a.name.localeCompare(b.name));
  const dayList = sessions.filter((s) => s.date === day);
  const weekStart = add(day, -((new Date(day + "T12:00").getDay() + 6) % 7));
  const total = all.length,
    attention = all.filter((s) => s.level < 2).length;
  function save(value: Store) {
    setData(value);
    try {
      localStorage.setItem(storage, JSON.stringify(value));
      setWarning("");
    } catch {
      setWarning("Storage is full. Changes will only last for this visit.");
    }
  }
  function clear() {
    setStage("");
    setOwner("");
    setActive(-1);
    setQuery("");
    setAlpha(false);
  }
  function go(i: number) {
    setPage(i);
    setShowAgenda(false);
    clear();
    setMobile(false);
    window.scrollTo(0, 0);
  }
  function close() {
    setModal("");
    setReview(false);
    setForm("");
  }
  function open(idx: number, mode = "", weekly = false) {
    setId(idx);
    setForm(mode);
    setReview(weekly);
    setModal("student");
  }
  function start() {
    const first = all.find((s) => !reviewed.includes(s.id));
    if (first) open(first.id, "", true);
    else setModal("summary");
  }
  function advance() {
    const ids = [...reviewed, id];
    save({ ...data!, week: monday, reviewed: ids });
    const next = all.find((s) => !ids.includes(s.id));
    if (next) {
      open(next.id, "", true);
      document.querySelector("dialog")?.scrollTo(0, 0);
    } else {
      setReview(false);
      setModal("summary");
    }
  }
  function toggle(index: number) {
    save({
      ...data!,
      tasks: data!.tasks.map((t, i) =>
        i === index ? { ...t, done: !t.done } : t,
      ),
    });
  }
  const reviewLabel =
    reviewed.length === total
      ? "Review summary"
      : reviewed.length
        ? "Resume review"
        : "Start weekly review";
  const nav = (
    <>
      <div className="brand">
        <span>
          <Layers size={22} strokeWidth={2.3} />
        </span>
        Rounds
        <button
          aria-label="Close navigation"
          className="mobile"
          onClick={() => setMobile(false)}
        >
          <X />
        </button>
      </div>
      {["Workspace", "Saved views"].map((name, j) => (
        <section className="navblock" key={name}>
          <small>{name}</small>
          {pages.map((p, i) => {
            if (i < 4 !== (j === 0)) return null;
            const Icon = icons[i];
            return (
              <button
                key={i}
                className={page === i ? "current" : ""}
                onClick={() => go(i)}
              >
                <Icon className={"nav" + i} />
                {p}
                {i === 1 && <em>{total}</em>}
                {i === 4 && (
                  <em>
                    {
                      all.filter((s) => s.tasks.some((t) => t.due < today))
                        .length
                    }
                  </em>
                )}
              </button>
            );
          })}
        </section>
      ))}
      <div className="sidefoot">
        <button className="progress" onClick={start}>
          <span>
            Weekly review <ArrowUpRight size={16} />
          </span>
          <progress value={reviewed.length} max={total} />
          <span>
            {reviewed.length} of {total} reviewed
          </span>
        </button>
        <div className="account">
          <span className="avatar av3">SM</span>
          <div>
            <strong>Sarah Miller</strong>
            <p>Admissions counselor</p>
          </div>
        </div>
      </div>
    </>
  );
  const events = (items: typeof sessions) =>
    items.map((s, i) => (
      <button className="event" key={i} onClick={() => open(s.id)}>
        <time>{time(s.time)}</time>
        <div>
          <strong>{students[s.id].name}</strong>
          <p>{s.title}</p>
        </div>
        <ChevronRight size={15} />
      </button>
    ));
  const agenda = (
    <section className="card schedule">
      <header>
        <h2>{day === today ? "Today’s sessions" : fmt(day) + " sessions"}</h2>
        <div>
          <button
            aria-label="Previous week"
            onClick={() => setDay(add(day, -7))}
          >
            <ChevronLeft />
          </button>
          <button aria-label="Next week" onClick={() => setDay(add(day, 7))}>
            <ChevronRight />
          </button>
        </div>
      </header>
      <div className="week">
        {Array.from({ length: 7 }, (_, i) => {
          const d = add(weekStart, i);
          return (
            <button
              key={d}
              aria-label={fmt(d)}
              aria-pressed={d === day}
              onClick={() => setDay(d)}
            >
              {fmt(d, { weekday: "short" }).slice(0, 1)}
              <b>{Number(d.slice(-2))}</b>
              <i className={sessions.some((s) => s.date === d) ? "dot" : ""} />
            </button>
          );
        })}
      </div>
      {events(dayList)}
      {!dayList.length && <p className="empty">No sessions scheduled.</p>}
      <button
        className="footlink"
        onClick={() => (day === today ? go(3) : setDay(today))}
      >
        {day === today ? "View all sessions" : "Back to today"} <ArrowRight />
      </button>
    </section>
  );
  return (
    <div className={collapsed ? "app compact" : "app"}>
      <aside>{nav}</aside>
      {mobile && (
        <div className="overlay" onClick={() => setMobile(false)}>
          <aside onClick={(e) => e.stopPropagation()}>{nav}</aside>
        </div>
      )}
      <main>
        <div className="bar">
          <button
            className="desktop"
            aria-label="Toggle sidebar"
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button
            className="mobile"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Menu />
          </button>
          <span className="crumb">
            Workspace <ChevronRight size={14} />
          </span>
          <strong>{pages[page]}</strong>
          <label className="search">
            <Search />
            <input
              aria-label="Search students"
              placeholder="Search students..."
              ref={search}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowAgenda(false);
              }}
            />
            {query ? (
              <button aria-label="Clear search" onClick={() => setQuery("")}>
                <X size={15} />
              </button>
            ) : (
              <kbd>Ctrl K</kbd>
            )}
          </label>
          <button
            className="themeSwitch"
            aria-label="Dark mode"
            aria-pressed={dark}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={toggleTheme}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
        <div className="content">
          <div className="intro">
            <div className="overviewTitle">
              <time
                className="dateTile"
                dateTime={today}
                title={fmt(today, { dateStyle: "full" })}
                aria-label={fmt(today, { dateStyle: "full" })}
              >
                <span>{fmt(today, { month: "short" })}</span>
                <b>{Number(today.slice(-2))}</b>
              </time>
              <h1>{page === 0 ? "My caseload" : pages[page]}</h1>
              {page === 0 && (
                <div className="summary">
                  <button
                    className="attention"
                    aria-pressed={active === 3}
                    onClick={() => {
                      clear();
                      setActive(active === 3 ? -1 : 3);
                    }}
                  >
                    <CircleAlert />
                    {attention}{" "}
                    {attention === 1 ? "student needs" : "students need"}{" "}
                    attention
                  </button>
                  <button
                    className="todayLink"
                    onClick={() => {
                      setDay(today);
                      setShowAgenda(true);
                      requestAnimationFrame(() =>
                        document
                          .querySelector(".schedule")
                          ?.scrollIntoView({ block: "nearest" }),
                      );
                    }}
                  >
                    <CalendarDays />
                    {todays.length}{" "}
                    {todays.length === 1 ? "session" : "sessions"} today
                  </button>
                </div>
              )}
            </div>
            <button
              className="primary"
              onClick={() =>
                page === 2 || page === 3 ? setModal("add") : start()
              }
            >
              {page === 2 || page === 3 ? <Plus /> : <ListChecks />}
              {page === 2
                ? "New task"
                : page === 3
                  ? "New session"
                  : reviewLabel}
            </button>
          </div>
          {warning && <p role="alert">{warning}</p>}
          {page === 0 && (
            <button
              className="quickAgenda"
              aria-expanded={showAgenda}
              onClick={() => setShowAgenda(!showAgenda)}
            >
              <CalendarDays />
              Sessions and deadlines
              <ChevronRight size={15} />
            </button>
          )}
          <div className={"grid " + (showAgenda ? "showAgenda" : "")}>
            {page === 3 ? (
              <section className="card">
                <header>
                  <h2>Upcoming sessions</h2>
                </header>
                {[
                  ...new Set(
                    nextSessions.filter((s) => match(s.id)).map((s) => s.date),
                  ),
                ].map((d) => (
                  <section key={d}>
                    <h3>
                      {fmt(d, {
                        weekday: "long",
                        month: "short",
                        day: "numeric",
                      })}
                    </h3>
                    {events(
                      nextSessions.filter((s) => s.date === d && match(s.id)),
                    )}
                  </section>
                ))}
                {!nextSessions.some((s) => match(s.id)) && (
                  <p className="empty">No upcoming sessions found.</p>
                )}
              </section>
            ) : page === 2 ? (
              <section className="card">
                <div className="tools">
                  <div className="tabs">
                    {["All tasks", "My tasks", "Student tasks"].map((v) => (
                      <button
                        key={v}
                        aria-pressed={taskView === v}
                        onClick={() => setTaskView(v)}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                {[false, true].map((done) => (
                  <section key={String(done)}>
                    <h3>{done ? "Completed" : "Open"}</h3>
                    {data.tasks
                      .map((t, i) => ({ ...t, i }))
                      .filter(
                        (t) =>
                          t.done === done &&
                          match(t.id) &&
                          (taskView === "All tasks" ||
                            t.me === (taskView === "My tasks")),
                      )
                      .sort((a, b) => a.due.localeCompare(b.due))
                      .map((t) => (
                        <div className="task" key={t.i}>
                          <input
                            type="checkbox"
                            aria-label={t.title}
                            checked={done}
                            onChange={() => toggle(t.i)}
                          />
                          <button onClick={() => open(t.id)}>
                            <strong>{t.title}</strong>
                            <p>
                              {students[t.id].name} · {t.me ? "Me" : "Student"}{" "}
                              · {fmt(t.due)}
                            </p>
                          </button>
                        </div>
                      ))}
                  </section>
                ))}
              </section>
            ) : (
              <section className="card roster">
                <div className="tools">
                  <PriorityPills
                    key={page}
                    counts={[
                      pool.length,
                      ...labels.map(
                        (_, level) =>
                          pool.filter((s) => s.level === level).length,
                      ),
                    ]}
                    selected={active}
                    onSelect={(level) => {
                      setActive(level);
                      setAlpha(false);
                    }}
                  />
                  <button
                    className="border"
                    aria-label="Filter students"
                    onClick={() => setModal("filter")}
                  >
                    <SlidersHorizontal /> <span>Filter</span>
                    {(stage || owner) && " •"}
                  </button>
                </div>
                {(stage || owner) && (
                  <button
                    className="applied"
                    onClick={() => {
                      setStage("");
                      setOwner("");
                    }}
                  >
                    {[stage, owner].filter(Boolean).join(" · ")} <X size={14} />
                  </button>
                )}
                <div className="row headings">
                  <button onClick={() => setAlpha(!alpha)}>
                    Student <ArrowUpDown size={13} />
                    {alpha && " A–Z"}
                  </button>
                  <span>Priority</span>
                  <span>Next action</span>
                  <span>{active >= 0 && !alpha ? "Due ↑" : "Due"}</span>
                </div>
                {rows.map((s) => {
                  const task = s.tasks[0],
                    deadline = s.deadline;
                  const when =
                    task?.due || (deadline && add(data.anchor, deadline.days));
                  return (
                    <button
                      key={s.id}
                      className="row person"
                      onClick={() => open(s.id)}
                    >
                      <div className="identity">
                        <Avatar id={s.id} />
                        <div>
                          <strong>{s.name}</strong>
                          <p>{s.stage}</p>
                        </div>
                      </div>
                      <Status level={s.level} />
                      <div className="action">
                        <strong>
                          {task?.title || deadline?.label || "No open tasks"}
                        </strong>
                        <p>
                          {task
                            ? task.me
                              ? "Assigned to you"
                              : "Waiting on student"
                            : deadline
                              ? "Upcoming deadline"
                              : "All caught up"}
                        </p>
                      </div>
                      <span
                        className={
                          "due " +
                          (when && when < today
                            ? "late"
                            : when === today
                              ? "now"
                              : "")
                        }
                      >
                        {when ? relative(when, today) : "—"}
                      </span>
                      <ChevronRight className="chev" size={16} />
                    </button>
                  );
                })}
                {!rows.length && (
                  <div className="empty">
                    No matching students.{" "}
                    <button onClick={clear}>Clear filters</button>
                  </div>
                )}
              </section>
            )}
            <div className="rail">
              {agenda}
              <section className="card">
                <header>
                  <h2>Upcoming deadlines</h2>
                  <button
                    aria-label="All deadlines"
                    onClick={() => setModal("deadlines")}
                  >
                    <ArrowUpRight />
                  </button>
                </header>
                {due.slice(0, 4).map((d) => (
                  <button
                    key={d.id}
                    className="deadline"
                    onClick={() => open(d.id)}
                  >
                    <div className="cal">
                      {fmt(d.date, { month: "short" })}
                      <b>{Number(d.date.slice(-2))}</b>
                    </div>
                    <div>
                      <strong>{d.label}</strong>
                      <p>{students[d.id].name}</p>
                    </div>
                    <ChevronRight size={15} />
                  </button>
                ))}
                {!due.length && <p className="empty">No upcoming deadlines.</p>}
              </section>
            </div>
          </div>
        </div>
      </main>
      {modal === "filter" && (
        <Sheet label="Filter students" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setStage(String(f.get("stage")));
              setOwner(String(f.get("owner")));
              close();
            }}
          >
            <label>
              Application stage
              <select name="stage" defaultValue={stage}>
                <option value="">All stages</option>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Open task owner
              <select name="owner" defaultValue={owner}>
                <option value="">Anyone</option>
                <option>Me</option>
                <option>Student</option>
              </select>
            </label>
            <footer>
              <button
                type="button"
                onClick={() => {
                  clear();
                  close();
                }}
              >
                Reset
              </button>
              <button className="primary">Apply filters</button>
            </footer>
          </form>
        </Sheet>
      )}
      {modal === "deadlines" && (
        <Sheet label="Application deadlines" close={close}>
          {deadlines.map((d) => (
            <button className="event" key={d.id} onClick={() => open(d.id)}>
              <time>{fmt(add(data.anchor, d.days))}</time>
              <div>
                <strong>{d.label}</strong>
                <p>{students[d.id].name}</p>
              </div>
              <ChevronRight />
            </button>
          ))}
        </Sheet>
      )}
      {modal === "summary" && (
        <Sheet label="Weekly review" close={close}>
          <h2>All {total} students reviewed</h2>
          <p>
            {data.tasks.filter((t) => !t.done && t.me).length} open tasks
            assigned to you. Deadlines and unfinished work stay visible.
          </p>
          <footer>
            <button
              className="primary"
              onClick={() => {
                close();
                go(2);
              }}
            >
              View tasks
            </button>
          </footer>
        </Sheet>
      )}
      {modal === "add" && (
        <Sheet label="Choose a student" close={close}>
          {students.map((s) => (
            <button
              className="event"
              key={s.id}
              onClick={() => open(s.id, page === 2 ? "Task" : "Session")}
            >
              <Avatar id={s.id} />
              {s.name}
            </button>
          ))}
        </Sheet>
      )}
      {modal === "student" && (
        <Sheet
          label={
            review
              ? "Weekly review · " +
                reviewed.length +
                " of " +
                total +
                " reviewed"
              : "Student details"
          }
          close={close}
        >
          <div className="identity big">
            <Avatar id={id} />
            <div>
              <h2>{student.name}</h2>
              <p>
                {student.school} · {student.stage}
              </p>
            </div>
          </div>
          <Status level={student.level} />
          {student.level === 1 && (
            <p className="notice">
              Open work is overdue or due within three days.
            </p>
          )}
          {student.deadline && (
            <p className="notice">
              {student.deadline.label} ·{" "}
              {relative(add(data.anchor, student.deadline.days), today)}
            </p>
          )}
          {form ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  date = String(f.get("date")),
                  title = String(f.get("title")).trim(),
                  timeStr = String(f.get("time"));
                if (form === "Task")
                  save({
                    ...data,
                    tasks: [
                      ...data.tasks,
                      {
                        id,
                        title,
                        due: date,
                        done: false,
                        me: f.get("owner") === "Me",
                      },
                    ],
                  });
                else {
                  if (
                    data.sessions.some(
                      (s) => s.date === date && s.time === timeStr,
                    )
                  ) {
                    const field = e.currentTarget.elements.namedItem(
                      "time",
                    ) as HTMLInputElement;
                    field.setCustomValidity(
                      "Another session starts at this time.",
                    );
                    field.reportValidity();
                    return;
                  }
                  save({
                    ...data,
                    sessions: [
                      ...data.sessions,
                      { id, title, date, time: timeStr },
                    ],
                  });
                }
                setForm("");
              }}
            >
              <label>
                {form} title
                <input
                  name="title"
                  required
                  pattern=".*\S.*"
                  maxLength={100}
                  autoFocus
                />
              </label>
              <label>
                {form === "Task" ? "Due date" : "Session date"}
                <input
                  type="date"
                  name="date"
                  defaultValue={today}
                  min={today}
                  required
                  onChange={(e) =>
                    (
                      e.target.form?.elements.namedItem(
                        "time",
                      ) as HTMLInputElement
                    )?.setCustomValidity("")
                  }
                />
              </label>
              {form === "Task" ? (
                <label>
                  Assigned to
                  <select name="owner">
                    <option>Me</option>
                    <option>Student</option>
                  </select>
                </label>
              ) : (
                <label>
                  Start time
                  <input
                    name="time"
                    type="time"
                    required
                    onChange={(e) => e.target.setCustomValidity("")}
                  />
                </label>
              )}
              <footer>
                <button type="button" onClick={() => setForm("")}>
                  Cancel
                </button>
                <button className="primary">Save {form.toLowerCase()}</button>
              </footer>
            </form>
          ) : (
            <>
              <header>
                <h2>Tasks</h2>
                <button className="text" onClick={() => setForm("Task")}>
                  <Plus />
                  Add task
                </button>
              </header>
              {data.tasks.map(
                (t, i) =>
                  t.id === id && (
                    <label key={i} className="task">
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() => toggle(i)}
                      />
                      <div>
                        <strong>{t.title}</strong>
                        <p>
                          {t.me ? "Me" : "Student"} ·{" "}
                          {t.done ? "Completed" : relative(t.due, today)}
                        </p>
                      </div>
                    </label>
                  ),
              )}
              <header>
                <h2>Upcoming sessions</h2>
                <button className="text" onClick={() => setForm("Session")}>
                  <CalendarPlus />
                  Schedule
                </button>
              </header>
              {nextSessions
                .filter((s) => s.id === id)
                .map((s) => (
                  <div key={s.date + s.time} className="task">
                    <Video />
                    <div>
                      <strong>{s.title}</strong>
                      <p>
                        {fmt(s.date)} · {time(s.time)}
                      </p>
                    </div>
                  </div>
                ))}
              {!nextSessions.some((s) => s.id === id) && (
                <p>No session booked.</p>
              )}
              {review && (
                <footer>
                  <button onClick={close}>Save and exit</button>
                  <button className="primary" onClick={advance}>
                    {reviewed.length === total - 1
                      ? "Finish review"
                      : "Reviewed and next"}
                    <ArrowRight />
                  </button>
                </footer>
              )}
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
