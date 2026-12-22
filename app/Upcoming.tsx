import Paginated from "./Paginated";
import TimePicker, { type TimeField } from "./TimePicker";
import DatePicker from "./DatePicker";
import { useRef, useState } from "react";
import { ChevronDown, Clock3, Flag, Pencil, Plus } from "lucide-react";
import { type Session, type cases, labels, fmt, add, relative } from "./data";
type Props = {
  sessions: Session[];
  roster: ReturnType<typeof cases>;
  today: string;
  anchor: string;
  time: (value: string) => string;
  open: (id: number) => void;
  create: (id: number) => void;
  edit: (original: Session, updated: Session) => void;
  booked: (original: Session, date: string, start: string) => boolean;
};
export default function Upcoming({
  sessions,
  roster,
  today,
  anchor,
  time,
  open,
  create,
  edit,
  booked,
}: Props) {
  const timeField = useRef<TimeField>(null);
  const [active, setActive] = useState("");
  const [editing, setEditing] = useState(false);
  return (
    <section className="card upcoming">
      <header>
        <h2>Upcoming sessions</h2>
      </header>
      <Paginated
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
                  const key = date + "-" + s.time;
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
                          <p>{s.title}</p>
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
                                if (booked(s, date, start)) {
                                  timeField.current?.report(
                                    "Another session starts at this time.",
                                  );
                                  return;
                                }
                                edit(s, { ...s, title, date, time: start });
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
                                  {relative(add(anchor, deadline.days), today)}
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
                                <button onClick={() => setEditing(true)}>
                                  <Pencil />
                                  Edit session
                                </button>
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
      {!sessions.length && <p className="empty">No upcoming sessions found.</p>}
    </section>
  );
}
