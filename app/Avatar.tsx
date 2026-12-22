import { students } from "./data";
export default function Avatar({ id }: { id: number }) {
  return (
    <span className={"avatar av" + (id % 7)}>
      {students[id].name
        .split(" ")
        .map((w) => w[0])
        .join("")}
    </span>
  );
}
