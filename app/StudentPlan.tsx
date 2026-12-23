import { useState } from "react";
import {
  type Store,
  type Milestone,
  milestones,
  profileIssues,
  relative,
} from "./data";
import DatePicker from "./DatePicker";
export function Duration({ initial = 30 }: { initial?: number }) {
  return (
    <label>
      Duration
      <select name="duration" defaultValue={initial}>
        {[15, 30, 45, 60, 90].map((n) => (
          <option key={n} value={n}>
            {n} minutes
          </option>
        ))}
      </select>
    </label>
  );
}
export default function StudentPlan({
  id,
  data,
  today,
  save,
}: {
  id: number;
  data: Store;
  today: string;
  save: (data: Store) => void;
}) {
  const [edit, setEdit] = useState<number | null>(null);
  const [correct, setCorrect] = useState(false);
  const issue = profileIssues[id];
  const verified = issue && data.profiles?.[id]?.[issue.field];
  const items = milestones(data);
  const exam = items.find((d) => d.id === id && d.label === "MCAT exam");
  const isExam = issue?.field === "MCAT date";
  const current = edit === null ? undefined : items[edit];
  function change(i: number, value: Milestone) {
    save({
      ...data,
      milestones:
        i === -1
          ? [...items, value]
          : items.map((d, index) => (index === i ? value : d)),
    });
    setEdit(null);
  }
  return (
    <div className="plan">
      {issue && (
        <div className="caseNote">
          <strong>{issue.goal}</strong>
          <p>
            {verified
              ? issue.field + " · " + (isExam ? exam?.date : verified)
              : issue.message}
          </p>
          {correct ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const value = String(
                  new FormData(e.currentTarget).get(isExam ? "date" : "value"),
                ).trim();
                if (!value) return;
                save({
                  ...data,
                  milestones: isExam
                    ? items.map((d) => (d === exam ? { ...d, date: value } : d))
                    : items,
                  profiles: {
                    ...data.profiles,
                    [id]: { ...data.profiles?.[id], [issue.field]: value },
                  },
                });
                setCorrect(false);
              }}
            >
              {isExam ? (
                <DatePicker
                  today={today}
                  initial={exam?.date || today}
                  label="Due date"
                />
              ) : (
                <label>
                  Confirmed {issue.field.toLowerCase()}
                  <input
                    required
                    pattern={
                      issue.field === "Volunteer hours"
                        ? "[0-9]+"
                        : issue.field === "MCAT score"
                          ? "(47[2-9]|4[89][0-9]|5[01][0-9]|52[0-8])"
                          : ".*\\S.*"
                    }
                    maxLength={80}
                    title={
                      issue.field === "MCAT score"
                        ? "Enter a score from 472 to 528"
                        : undefined
                    }
                    name="value"
                    defaultValue={verified}
                    autoFocus
                  />
                </label>
              )}
              <button className="text">Save correction</button>
              <button type="button" onClick={() => setCorrect(false)}>
                Cancel
              </button>
            </form>
          ) : (
            <button className="text" onClick={() => setCorrect(true)}>
              {verified ? "Edit information" : "Confirm information"}
            </button>
          )}
        </div>
      )}
      <header className="studentSection">
        <h2>Deadlines</h2>
        <button className="text" onClick={() => setEdit(-1)}>
          + Add deadline
        </button>
      </header>
      {items.map(
        (d, i) =>
          d.id === id && (
            <div key={i} className="caseNote">
              <strong>{d.label}</strong>
              <p>
                {d.resolved
                  ? "Resolved"
                  : (d.date < today ? "Needs confirmation · " : "") +
                    relative(d.date, today)}
              </p>
              <div className="deadlineActions">
                <button
                  className={d.resolved ? "border" : "primary"}
                  onClick={() => change(i, { ...d, resolved: !d.resolved })}
                >
                  {d.resolved ? "Reopen" : "Mark resolved"}
                </button>
                {!d.resolved && (
                  <button className="border" onClick={() => setEdit(i)}>
                    Reschedule
                  </button>
                )}
              </div>
            </div>
          ),
      )}
      {!items.some((d) => d.id === id) && <p>No deadlines recorded.</p>}
      {edit !== null && (
        <form
          key={edit}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            change(edit, {
              id,
              label: String(f.get("label")).trim(),
              date: String(f.get("date")),
            });
          }}
        >
          <label>
            Deadline title
            <input
              autoFocus
              required
              pattern=".*\S.*"
              maxLength={90}
              name="label"
              defaultValue={current?.label}
            />
          </label>
          <DatePicker
            initial={current?.date || today}
            today={today}
            label="Due date"
          />
          <footer>
            <button type="button" onClick={() => setEdit(null)}>
              Cancel
            </button>
            <button className="primary">Save deadline</button>
          </footer>
        </form>
      )}
    </div>
  );
}
