import { Duration } from "./StudentPlan";
import Paginated from "./Paginated";
import TimePicker, { type TimeField } from "./TimePicker";
import DatePicker from "./DatePicker";
import { useRef, useState } from "react";
import { ChevronDown, Clock3, Flag, Pencil, Plus } from "lucide-react";
import {
  type Session,
  type cases,
  labels,
  fmt,
  starts,
  relative,
} from "./data";
type Props = {
  sessions: Session[];
  roster: ReturnType<typeof cases>;
  today: string;
  clock: number;
  time: (value: string) => string;
  open: (id: number) => void;
  create: (id: number) => void;
  edit: (original: Session, updated: Session) => void;
  validate: (original: Session, updated: Session) => string;
};
export default function Upcoming({
  sessions: all,
  roster,
  today,
  clock,
  time,
  open,
  create,
  edit,
  validate,
}: Props) {
  const [history, setHistory] = useState(false);
  const sessions = history
    ? all.filter((s) => s.cancelled || starts(s) <= clock).reverse()
    : all.filter((s) => !s.cancelled && starts(s) > clock);
  const timeField = useRef<TimeField>(null);
  const [active, setActive] = useState("");
  const [editing, setEditing] = useState(false);
  return (
    <section className="card upcoming">
      <header>
        <h2>{history ? "Session history" : "Upcoming sessions"}</h2>
        <button
          className="text historyButton"
          onClick={() => {
            setActive("");
            setEditing(false);
            setHistory(!history);
          }}
        >
          {history ? "Upcoming" : "History"}
        </button>
      </header>
      <Paginated
        key={String(history)}
        items={sessions}
        label="Sessions"
        onPageChange={() => {
          setActive("");
          setEditing(false);
        }}
      >
        {(batch) =>
          [...new Set(batch.map((s) => s.date))].map((date) => (
            <section key={date}>
              <h3>
                {fmt(date, { weekday: "long", month: "short", day: "numeric" })}
              </h3>
              {batch
                .filter((s) => s.date === date)
                .map((s) => {
                  const key =
                    date +
                    "-" +
                    s.time +
                    (s.cancelled ? "-cancelled-" + all.indexOf(s) : "");
                  const expanded = active === key;
                  const student = roster.find((r) => r.id === s.id)!;
                  const { level, deadline, tasks } = student;
                  const Icon = level === 0 ? Flag : Clock3;
                  return (
                    <article key={key}>
                      <button
                        className="event"
                        aria-expanded={expanded}
                        aria-controls={key}
                        onClick={() => {
                          setActive(expanded ? "" : key);
                          setEditing(false);
                        }}
                      >
                        <time>{time(s.time)}</time>
                        <div>
                          <strong>{student.name}</strong>
                          <p>
                            {s.cancelled ? "Cancelled · " : ""}
                            {s.title} · {s.duration ?? 30} min
                          </p>
                        </div>
                        {level < 2 && (
                          <span
                            className={"sessionPriority badge l" + level}
                            title={labels[level]}
                            role="img"
                            aria-label={labels[level]}
                          >
                            <Icon
                              size={15}
                              fill={level === 0 ? "currentColor" : "none"}
                            />
                          </span>
                        )}
                        <ChevronDown size={18} />
                      </button>
                      <div className="fold" id={key} inert={!expanded}>
                        <div>
                          {editing && expanded ? (
                            <form
                              className="editSession"
                              onSubmit={(e) => {
                                e.preventDefault();
                                const f = new FormData(e.currentTarget);
                                const title = String(f.get("title")).trim(),
                                  date = String(f.get("date")),
                                  start = String(f.get("time"));
                                const updated = {
                                  ...s,
                                  title,
                                  date,
                                  time: start,
                                  duration: Number(f.get("duration")),
                                };
                                const error = validate(s, updated);
                                if (error) {
                                  timeField.current?.report(error);
                                  return;
                                }
                                edit(s, updated);
                                setActive(date + "-" + start);
                                setEditing(false);
                              }}
                            >
                              <label>
                                Session title
                                <input
                                  required
                                  name="title"
                                  maxLength={100}
                                  pattern=".*\S.*"
                                  defaultValue={s.title}
                                />
                              </label>
                              <DatePicker
                                initial={date}
                                today={today}
                                onChange={() => timeField.current?.report("")}
                              />
                              <TimePicker
                                ref={timeField}
                                initial={s.time}
                                label="Local time"
                              />
                              <Duration initial={s.duration} />
                              <div className="sessionActions">
                                <button
                                  type="button"
                                  onClick={() => setEditing(false)}
                                >
                                  Cancel
                                </button>
                                <button className="primary">
                                  Save changes
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="sessionContent">
                              <p>
                                {student.school} · {student.stage}
                              </p>
                              {deadline && (
                                <p>
                                  <strong>Deadline</strong> {deadline.label} ·{" "}
                                  {relative(deadline.date, today)}
                                </p>
                              )}
                              <p>
                                <strong>Next task</strong>{" "}
                                {tasks.length
                                  ? tasks[0].title +
                                    " · " +
                                    relative(tasks[0].due, today)
                                  : "No open tasks"}
                              </p>
                              <div className="sessionActions">
                                {history ? (
                                  <p>{s.notes || "No session notes"}</p>
                                ) : (
                                  <>
                                    <button onClick={() => setEditing(true)}>
                                      <Pencil />
                                      Edit session
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (
                                          window.confirm(
                                            "Cancel this session? It will move to history.",
                                          )
                                        ) {
                                          edit(s, { ...s, cancelled: true });
                                          setActive("");
                                        }
                                      }}
                                    >
                                      Cancel session
                                    </button>
                                  </>
                                )}
                                <button onClick={() => create(s.id)}>
                                  <Plus />
                                  Add task
                                </button>
                                <button onClick={() => open(s.id)}>
                                  View student
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
            </section>
          ))
        }
      </Paginated>
      {!sessions.length && (
        <p className="empty">
          {history
            ? "No past or cancelled sessions."
            : "No upcoming sessions found."}
        </p>
      )}
    </section>
  );
}
