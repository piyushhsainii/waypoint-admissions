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
      "Practice ethics scenario",
      "Collect transcript",
      "Plan section retake",
      "Draft diversity response",
      "Verify shadowing dates",
      "Compare tuition estimates",
      "Prepare panel questions",
      "Request committee letter",
      "Assess CARS practice",
      "Revise challenge essay",
      "Confirm service dates",
      "Check residency policies",
      "Plan campus visit",
      "Verify coursework",
      "Review testing accommodations",
      "Outline research essay",
      "Document lab leadership",
      "Rank programs by fit",
    ][i],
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
    school: id === 12 ? null : school,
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
  review?: boolean;
};
export type Session = {
  id: number;
  title: string;
  date: string;
  time: string;
  duration?: number;
  notes?: string;
  cancelled?: boolean;
};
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
  // Keep a fresh demo reproducible for a given local date.
  let randomState = Number(today.replaceAll("-", ""));
  function spread(max: number) {
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
    return Math.floor((randomState / 2 ** 32) * (max + 1));
  }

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
    date: add(today, Number(day) + (Number(day) >= 3 ? spread(1) : 0)),
    time: String(time),
  }));
  return upgrade(
    {
      followUpsAdded: false,
      anchor: today,
      milestones: deadlines.map(({ id, label, days }) => ({
        id,
        label,
        date: add(today, days + (days > 3 ? spread(2) : 0)),
      })),
      tasks: students.map((s) => ({
        id: s.id,
        title: s.task,
        due: add(today, s.days + (s.days > 7 ? spread(3) : 0)),
        me: s.me,
        done: false,
      })),
      sessions,
    },
    today,
  );
}
export type Store = {
  followUpsAdded?: boolean;
  demoVersion?: number;
  milestones?: Milestone[];
  profiles?: Record<number, Record<string, string>>;
  anchor: string;
  tasks: Task[];
  sessions: Session[];
};
export const labels = ["Urgent", "Follow up", "On track"];

export type Milestone = {
  id: number;
  label: string;
  date: string;
  resolved?: boolean;
};
export function milestones(data: Store) {
  return (
    data.milestones ??
    deadlines.map(
      ({ id, label, days }) =>
        ({ id, label, date: add(data.anchor, days) }) as Milestone,
    )
  );
}
export const profileIssues: Record<
  number,
  { field: string; message: string; goal: string }
> = {
  8: {
    field: "MCAT date",
    message:
      "Intake and advisor notes list different exam dates. Confirm with Ethan.",
    goal: "MD · Academic medicine",
  },
  10: {
    field: "Volunteer hours",
    message: "Hours last verified six months ago. Request an updated total.",
    goal: "DO · Community health",
  },
  12: {
    field: "School",
    message: "School missing from intake.",
    goal: "MD · Rural medicine",
  },
  13: {
    field: "Target degree",
    message: "Target degree not provided.",
    goal: "Interested in pediatrics",
  },
  14: {
    field: "MCAT score",
    message: "Score missing. A practice score is not an official result.",
    goal: "MD/PhD · Neuroscience",
  },
};
export function upgrade(input: Store, today: string): Store {
  if (input.demoVersion === 2) return input;
  const data = withFollowUps(input, today);
  const examples: [number, string, number, boolean][] = [
    [12, "Send interview availability", -4, false],
    [13, "Personal statement edits", -1, true],
    [14, "Send score report", -2, false],
    [15, "Secondary response feedback", 1, true],
    [16, "Review AMCAS experience descriptions", 2, true],
    [17, "School list review", 4, true],
  ];
  const tasks = data.tasks.map((t) => ({
    ...t,
    review:
      t.review ??
      (t.me && [0, 3, 9, 11].includes(t.id) && t.title === students[t.id].task),
  }));
  for (const [id, title, days, me] of examples)
    tasks.push({
      id,
      title,
      due: add(today, days),
      me,
      review: me,
      done: false,
    });
  const sessions = [...data.sessions];
  for (const [id, title, days, time, notes] of [
    [
      12,
      "Interview strategy",
      -3,
      "15:00",
      "Practice concise answers about rural care.",
    ],
    [
      13,
      "Personal statement",
      -1,
      "10:30",
      "Student sent revision after our call.",
    ],
    [14, "Score planning", 2, "15:00", ""],
    [15, "Essay workshop", 4, "16:00", ""],
  ] as const) {
    const date = add(today, days);
    if (
      !sessions.some((s) => s.id === id && s.title === title) &&
      !conflict(sessions, { id, title, date, time })
    )
      sessions.push({ id, title, date, time, notes });
  }
  return {
    ...data,
    demoVersion: 2,
    tasks,
    sessions,
    milestones: milestones(data),
  };
}
export function starts(s: Session) {
  return new Date(s.date + "T" + s.time).getTime();
}
export function conflict(
  sessions: Session[],
  candidate: Session,
  ignore?: Session,
) {
  const end = (s: Session) => starts(s) + (s.duration ?? 30) * 60000;
  return sessions.some(
    (s) =>
      s !== ignore &&
      !s.cancelled &&
      starts(candidate) < end(s) &&
      starts(s) < end(candidate),
  );
}
export function bookingError(
  sessions: Session[],
  s: Session,
  ignore?: Session,
  now = Date.now(),
) {
  const local = new Date(starts(s));
  if (
    !Number.isFinite(starts(s)) ||
    dateKey(local) !== s.date ||
    padTime(local) !== s.time
  )
    return "Choose a valid local time.";
  if (starts(s) <= now) return "Choose a future start time.";
  if (conflict(sessions, s, ignore))
    return "This overlaps another session. Choose another time.";
  return "";
}
function padTime(d: Date) {
  return (
    String(d.getHours()).padStart(2, "0") +
    ":" +
    String(d.getMinutes()).padStart(2, "0")
  );
}
export function cases(data: Store, today: string) {
  const pending = milestones(data)
    .filter((d) => !d.resolved)
    .sort((a, b) => a.date.localeCompare(b.date));
  return students
    .map((s) => {
      const tasks = data.tasks
        .filter((t) => t.id === s.id && !t.done)
        .sort((a, b) => a.due.localeCompare(b.due));
      const deadline = pending.find((d) => d.id === s.id);
      const issue = profileIssues[s.id];
      const verified = data.profiles?.[s.id]?.[issue?.field];
      const missing = issue && !verified ? issue : undefined;
      const level =
        deadline && deadline.date <= add(today, 3)
          ? 0
          : missing || tasks.some((t) => t.due <= add(today, 3) || t.review)
            ? 1
            : 2;
      return {
        ...s,
        school:
          data.profiles?.[s.id]?.School || s.school || "School not provided",
        tasks,
        deadline,
        missing,
        verified,
        level,
      };
    })
    .sort(
      (a, b) =>
        a.level - b.level ||
        (a.level === 0
          ? a.deadline!.date.localeCompare(b.deadline!.date)
          : (a.tasks[0]?.due || "z").localeCompare(b.tasks[0]?.due || "z")) ||
        a.id - b.id,
    );
}
