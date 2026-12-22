import DatePicker from "./DatePicker";
import { useState } from "react";
import { Check, Search, ArrowRight } from "lucide-react";
import { students, add, type Task } from "./data";
import Avatar from "./Avatar";

export default function TaskWizard({
  profiles,
  initial,
  today,
  close,
  create,
}: {
  profiles?: Record<number, Record<string, string>>;
  initial: number | null;
  today: string;
  close: () => void;
  create: (task: Task) => void;
}) {
  const [id, select] = useState(initial);
  const [details, setDetails] = useState(initial !== null);
  const [query, search] = useState("");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(add(today, 1));
  const [owner, setOwner] = useState("student");
  const me = owner !== "student";
  const matches = students.filter((s) =>
    (
      s.name +
      " " +
      (profiles?.[s.id]?.School || s.school || "School not provided")
    )
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const student = id === null ? null : students[id];
  return (
    <form
      className="taskSteps"
      onSubmit={(e) => {
        e.preventDefault();
        if (id === null) return;
        if (!details) {
          setDetails(true);
          return;
        }
        if (title.trim() && due >= today)
          create({
            id,
            title: title.trim(),
            due,
            me,
            review: owner === "review",
            done: false,
          });
      }}
    >
      <div className="steps">
        <span aria-current={!details ? "step" : undefined}>
          <b>{details ? <Check size={14} /> : 1}</b>Choose student
        </span>
        <i />
        <span aria-current={details ? "step" : undefined}>
          <b>2</b>Task details
        </span>
      </div>
      {details && student ? (
        <div className="stepBody" key="details">
          <div className="pickedStudent">
            <Avatar id={student.id} />
            <div>
              <strong>{student.name}</strong>
              <p>
                {profiles?.[student.id]?.School ||
                  student.school ||
                  "School not provided"}
              </p>
            </div>
          </div>
          <label>
            Task title
            <input
              autoFocus
              required
              value={title}
              maxLength={100}
              placeholder="e.g. Send a revised personal statement"
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Assign to
            <select value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value="student">{student.name}</option>
              <option value="me">Me</option>
              <option value="review">Me · Awaiting review</option>
            </select>
          </label>
          <DatePicker
            label="Due date"
            initial={due}
            today={today}
            onChange={setDue}
          />
        </div>
      ) : (
        <div className="picker" key="choose">
          <div className="findStudent">
            <Search size={17} />
            <input
              type="search"
              aria-label="Find student"
              placeholder="Search by name or school"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                select(null);
              }}
            />
          </div>
          <div className="choices">
            {matches.map((s) => (
              <button
                type="button"
                key={s.id}
                aria-pressed={s.id === id}
                onClick={() => select(s.id)}
              >
                <Avatar id={s.id} />
                <span>
                  <strong>{s.name}</strong>
                  <small>
                    {profiles?.[s.id]?.School ||
                      s.school ||
                      "School not provided"}
                  </small>
                </span>
                {s.id === id && <Check size={17} />}
              </button>
            ))}
            {!matches.length && (
              <p className="empty">No matches. Try another name or school.</p>
            )}
          </div>
        </div>
      )}
      <footer>
        <button
          type="button"
          onClick={() => (details ? setDetails(false) : close())}
        >
          {details ? "Back" : "Cancel"}
        </button>
        <button
          type="submit"
          className="primary"
          disabled={id === null || (details && (!title.trim() || due < today))}
        >
          {details ? (
            <>
              Create task <Check />
            </>
          ) : (
            <>
              Continue <ArrowRight />
            </>
          )}
        </button>
      </footer>
    </form>
  );
}
