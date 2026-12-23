"use client";
import DragHandle, { dismissSheet } from "./DragHandle";
import StudentPlan, { Duration } from "./StudentPlan";
import Paginated from "./Paginated";
import { flushSync } from "react-dom";
import TimePicker, { type TimeField } from "./TimePicker";
import DatePicker from "./DatePicker";
import Avatar from "./Avatar";
import TaskWizard from "./TaskWizard";
import Upcoming from "./Upcoming";
import "./flows.css";
import TaskList from "./TaskList";
import Schedule from "./Schedule";
import PriorityPills from "./PriorityPills";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  Moon,
  Sun,
  PanelLeft,
  LayoutGrid,
  CalendarDays,
  CheckSquare,
  Flag,
  Clock3,
  FileText,
  Search,
  ChevronRight,
  CircleAlert,
  Plus,
  SlidersHorizontal,
  X,
  ArrowRight,
  ArrowUpDown,
  House,
  Bell,
  Video,
  CalendarPlus,
  CheckCircle2,
  Ellipsis,
  ListChecks,
  ArrowUpRight,
} from "lucide-react";
import {
  students,
  seed,
  upgrade,
  starts,
  bookingError,
  add,
  cases,
  milestones,
  fmt,
  dateKey,
  relative,
  labels,
  stages,
  type Store,
} from "./data";

const pages = ["Overview", "Tasks", "Sessions", "Overdue", "Awaiting review"];
const icons = [LayoutGrid, CheckSquare, CalendarDays, Clock3, FileText];
const storage = "rounds.dashboard.v1";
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
  centered = false,
  children,
  close,
  label,
}: {
  centered?: boolean;
  children: ReactNode;
  close: () => void;
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    const title = d.querySelector<HTMLElement>(".sheetTitle");
    if (title) title.autofocus = true;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={centered ? "wizard" : undefined}
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="sheet">
        <header>
          <DragHandle close={close} />
          <strong className="sheetTitle" tabIndex={-1}>
            {label}
          </strong>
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
  const [today, setToday] = useState(""),
    [data, setData] = useState<Store | null>(null);
  const timeField = useRef<TimeField>(null);
  const [dark, setDark] = useState(false);
  function toggleTheme(event: React.MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    function applyTheme() {
      const theme = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = theme;
      flushSync(() => setDark(theme === "dark"));
      try {
        localStorage.setItem("rounds.theme", theme);
      } catch {
        setWarning("Your theme will last for this visit only.");
      }
    }
    if (
      !document.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      applyTheme();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    root.style.setProperty("--wipe-center", x + "px " + y + "px");
    root.style.setProperty("--wipe-radius", Math.ceil(radius) + "px");
    document.startViewTransition(applyTheme);
  }
  const [scheduleVersion, resetSchedule] = useState(0);
  const [showAgenda, setShowAgenda] = useState(false);
  const [page, setPage] = useState(0),
    [active, setActive] = useState(-1),
    [query, setQuery] = useState(""),
    [stage, setStage] = useState(""),
    [owner, setOwner] = useState(""),
    [alpha, setAlpha] = useState(false);
  const [collapsed, setCollapsed] = useState(false),
    [searching, setSearching] = useState(false);
  const [clock, setClock] = useState(0);
  const [targetTask, setTargetTask] = useState<number | null>(null);
  const [taskVersion, bumpTasks] = useState(0);
  const [createdIndex, setCreatedIndex] = useState<number | null>(null);
  const [undoTask, setUndoTask] = useState<number | null>(null);
  const [created, setCreated] = useState("");
  useEffect(() => {
    if (!created) return;
    const timer = setTimeout(() => setCreated(""), 4000);
    return () => clearTimeout(timer);
  }, [created]);
  const [modal, setModal] = useState(""),
    [id, setId] = useState(0),
    [day, setDay] = useState(""),
    [review, setReview] = useState(false),
    [form, setForm] = useState(""),
    [warning, setWarning] = useState("");
  const searchButton = useRef<HTMLButtonElement>(null);
  function expandSearch() {
    setSearching(true);
    requestAnimationFrame(() => search.current?.focus());
  }
  function dismissSearch() {
    setSearching(false);
    setTargetTask(null);
    setQuery("");
    requestAnimationFrame(() =>
      searchButton.current?.focus({ preventScroll: true }),
    );
  }
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
    const now = dateKey(new Date());
    setClock(Date.now());
    setToday(now);
    setDay(now);
    try {
      const saved = localStorage.getItem(storage);
      const prior: Store | null = saved ? JSON.parse(saved) : null;
      const initial = prior ? upgrade(prior, now) : seed(now);
      setData(initial);
      if (!prior || prior.demoVersion !== 2) {
        try {
          localStorage.setItem(storage, JSON.stringify(initial));
        } catch {
          setWarning("Changes will last for this visit only.");
        }
      }
    } catch {
      setData(seed(now));
      setWarning(
        "Browser storage unavailable. Changes will only last for this visit.",
      );
    }
    let current = now;
    const tick = setInterval(() => {
      setClock(Date.now());
      const next = dateKey(new Date());
      if (next !== current) {
        const previous = current;
        current = next;
        setToday(next);
        setDay((d) => (d === previous ? next : d));
      }
    }, 15000);
    function keys(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        expandSearch();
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
  const nextSessions = sessions.filter(
    (s) => !s.cancelled && starts(s) > clock,
  );
  const due = milestones(data)
    .filter((d) => !d.resolved)
    .sort((a, b) => a.date.localeCompare(b.date));
  const todays = sessions.filter((s) => s.date === today && !s.cancelled);
  const overdue = all.filter((s) => s.tasks.some((t) => t.due < today));
  const awaiting = all.filter((s) => s.tasks.some((t) => t.me && t.review));
  const byPage = page === 3 ? overdue : page === 4 ? awaiting : all;
  const match = (idx: number) =>
    students[idx].name.toLowerCase().includes(query.trim().toLowerCase());
  const pool = byPage.filter(
    (s) =>
      match(s.id) &&
      (!stage || s.stage === stage) &&
      (!owner || s.tasks.some((t) => t.me === (owner === "Me"))),
  );
  const rows = pool.filter((s) => active === -1 || active === s.level);
  if (alpha) rows.sort((a, b) => a.name.localeCompare(b.name));
  const total = all.length,
    attention = all.filter((s) => s.level < 2);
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
    setTargetTask(null);
    setQuery("");
    setAlpha(false);
    setSearching(false);
  }
  function go(i: number) {
    setPage(i);
    setShowAgenda(false);
    clear();
    setSearching(false);
    window.scrollTo(0, 0);
  }
  function close() {
    dismissSheet(() => {
      setUndoTask(null);
      setModal("");
      setReview(false);
      setForm("");
    });
  }
  function open(idx: number, mode = "", weekly = false) {
    setUndoTask(null);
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
  const studentActions = (
    <button
      className="border studentActions"
      aria-label="More student actions"
      title="More student actions"
      popoverTarget="student-actions"
      onClick={(event) => {
        const menu = document.getElementById("student-actions")!;
        const rect = event.currentTarget.getBoundingClientRect();
        menu.style.top =
          Math.min(rect.bottom + 6, window.innerHeight - 74) + "px";
        menu.style.right = window.innerWidth - rect.right + "px";
      }}
    >
      <Ellipsis />
    </button>
  );
  const nav = (
    <>
      <div className="brand">
        <span aria-hidden="true" />
        Waypoint
      </div>
      {["Workspace", "Follow-ups"].map((name, j) => (
        <section className="navblock" key={name}>
          <small>{name}</small>
          {pages.map((p, i) => {
            if (i < 3 !== (j === 0)) return null;
            const Icon = icons[i];
            return (
              <button
                key={i}
                className={page === i ? "current" : ""}
                onClick={() => go(i)}
              >
                <Icon className={"nav" + i} />
                {p}

                {i >= 3 && (
                  <em>{i === 3 ? overdue.length : awaiting.length}</em>
                )}
              </button>
            );
          })}
        </section>
      ))}
      <div className="sidefoot">
        <button
          className="resetDemo"
          onClick={() => {
            setSearching(false);
            setModal("reset");
          }}
        >
          Reset demo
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
  const agenda = (
    <Schedule
      key={scheduleVersion}
      today={today}
      day={day}
      setDay={setDay}
      sessions={sessions.filter((s) => !s.cancelled)}
      clock={clock}
      data={data}
      open={open}
      showAll={(type) => {
        if (type === "Deadlines") setModal("deadlines");
        else {
          go(type === "Sessions" ? 2 : 1);
        }
      }}
    />
  );
  return (
    <div className={collapsed ? "app compact" : "app"}>
      <aside>{nav}</aside>
      <nav className="bottomTabs" aria-label="Main navigation">
        {["Home", "Tasks", "Sessions", "Follow-ups"].map((title, index) => {
          const Icon = [House, CheckSquare, CalendarDays, Bell][index];
          const selected = index === Math.min(page, 3);
          return (
            <button
              key={title}
              aria-current={selected ? "page" : undefined}
              onClick={() => go(index === 3 && page === 4 ? 4 : index)}
            >
              <span>
                <Icon />
              </span>
              {title}
            </button>
          );
        })}
      </nav>
      <main>
        <div className={"bar" + (searching || query ? " searching" : "")}>
          <button
            className="desktop"
            aria-label="Toggle sidebar"
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button
            className="appTitle"
            onClick={() => setModal("account")}
            aria-label="Account and demo settings"
          >
            <span aria-hidden="true" />
            {page === 0 ? "Waypoint" : page >= 3 ? "Follow-ups" : pages[page]}
          </button>
          <span className="crumb">
            Workspace <ChevronRight size={14} />
          </span>
          <strong>{pages[page]}</strong>
          {!searching && !query ? (
            <button
              ref={searchButton}
              className="searchTrigger"
              aria-label="Open search"
              aria-keyshortcuts="Control+k Meta+k"
              title="Search (Ctrl K)"
              onClick={expandSearch}
            >
              <Search />
            </button>
          ) : (
            <div
              className="search"
              role="search"
              onBlur={(e) => {
                if (!query && !e.currentTarget.contains(e.relatedTarget))
                  setSearching(false);
              }}
            >
              <Search />
              <input
                aria-label={
                  page === 1 ? "Search tasks or students" : "Search students"
                }
                placeholder={
                  page === 1
                    ? "Search tasks or students..."
                    : "Search students..."
                }
                ref={search}
                enterKeyHint="search"
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    dismissSearch();
                  }
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                value={query}
                onChange={(e) => {
                  setTargetTask(null);
                  setQuery(e.target.value);
                  setShowAgenda(false);
                }}
              />
              <button
                aria-label={query ? "Clear search" : "Close search"}
                onMouseDown={(e) => e.preventDefault()}
                onClick={dismissSearch}
              >
                <X size={15} />
              </button>
            </div>
          )}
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
          {page >= 3 && (
            <div className="followSwitch">
              {[3, 4].map((i) => (
                <button key={i} aria-pressed={page === i} onClick={() => go(i)}>
                  {pages[i]} <b>{i === 3 ? overdue.length : awaiting.length}</b>
                </button>
              ))}
            </div>
          )}
          {page === 1 && <h1 className="srOnly">Tasks</h1>}
          {page !== 1 && (
            <div className={"intro screen" + page}>
              <div className="overviewTitle">
                {page === 0 && (
                  <time
                    className="dateTile"
                    dateTime={today}
                    title={fmt(today, { dateStyle: "full" })}
                    aria-label={fmt(today, { dateStyle: "full" })}
                  >
                    <span>{fmt(today, { month: "short" })}</span>
                    <b>{Number(today.slice(-2))}</b>
                  </time>
                )}
                <h1 className={page === 2 ? "srOnly" : ""}>
                  {page === 0 ? "Welcome, Sarah" : pages[page]}
                </h1>
                {page === 0 && (
                  <div className="summary">
                    <button
                      className="attention"
                      aria-haspopup="dialog"
                      onClick={() => setModal("attention")}
                    >
                      <CircleAlert />
                      {attention.length}{" "}
                      {attention.length === 1
                        ? "student needs"
                        : "students need"}{" "}
                      attention
                    </button>
                    <button
                      className="todayLink"
                      onClick={() => {
                        setDay(today);
                        resetSchedule((v) => v + 1);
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
              {page === 2 && (
                <button className="primary" onClick={() => setModal("add")}>
                  <Plus /> New session
                </button>
              )}
              {page === 0 && (
                <button
                  className="phoneAgenda"
                  aria-label="Sessions and deadlines"
                  aria-expanded={showAgenda}
                  onClick={() => setShowAgenda(!showAgenda)}
                >
                  <CalendarDays />
                </button>
              )}
            </div>
          )}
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
          <div
            className={
              page === 0
                ? "grid " + (showAgenda ? "showAgenda" : "")
                : "standalone"
            }
          >
            {page === 2 ? (
              <Upcoming
                key={query}
                sessions={sessions.filter((s) => match(s.id))}
                clock={clock}
                roster={all}
                today={today}
                time={time}
                open={open}
                create={(idx) => {
                  setUndoTask(null);
                  setId(idx);
                  setModal("task");
                }}
                edit={(original, updated) =>
                  save({
                    ...data,
                    sessions: data.sessions.map((s) =>
                      s === original ? updated : s,
                    ),
                  })
                }
                validate={(original, updated) =>
                  bookingError(data.sessions, updated, original)
                }
              />
            ) : page === 1 ? (
              <TaskList
                key={taskVersion}
                target={targetTask}
                tasks={data.tasks}
                today={today}
                query={query}
                open={open}
                create={() => setModal("task")}
                update={(tasks) => save({ ...data, tasks })}
              />
            ) : (
              <section className="card roster">
                <div className="phoneRoster">
                  <h2>Students</h2>
                  <button
                    aria-label="Sort students by name"
                    aria-pressed={alpha}
                    onClick={() => setAlpha(!alpha)}
                  >
                    <ArrowUpDown />
                    {alpha ? "A–Z" : "Sort"}
                  </button>
                  <button
                    aria-label="Filter students"
                    onClick={() => setModal("filter")}
                  >
                    <SlidersHorizontal />
                    Filter{(stage || owner) && " •"}
                  </button>
                  {studentActions}
                </div>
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
                  {studentActions}
                </div>
                <div id="student-actions" popover="auto">
                  <DragHandle />
                  <button
                    onClick={(event) => {
                      event.currentTarget.parentElement?.hidePopover();
                      start();
                    }}
                  >
                    <ListChecks />
                    {reviewLabel}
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
                <Paginated
                  items={rows}
                  label="Students"
                  key={JSON.stringify([
                    page,
                    active,
                    alpha,
                    stage,
                    owner,
                    query,
                  ])}
                >
                  {(batch) =>
                    batch.map((s) => {
                      const deadline = s.deadline;
                      const task =
                        page === 4
                          ? s.tasks.find((t) => t.me && t.review)
                          : s.tasks[0];
                      const mainDeadline =
                        deadline && page < 3 && (s.level === 0 || !task);
                      const when = mainDeadline ? deadline.date : task?.due;
                      const reason =
                        deadline && s.level === 0
                          ? deadline.date < today
                            ? "Needs confirmation"
                            : deadline.label +
                              " · " +
                              relative(deadline.date, today)
                          : "";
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
                              <p>
                                {s.stage}
                                {s.missing && (
                                  <span className="missingFlag">
                                    {" "}
                                    · Check{" "}
                                    {s.missing.field.replace(
                                      /^([A-Z])([a-z])/,
                                      (_, a, b) => a.toLowerCase() + b,
                                    )}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                          <Status level={s.level} />
                          <div className="action">
                            <strong>
                              {mainDeadline
                                ? deadline.label
                                : task?.title || "No open tasks"}
                            </strong>
                            <p>
                              {mainDeadline
                                ? deadline.date < today
                                  ? "Needs confirmation"
                                  : task
                                    ? (task.due < today
                                        ? relative(task.due, today)
                                        : "Next") +
                                      " · " +
                                      task.title
                                    : "Upcoming deadline"
                                : [
                                    task
                                      ? task.review
                                        ? "Awaiting your review"
                                        : task.me
                                          ? "Assigned to you"
                                          : "Waiting on student"
                                      : s.missing
                                        ? "Confirm information"
                                        : "All caught up",
                                    reason,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")}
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
                          <span className="viewStudent">
                            View <ChevronRight size={13} />
                          </span>
                        </button>
                      );
                    })
                  }
                </Paginated>
                {!rows.length && (
                  <div className="empty">
                    {!pool.length && !query && !owner && !stage && page >= 3
                      ? page === 3
                        ? "No overdue tasks."
                        : "No submissions awaiting review."
                      : "No matching students."}{" "}
                    <button onClick={clear}>Clear filters</button>
                  </div>
                )}
              </section>
            )}
            {page === 0 && (
              <div className="rail">
                {agenda}
                <section className="card">
                  <header>
                    <h2>Open deadlines</h2>
                    <button
                      aria-label="All deadlines"
                      onClick={() => setModal("deadlines")}
                    >
                      <ArrowUpRight />
                    </button>
                  </header>
                  {due.slice(0, 4).map((d, i) => (
                    <button
                      key={i}
                      className="deadline"
                      onClick={() => open(d.id)}
                    >
                      <div className="cal">
                        {fmt(d.date, { month: "short" })}
                        <b>{Number(d.date.slice(-2))}</b>
                      </div>
                      <div>
                        <strong>
                          {d.date < today ? "Confirm · " : ""}
                          {d.label}
                        </strong>
                        <p>{students[d.id].name}</p>
                      </div>
                      <ChevronRight size={15} />
                    </button>
                  ))}
                  {!due.length && <p className="empty">No open deadlines.</p>}
                </section>
              </div>
            )}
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
      {modal === "account" && (
        <Sheet label="Account" close={close}>
          <div className="identity big">
            <span className="avatar av3">SM</span>
            <div>
              <h2>Sarah Miller</h2>
              <p>Admissions counselor</p>
            </div>
          </div>
          <button className="border" onClick={() => setModal("reset")}>
            Reset demo
          </button>
        </Sheet>
      )}
      {modal === "reset" && (
        <Sheet label="Reset demo" close={close}>
          <p>
            This replaces the records in this browser with 36 fresh fictional
            profiles, including overdue tasks, submissions and missing
            information. Your local edits and weekly progress will be lost.
          </p>
          <footer>
            <button onClick={close}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                save(seed(today));
                setCreated("");
                setDay(today);
                resetSchedule((v) => v + 1);
                close();
                go(0);
              }}
            >
              Reset demo data
            </button>
          </footer>
        </Sheet>
      )}
      {modal === "attention" && (
        <Sheet label="Students needing attention" close={close}>
          {!attention.length && <p>All students are on track.</p>}
          {[0, 1].map((level) => {
            const group = attention.filter((s) => s.level === level);
            return (
              group.length > 0 && (
                <section className="attentionGroup" key={level}>
                  <h2>
                    <Status level={level} /> {group.length}
                  </h2>
                  {group.map((s) => {
                    const task = s.tasks.find(
                      (t) => t.review || t.due <= add(today, 3),
                    );
                    const reason =
                      level === 0 && s.deadline
                        ? s.deadline.label +
                          " · " +
                          relative(s.deadline.date, today)
                        : s.missing
                          ? "Confirm " + s.missing.field
                          : task &&
                            task.title + " · " + relative(task.due, today);
                    return (
                      <button key={s.id} onClick={() => open(s.id)}>
                        <Avatar id={s.id} />
                        <span>
                          <strong>{s.name}</strong>
                          <p>{reason}</p>
                        </span>
                        <ChevronRight aria-hidden="true" />
                      </button>
                    );
                  })}
                </section>
              )
            );
          })}
        </Sheet>
      )}
      {modal === "deadlines" && (
        <Sheet label="Application deadlines" close={close}>
          {!due.length && <p>No outstanding deadlines.</p>}
          {due.map((d, i) => (
            <button className="event" key={i} onClick={() => open(d.id)}>
              <time>{fmt(d.date)}</time>
              <div>
                <strong>
                  {d.date < today ? "Confirm · " : ""}
                  {d.label}
                </strong>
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
                go(1);
              }}
            >
              View tasks
            </button>
          </footer>
        </Sheet>
      )}
      {created && (
        <div role="status" className="taskToast">
          <CheckCircle2 />
          {created}
          {createdIndex !== null && (
            <button
              onClick={() => {
                go(1);
                bumpTasks((v) => v + 1);
                setTargetTask(createdIndex);
                setSearching(true);
                setQuery(data.tasks[createdIndex].title);
                setCreated("");
                setCreatedIndex(null);
              }}
            >
              View task
            </button>
          )}
        </div>
      )}
      {modal === "task" && (
        <Sheet centered label="Create new task" close={close}>
          <TaskWizard
            profiles={data.profiles}
            today={today}
            initial={page === 2 ? id : null}
            close={close}
            create={(task) => {
              save({ ...data, tasks: [...data.tasks, task] });
              close();
              setCreatedIndex(data.tasks.length);
              setCreated("Task created for " + students[task.id].name);
            }}
          />
        </Sheet>
      )}
      {modal === "add" && (
        <Sheet label="Choose a student" close={close}>
          {students.map((s) => (
            <button
              className="event"
              key={s.id}
              onClick={() => open(s.id, "Session")}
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
          {!form && (
            <StudentPlan
              key={id}
              id={id}
              today={today}
              data={data}
              save={save}
            />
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
                        me: f.get("owner") !== "Student",
                        review: f.get("owner") === "Awaiting review",
                      },
                    ],
                  });
                else {
                  if (!timeStr) {
                    timeField.current?.report("Choose a start time.");
                    return;
                  }
                  const candidate = {
                    id,
                    title,
                    date,
                    time: timeStr,
                    duration: Number(f.get("duration")),
                  };
                  const error = bookingError(data.sessions, candidate);
                  if (error) {
                    timeField.current?.report(error);
                    return;
                  }
                  save({ ...data, sessions: [...data.sessions, candidate] });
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
              <DatePicker
                initial={today}
                today={today}
                label={form === "Task" ? "Due date" : "Session date"}
                onChange={() => timeField.current?.report("")}
              />
              {form === "Task" ? (
                <label>
                  Assigned to
                  <select name="owner">
                    <option>Me</option>
                    <option value="Awaiting review">
                      Me · Awaiting review
                    </option>
                    <option>Student</option>
                  </select>
                </label>
              ) : (
                <>
                  <TimePicker ref={timeField} />
                  <Duration />
                </>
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
              <header className="studentSection">
                <h2>Tasks</h2>
                <button className="text" onClick={() => setForm("Task")}>
                  <Plus />
                  Add task
                </button>
              </header>
              {data.tasks.map(
                (t, i) =>
                  t.id === id && (
                    <div key={i} className="task">
                      <div>
                        <strong>{t.title}</strong>
                        <p>
                          {t.review ? "For review" : t.me ? "Me" : "Student"} ·{" "}
                          {t.done ? "Completed" : relative(t.due, today)}
                        </p>
                      </div>
                      <button
                        className="text"
                        onClick={() => {
                          toggle(i);
                          setUndoTask(undoTask === i ? null : i);
                        }}
                      >
                        {undoTask === i
                          ? "Undo"
                          : t.done
                            ? "Reopen"
                            : "Complete"}
                      </button>
                    </div>
                  ),
              )}
              <header className="studentSection">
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
              {sessions
                .filter(
                  (s) => s.id === id && !s.cancelled && starts(s) <= clock,
                )
                .slice(-2)
                .reverse()
                .map((s) => (
                  <div className="caseNote" key={s.date + s.time}>
                    <strong>
                      Past · {s.title} · {fmt(s.date)}
                    </strong>
                    <p>{s.notes || "No notes recorded"}</p>
                  </div>
                ))}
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
