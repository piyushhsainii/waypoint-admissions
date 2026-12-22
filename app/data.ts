export const stages = [
  "Interviews",
  "Primary application",
  "MCAT prep",
  "Secondary essays",
  "Experiences",
  "School selection",
];
const records: [string, number, string, number, boolean, string][] = [
  ["Elena Cruz", 0, "Send mock interview feedback", 0, true, "UCLA"],
  ["Aarav Patel", 1, "Personal statement draft", -3, false, "UC Davis"],
  ["Sophia Chen", 2, "Confirm MCAT study plan", 0, true, "UC San Diego"],
  ["James Wilson", 3, "Review secondary essay", 1, true, "Boston University"],
  ["Olivia Martin", 4, "AMCAS activities list", -2, false, "Rice University"],
  ["Mia Johnson", 5, "Check in after 18 days", 2, true, "UT Austin"],
  ["Noah Brown", 1, "Recommendation letters", 2, false, "Ohio State"],
  ["Isabella Garcia", 0, "Schedule mock interview", 3, true, "NYU"],
  ["Ethan Lee", 2, "Practice exam results", 5, false, "University of Michigan"],
  ["Grace Kim", 3, "Review diversity essay", 6, true, "Emory University"],
  [
    "Daniel Rivera",
    4,
    "Verify volunteer hours",
    7,
    false,
    "University of Miami",
  ],
  ["Amara Okafor", 5, "Review school shortlist", 8, true, "Duke University"],
];
const others = [
  "Lucas Walker",
  "Ana Silva",
  "Rohan Shah",
  "Hazel Park",
  "Leo Thompson",
  "Maya Singh",
  "Sofia Romero",
  "Jack Brooks",
  "Chloe Murphy",
  "Ryan Zhang",
  "Naomi Davis",
  "Diego Ortiz",
  "Nora Hassan",
  "Liam Jones",
  "Zoe Nguyen",
  "Owen Clark",
  "Iris Wright",
  "Kai Anderson",
  "Aria Campbell",
  "Adam Reed",
  "Eva Lopez",
  "Arjun Rao",
  "Avery King",
  "Ella Miller",
];
others.forEach((name, i) => {
  const stage = i % 6;
  records.push([
    name,
    stage,
    [
      "Prepare interview questions",
      "Revise statement opening",
      "Send practice score",
      "Draft school-specific essay",
      "Confirm clinical hours",
      "Shortlist target schools",
    ][stage],
    9 + i,
    false,
    records[(i + 3) % 12][5],
  ]);
});
export const students = records.map(
  ([name, stage, task, days, me, school], id) => ({
    id,
    name,
    stage: stages[stage],
    task,
    days,
    me,
    school,
  }),
);
export const deadlines = [
  { id: 0, label: "Admissions interview", days: 1 },
  { id: 1, label: "Primary submission", days: 2 },
  { id: 2, label: "MCAT exam", days: 3 },
  { id: 3, label: "Secondary submission", days: 5 },
  { id: 6, label: "Letter deadline", days: 7 },
  { id: 8, label: "MCAT exam", days: 12 },
];
export function dateKey(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function add(date: string, days: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + days);
  return dateKey(d);
}
export function fmt(
  date: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-US", options);
}
export function relative(date: string, today: string) {
  const days = (Date.parse(date) - Date.parse(today)) / 86400000;
  return days < 0
    ? Math.abs(days) + "d overdue"
    : days === 0
      ? "Today"
      : days === 1
        ? "Tomorrow"
        : fmt(date);
}
export type Task = {
  id: number;
  title: string;
  due: string;
  me: boolean;
  done: boolean;
};
export type Session = { id: number; title: string; date: string; time: string };
// Add demo outreach once, preserving stored task positions, notes and completion state.
export function withFollowUps(data: Store, today: string): Store {
  if (data.followUpsAdded) return data;
  const outreach = [
    { id: 8, title: "Follow up on practice exam scores", days: 1 },
    { id: 10, title: "Check in about volunteer verification", days: 2 },
    { id: 11, title: "Follow up on school preferences", days: 3 },
  ];
  return {
    ...data,
    followUpsAdded: true,
    tasks: [
      ...data.tasks,
      ...outreach.map(({ id, title, days }) => ({
        id,
        title,
        due: add(today, days),
        me: true,
        done: false,
      })),
    ],
  };
}
export function seed(today: string) {
  const sessions: Session[] = [
    [2, "MCAT check-in", 0, "09:30"],
    [0, "Mock interview", 0, "11:00"],
    [3, "Essay review", 0, "14:00"],
    [1, "Application review", 1, "10:00"],
    [4, "Activities review", 2, "13:00"],
    [7, "Interview prep", 3, "14:30"],
    [6, "Letter planning", 5, "11:30"],
    [9, "Essay revision", 7, "09:00"],
  ].map(([id, title, day, time]) => ({
    id: Number(id),
    title: String(title),
    date: add(today, Number(day)),
    time: String(time),
  }));
  return withFollowUps(
    {
      followUpsAdded: false,
      anchor: today,
      tasks: students.map((s) => ({
        id: s.id,
        title: s.task,
        due: add(today, s.days),
        me: s.me,
        done: false,
      })),
      sessions,
      week: "",
      reviewed: [] as number[],
    },
    today,
  );
}
export type Store = {
  followUpsAdded?: boolean;
  anchor: string;
  tasks: Task[];
  sessions: Session[];
  week: string;
  reviewed: number[];
};
export const labels = ["Urgent", "Follow up", "On track"];
export function cases(data: Store, today: string) {
  return students
    .map((s) => {
      const tasks = data.tasks
        .filter((t) => t.id === s.id && !t.done)
        .sort((a, b) => a.due.localeCompare(b.due));
      const deadline = deadlines.find(
        (d) => d.id === s.id && add(data.anchor, d.days) >= today,
      );
      const urgent =
        deadline && add(data.anchor, deadline.days) <= add(today, 3);
      const level = urgent
        ? 0
        : tasks.some((t) => t.due <= add(today, 3))
          ? 1
          : 2;
      return { ...s, tasks, deadline, level };
    })
    .sort(
      (a, b) =>
        a.level - b.level ||
        (a.level === 0
          ? a.deadline!.days - b.deadline!.days
          : (a.tasks[0]?.due || "z").localeCompare(b.tasks[0]?.due || "z")) ||
        a.id - b.id,
    );
}
