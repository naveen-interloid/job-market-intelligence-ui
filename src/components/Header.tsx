
import { memo, useEffect, useState } from "react";
import { History, Menu, X } from "./icons";

import type { HeaderProps, Theme } from "../types/header";
import { formatHeaderDate, formatHeaderTime } from "../utils/formatters";
import jmi_logo from "../assets/images/jmi_logo.svg";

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
          <div className="hidden items-center gap-1 text-[14px] text-muted-foreground lg:flex">
            <span className="text-foreground">ADI Monitor</span>
          </div>
          <h1 className="truncate text-[15px] font-semibold leading-5 text-foreground">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:gap-4">
        <div
          className="hidden items-center gap-2 rounded-full border border-emerald-500/50 bg-emerald-500/10 px-3 py-2 md:flex"
          data-tooltip={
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

        <div className="group relative">
          <button
            type="button"
            onClick={toggleTheme}
            className={iconButtonClass}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            aria-describedby="theme-toggle-tooltip"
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
          <span
            id="theme-toggle-tooltip"
            role="tooltip"
            className="app-tooltip pointer-events-none invisible absolute right-0 top-full z-[80] mt-2 whitespace-nowrap px-3 py-1.5 text-xs font-medium opacity-0 transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100"
          >
            Switch to {theme === "light" ? "dark" : "light"} theme
          </span>
        </div>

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
