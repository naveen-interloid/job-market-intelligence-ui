
import { memo, useEffect, useRef, useState } from "react";
import { History, Menu, X } from "./icons";

import type { HeaderProps, Theme } from "../types/header";
import { formatHeaderDate, formatHeaderTime } from "../utils/formatters";
import jmi_logo from "../assets/images/jmi_logo.svg";
import { useNavigate } from "../routerContext";

const SEARCH_TARGETS = [
  { label: "Flow Runs",      path: "/flow-runs",      hint: "Search flow runs" },
  { label: "Task Runs",      path: "/task-monitor",   hint: "Search task runs" },
  { label: "Deployments",    path: "/deployments",    hint: "Search deployments" },
  { label: "Execution Logs", path: "/execution-logs", hint: "Search execution logs" },
] as const;

function HeaderSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();
  const suggestions =
    trimmed.length === 0
      ? SEARCH_TARGETS
      : SEARCH_TARGETS.filter(
          (t) =>
            t.label.toLowerCase().includes(trimmed.toLowerCase()) ||
            t.hint.toLowerCase().includes(trimmed.toLowerCase()),
        );

  // "/" or Ctrl+K to focus the search box
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (
        (event.key === "/" || (event.ctrlKey && event.key === "k")) &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Close on outside click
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

  const commit = (target: (typeof SEARCH_TARGETS)[number]) => {
    const dest = trimmed
      ? `${target.path}?q=${encodeURIComponent(trimmed)}`
      : target.path;
    setQuery("");
    setIsOpen(false);
    navigate(dest);
    inputRef.current?.blur();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = suggestions[activeIndex];
      if (target) commit(target);
    } else if (event.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`flex h-[38px] w-full items-center gap-3 rounded-full border bg-muted/50 px-4 transition ${
          isOpen
            ? "border-blue-500 ring-2 ring-blue-100 dark:ring-blue-900/40"
            : "border-border"
        } focus-within:border-blue-500`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-4 w-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>

        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="Search flows, runs, tasks . . ."
          aria-label="Search flows, runs, tasks"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-activedescendant={
            isOpen && suggestions[activeIndex]
              ? `search-opt-${activeIndex}`
              : undefined
          }
          className="w-full bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
        />

        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <X size={14} />
          </button>
        ) : (
          <span className="hidden shrink-0 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground xl:block">
            /
          </span>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-border bg-popover py-1 shadow-xl"
        >
          {suggestions.map((target, index) => (
            <li
              key={target.path}
              id={`search-opt-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(e) => {
                e.preventDefault();
                commit(target);
              }}
              className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm transition ${
                index === activeIndex
                  ? "bg-accent text-foreground"
                  : "text-foreground hover:bg-accent"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <span className="flex-1">
                {trimmed ? (
                  <>
                    <span className="font-medium text-foreground">{trimmed}</span>
                    <span className="text-muted-foreground"> in {target.label}</span>
                  </>
                ) : (
                  <span>{target.label}</span>
                )}
              </span>
              <span className="text-xs text-muted-foreground">↵</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Header({
  pageTitle = "Overview",
  userName = "Naveen",
  userRole = "admin",
  lastSyncedAt = null,
  isMenuOpen = false,
  onMenuClick,
  onAdminClick,
  onSignOut,
}: HeaderProps) {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState(() => new Date());

  const isAdmin = ["admin", "administrator"].includes(
    userRole.trim().toLowerCase(),
  );

  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem("adi-theme");

    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("adi-theme", theme);
  }, [theme]);

  useEffect(() => {
    let interval: number | undefined;
    const updateTime = () => {
      setCurrentDateTime(new Date());
    };
    const firstUpdateDelay = 60_000 - (Date.now() % 60_000);
    const timeout = window.setTimeout(() => {
      updateTime();
      interval = window.setInterval(updateTime, 60_000);
    }, firstUpdateDelay);

    return () => {
      window.clearTimeout(timeout);
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, []);

  const toggleTheme = () => {
    setTheme((previous) => (previous === "light" ? "dark" : "light"));
  };

  const iconButtonClass =
    "flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-border bg-muted/50 text-foreground transition hover:bg-accent";

  return (
    <header className="relative isolate flex min-h-[68px] w-full items-center justify-between gap-2 rounded-full border border-border bg-card px-3 py-2 shadow-lg sm:gap-4 sm:px-4">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label={isMenuOpen ? "Close sidebar" : "Open sidebar"}
          className={`${iconButtonClass} lg:hidden`}
        >
          {isMenuOpen ? (
            <X size={21} strokeWidth={1.8} />
          ) : (
            <Menu size={21} strokeWidth={1.8} />
          )}
        </button>

        <div className="relative hidden h-[38px] w-[38px] shrink-0 items-center justify-center lg:flex">
          <img
            src={jmi_logo}
            alt="JMI Logo"
            width={38}
            height={38}
            className="h-full w-full rounded-full border border-blue-500 p-0.5 object-contain"
          />
          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" />
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="hidden items-center gap-1 text-[12px] text-muted-foreground lg:flex">
            <span className="text-foreground">ADI Monitor</span>
            <span>/</span>
            <span className="text-foreground">Workspace</span>
          </div>
          <h1 className="truncate text-[15px] font-semibold leading-5 text-foreground">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="hidden max-w-[360px] flex-1 justify-center lg:flex">
        <HeaderSearch />
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:gap-4">
        <div
          className="hidden items-center gap-2 rounded-full border border-emerald-500/50 bg-emerald-500/10 px-3 py-2 md:flex"
          title={
            lastSyncedAt
              ? `Last successful sync: ${new Date(lastSyncedAt).toLocaleString()}`
              : "No successful sync recorded"
          }
        >
          <History size={16} className="text-muted-foreground" strokeWidth={1.8} />
          <div className="flex flex-col">
            <span className="text-[10px] text-muted-foreground">Last synced</span>
            <span className="text-xs font-medium tabular-nums text-foreground">
              {lastSyncedAt
                ? new Date(lastSyncedAt).toLocaleTimeString(undefined, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : ""}
            </span>
          </div>
        </div>

        <div className="hidden gap-2 text-right xl:flex">
          <span className="text-[12px] font-semibold text-muted-foreground">
            {formatHeaderDate(currentDateTime)}
          </span>
          <span className="text-[12px] font-medium tabular-nums text-muted-foreground">
            {formatHeaderTime(currentDateTime)}
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className={iconButtonClass}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
        >
          {theme === "light" ? (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" strokeLinecap="round" />
            </svg>
          )}
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className={`${iconButtonClass} relative`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-[18px] w-[18px]">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10 21h4" />
          </svg>
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-blue-500" />
        </button>

        <div className="flex shrink-0 items-center gap-2 rounded-full border border-border bg-muted/50 py-0.5 pl-0.5 pr-1 transition hover:bg-accent sm:pr-2.5">
          <div className="relative flex shrink-0 items-center">
            <div className="flex items-center gap-2 rounded-full py-1 pl-0.5 sm:pl-1">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-blue-600 text-xs font-bold text-white">
                {userName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-[12px] font-medium text-foreground">
                  {userName}
                </span>
                <span className="block text-[10px] text-muted-foreground">
                  {isAdmin ? "Admin" : "User"}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsProfileMenuOpen((previous) => !previous)}
              aria-label={isProfileMenuOpen ? "Close profile menu" : "Open profile menu"}
              aria-expanded={isProfileMenuOpen}
              className="flex h-8 w-8 items-center justify-center rounded-full text-foreground transition hover:bg-accent"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className={`h-4 w-4 transition-transform ${isProfileMenuOpen ? "rotate-180" : ""}`}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-[-9px] top-9 z-50 mt-3 w-48 overflow-hidden rounded-[24px] border border-border bg-popover p-1 text-popover-foreground shadow-xl">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onAdminClick?.();
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-foreground transition hover:rounded-full hover:bg-accent"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                      <path d="m19.4 15 .1.1a2 2 0 0 1-2.8 2.8l-.1-.1a2 2 0 0 0-3.4 1.4v.3a2 2 0 0 1-4 0v-.2a2 2 0 0 0-3.4-1.4l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1A2 2 0 0 0 1.6 12H1.5a2 2 0 0 1 0-4h.2a2 2 0 0 0 1.4-3.4L3 4.5a2 2 0 0 1 2.8-2.8l.1.1A2 2 0 0 0 9.3.4V.3a2 2 0 0 1 4 0v.2a2 2 0 0 0 3.4 1.4l.1-.1a2 2 0 0 1 2.8 2.8l-.1.1a2 2 0 0 0 1.4 3.4h.2a2 2 0 0 1 0 4h-.2a2 2 0 0 0-1.5 2.9Z" />
                    </svg>
                    Administrator
                  </button>
                )}

                {isAdmin && <div className="my-1 border-t border-border" />}

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    onSignOut?.();
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition hover:rounded-full hover:bg-red-500/10 dark:text-red-400"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="M16 17l5-5-5-5" />
                    <path d="M21 12H9" />
                  </svg>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default memo(Header);
