import { useEffect, useRef, useState } from "react";

export interface FilterOption {
  label: string;
  value: string;
}

interface FilterSelectProps {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  width?: string;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
  width = "sm:w-44",
}: FilterSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }
    if (!isOpen) {
      if (
        event.key === "Enter" ||
        event.key === " " ||
        event.key === "ArrowDown"
      ) {
        event.preventDefault();
        setIsOpen(true);
      }
      return;
    }
    const currentIndex = options.findIndex((o) => o.value === value);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      onChange(options[(currentIndex + 1) % options.length].value);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      onChange(
        options[(currentIndex - 1 + options.length) % options.length].value,
      );
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setIsOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative h-10 w-full ${width}`}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={label}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex h-full w-full items-center justify-between gap-2 rounded-2xl border bg-white/80 px-3 text-sm text-slate-700 transition dark:bg-card dark:text-foreground ${
          isOpen
            ? "border-blue-400 ring-2 ring-blue-100 dark:ring-blue-900/40"
            : "border-slate-200 hover:border-blue-300 dark:border-border dark:hover:border-blue-400"
        }`}
      >
        <span className="truncate">{selected?.label}</span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {isOpen && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-border bg-popover py-1 shadow-xl"
        >
          {options.map((option) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm transition ${
                option.value === value
                  ? "bg-accent font-medium text-foreground"
                  : "text-foreground hover:bg-accent"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  option.value === value ? "bg-blue-500" : ""
                }`}
              />
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default FilterSelect;
