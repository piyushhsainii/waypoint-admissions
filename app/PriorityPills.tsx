import { useEffect, useState } from "react";
import { labels } from "./data";

type Props = {
  counts: number[];
  selected: number;
  onSelect: (level: number) => void;
};

export default function PriorityPills({ counts, selected, onSelect }: Props) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const start = performance.now();
    function step(now: number) {
      const fraction = Math.min(1, Math.max(0, (now - start) / 950));
      setProgress(1 - (1 - fraction) ** 2);
      if (fraction < 1) frame = requestAnimationFrame(step);
    }
    function finish() {
      cancelAnimationFrame(frame);
      setProgress(1);
    }
    if (motion.matches) finish();
    else frame = requestAnimationFrame(step);
    motion.addEventListener("change", finish);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", finish);
    };
  }, []);
  return (
    <div role="group" aria-label="Filter by priority" className="metrics">
      {["All students", ...labels].map((label, i) => {
        const count = counts[i],
          ratio = counts[0] ? count / counts[0] : 0;
        const level = i - 1;
        return (
          <button
            key={label}
            className="metric"
            aria-label={label + ", " + count}
            aria-pressed={selected === level}
            onClick={() => onSelect(selected === level ? -1 : level)}
            title={label + " · " + count + " of " + counts[0]}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 40 40"
              fill="none"
              strokeWidth={4.5}
            >
              <circle
                cx="20"
                cy="20"
                r="16"
                stroke="currentColor"
                opacity=".21"
              />
              <circle
                cx="20"
                cy="20"
                r="16"
                stroke="currentColor"
                pathLength="100"
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - progress * ratio)}
                strokeLinecap={ratio * progress ? "round" : "butt"}
                transform="rotate(-90 20 20)"
              />
            </svg>
            <span aria-hidden="true">
              <b>{Math.round(count * progress)}</b>
              <span className="metricLabel">{label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
