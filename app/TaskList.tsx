import Paginated from "./Paginated";
import { useEffect, useState } from "react";
import { Check, RotateCcw, Plus, X, CheckCircle2 } from "lucide-react";
import { type Task, students, relative, fmt } from "./data";
import "./tasks.css";

type Props = {
  target: number | null;
  tasks: Task[];
  today: string;
  query: string;
  open: (id: number) => void;
  create: () => void;
  update: (tasks: Task[]) => void;
};
type Change = { indices: number[]; done: boolean };
export default function TaskList({
  target,
  tasks,
  today,
  query,
  open,
  create,
  update,
}: Props) {
  const [view, setView] = useState("All tasks");
  const [selected, setSelected] = useState<number[]>([]);
  const [change, setChange] = useState<Change | null>(null);
  useEffect(() => {
    if (!change) return;
    const timer = setTimeout(() => setChange(null), 5500);
    return () => clearTimeout(timer);
  }, [change]);
  useEffect(() => {
    setSelected([]);
  }, [query, view, tasks]);
  const visible = tasks
    .map((t, index) => ({ ...t, index }))
    .filter(
      (t) =>
        (view === "All tasks" || t.me === (view === "My tasks")) &&
        [students[t.id].name, t.title].some((v) =>
          v.toLowerCase().includes(query.trim().toLowerCase()),
        ),
    )
    .sort((a, b) =>
      a.index === target
        ? -1
        : b.index === target
          ? 1
          : a.due.localeCompare(b.due),
    );
  const chosen = visible.filter((t) => selected.includes(t.index));
  const done = chosen[0]?.done;
  function apply(indices: number[], value: boolean, undo = false) {
    const affected = new Set(indices);
    update(tasks.map((t, i) => (affected.has(i) ? { ...t, done: value } : t)));
    setChange(undo ? null : { indices, done: value });
    setSelected([]);
  }
  return (
    <section className="card taskList" aria-label="Tasks">
      <div className="tools">
        <div className="tabs">
          {["All tasks", "My tasks", "Student tasks"].map((v) => (
            <button
              key={v}
              aria-pressed={v === view}
              onClick={() => setView(v)}
            >
              {v}
            </button>
          ))}
        </div>
        <button
          className="primary"
          onClick={create}
          aria-label="Create new task"
          title="Create new task"
        >
          <Plus />
          <span>Create new task</span>
        </button>
      </div>
      {chosen.length > 0 && (
        <div className="selectionBar">
          <button aria-label="Clear selection" onClick={() => setSelected([])}>
            <X />
          </button>
          <strong>{chosen.length} selected</strong>
          <button
            className="primary"
            onClick={() =>
              apply(
                chosen.map((t) => t.index),
                !done,
              )
            }
          >
            {done ? <RotateCcw /> : <Check />}
            {done ? "Reopen" : "Complete"} selected
          </button>
        </div>
      )}
      {[false, true].map((completed) => {
        const group = visible.filter((t) => t.done === completed);
        const name = completed ? "Completed" : "Open";
        return (
          <Paginated
            key={JSON.stringify([name, view, query])}
            items={group}
            label={name + " tasks"}
            onPageChange={() => setSelected([])}
          >
            {(batch) => {
              const indices = batch.map((t) => t.index);
              const checked = indices.filter((i) =>
                selected.includes(i),
              ).length;
              return (
                <section key={name}>
                  <div className="taskGroup">
                    <input
                      type="checkbox"
                      disabled={!indices.length}
                      aria-label={
                        "Select all " +
                        name.toLowerCase() +
                        " tasks on this page"
                      }
                      checked={checked > 0 && checked === indices.length}
                      ref={(el) => {
                        if (el)
                          el.indeterminate =
                            checked > 0 && checked < indices.length;
                      }}
                      onChange={(e) =>
                        setSelected(e.target.checked ? indices : [])
                      }
                    />
                    <strong>
                      {name} · {group.length}
                    </strong>
                    <span>Student</span>
                    <span>Owner</span>
                    <span>Due</span>
                  </div>
                  {batch.map((t) => {
                    const picked = selected.includes(t.index);
                    const action = completed ? "Reopen" : "Complete";
                    const student = students[t.id].name;
                    return (
                      <div
                        className={
                          "workRow" +
                          (picked ? " picked" : "") +
                          (completed ? " finished" : "") +
                          (change?.indices.includes(t.index) ? " changed" : "")
                        }
                        key={t.index}
                      >
                        <input
                          type="checkbox"
                          aria-label={"Select " + t.title + " for " + student}
                          checked={picked}
                          onChange={() =>
                            setSelected(
                              picked
                                ? selected.filter((i) => i !== t.index)
                                : done === completed
                                  ? [...selected, t.index]
                                  : [t.index],
                            )
                          }
                        />
                        <button
                          className="workInfo"
                          onClick={() => open(t.id)}
                          title={"View " + student}
                        >
                          <strong>{t.title}</strong>
                          <span>{student}</span>
                          <span>
                            {t.review
                              ? "You · Review"
                              : t.me
                                ? "You"
                                : "Student"}
                          </span>
                          <time
                            className={
                              !completed && t.due < today ? "late" : ""
                            }
                            dateTime={t.due}
                          >
                            {completed ? fmt(t.due) : relative(t.due, today)}
                          </time>
                        </button>
                        <button
                          className="workAction"
                          title={action + " task"}
                          aria-label={
                            action + " " + t.title + " for " + student
                          }
                          onClick={() => apply([t.index], !completed)}
                        >
                          {completed ? <RotateCcw /> : <Check />}
                          <span>{action}</span>
                        </button>
                      </div>
                    );
                  })}
                  {!group.length && (
                    <p className="empty">
                      No {name.toLowerCase()} tasks
                      {query ? " match your search" : ""}.
                    </p>
                  )}
                </section>
              );
            }}
          </Paginated>
        );
      })}
      {change && (
        <div role="status" className="taskToast">
          <CheckCircle2 />
          {change.indices.length}{" "}
          {change.indices.length === 1 ? "task" : "tasks"}{" "}
          {change.done ? "completed" : "reopened"}
          <button onClick={() => apply(change.indices, !change.done, true)}>
            Undo
          </button>
        </div>
      )}
    </section>
  );
}
