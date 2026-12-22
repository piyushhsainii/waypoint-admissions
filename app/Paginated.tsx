import { useState, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "./pagination.css";

type Props<T> = {
  items: T[];
  label: string;
  children: (pageItems: T[]) => ReactNode;
  onPageChange?: () => void;
};

export default function Paginated<T>({
  items,
  label,
  children,
  onPageChange,
}: Props<T>) {
  const [size, setSize] = useState(10);
  const [requested, setRequested] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(requested, pages);
  if (current !== requested) setRequested(current);
  const offset = (current - 1) * size;
  const first = Math.max(1, Math.min(current - 2, pages - 4));
  const anchor = useRef<HTMLDivElement>(null);
  function go(page: number) {
    setRequested(page);
    onPageChange?.();
    const top = anchor.current?.getBoundingClientRect().top;
    if (top !== undefined && top < 90)
      window.scrollBy({ top: top - 90, behavior: "instant" });
  }
  return (
    <>
      <div ref={anchor} className="pageAnchor" />
      {children(items.slice(offset, offset + size))}
      {items.length > 10 && (
        <nav className="pager" aria-label={label + " pagination"}>
          <div className="pageInfo">
            <span aria-live="polite" aria-atomic="true">
              {offset + 1}–{Math.min(offset + size, items.length)} of{" "}
              {items.length}
            </span>
            <label>
              <select
                aria-label={label + " per page"}
                value={size}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setSize(next);
                  go(Math.floor(offset / next) + 1);
                }}
              >
                {[10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n} per page
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="pageButtons">
            <button
              aria-label="Previous page"
              disabled={current === 1}
              onClick={() => go(current - 1)}
            >
              <ChevronLeft />
            </button>
            {Array.from(
              { length: Math.min(pages, 5) },
              (_, i) => first + i,
            ).map((n) => (
              <button
                key={n}
                aria-label={"Page " + n}
                aria-current={n === current ? "page" : undefined}
                onClick={() => {
                  if (n !== current) go(n);
                }}
              >
                {n}
              </button>
            ))}
            <button
              aria-label="Next page"
              disabled={current === pages}
              onClick={() => go(current + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
