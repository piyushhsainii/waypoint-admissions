"use client";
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
  Menu,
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
  withFollowUps,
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
  "Tasks",
  "Sessions",
  "Overdue",
  "Awaiting review",
  "No session",
];
const icons = [
  LayoutGrid,
  CheckSquare,
  CalendarDays,
  Clock3,
  FileText,
  CalendarClock,
];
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
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={centered ? "wizard" : undefined}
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
    [mobile, setMobile] = useState(false);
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
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
    const now = dateKey(new Date());
    setToday(now);
    setDay(now);
    try {
      const saved = localStorage.getItem(storage);
      const prior: Store | null = saved ? JSON.parse(saved) : null;
      const initial = prior ? withFollowUps(prior, now) : seed(now);
      setData(initial);
      if (prior && !prior.followUpsAdded) {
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
    page === 3
      ? s.tasks.some((t) => t.due < today)
      : page === 4
        ? s.tasks.some((t) => t.me && /review|feedback/i.test(t.title))
        : page === 5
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
        <span aria-hidden="true" />
        Waypoint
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

                {i === 3 && (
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
      sessions={sessions}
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
              aria-label={
                page === 1 ? "Search tasks or students" : "Search students"
              }
              placeholder={
                page === 1
                  ? "Search tasks or students..."
                  : "Search students..."
              }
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
          {page !== 1 && (
            <div className="intro">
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
                <h1>{page === 0 ? "Good morning, Doctor" : pages[page]}</h1>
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
              <button
                className="primary"
                onClick={() => (page === 2 ? setModal("add") : start())}
              >
                {page === 2 ? <Plus /> : <ListChecks />}
                {page === 2 ? "New session" : reviewLabel}
              </button>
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
                sessions={nextSessions.filter((s) => match(s.id))}
                roster={all}
                today={today}
                anchor={data.anchor}
                time={time}
                open={open}
                create={(idx) => {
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
                booked={(original, date, start) =>
                  data.sessions.some(
                    (s) =>
                      s !== original && s.date === date && s.time === start,
                  )
                }
              />
            ) : page === 1 ? (
              <TaskList
                tasks={data.tasks}
                today={today}
                query={query}
                open={open}
                create={() => setModal("task")}
                update={(tasks) => save({ ...data, tasks })}
              />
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
                      const task = s.tasks[0],
                        deadline = s.deadline;
                      const when =
                        task?.due ||
                        (deadline && add(data.anchor, deadline.days));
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
                              {task?.title ||
                                deadline?.label ||
                                "No open tasks"}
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
                    No matching students.{" "}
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
                  {!due.length && (
                    <p className="empty">No upcoming deadlines.</p>
                  )}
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
        </div>
      )}
      {modal === "task" && (
        <Sheet centered label="Create new task" close={close}>
          <TaskWizard
            today={today}
            initial={page === 2 ? id : null}
            close={close}
            create={(task) => {
              save({ ...data, tasks: [...data.tasks, task] });
              close();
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
                  if (!timeStr) {
                    timeField.current?.report("Choose a start time.");
                    return;
                  }
                  if (
                    data.sessions.some(
                      (s) => s.date === date && s.time === timeStr,
                    )
                  ) {
                    timeField.current?.report(
                      "Another session starts at this time.",
                    );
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
                    <option>Student</option>
                  </select>
                </label>
              ) : (
                <TimePicker ref={timeField} />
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
