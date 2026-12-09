
import {
  Activity,
  Box,
  CheckSquare,
  LayoutGrid,
  LogOut,
  Shield,
  Terminal,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { NavLink } from "react-router-dom";

interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  isAdmin: boolean;
  flowRunCount?: number;
  onClose: () => void;
  onToggleCollapse: () => void;
  onSignOut?: () => void;
}

function Sidebar({
  isOpen,
  isCollapsed,
  isAdmin,
  flowRunCount = 0,
  onClose,
  onToggleCollapse,
  onSignOut,
}: SidebarProps) {
  const navigationItems = [
    {
      label: "Overview",
      path: "/",
      icon: LayoutGrid,
    },
    {
      label: "Flow Runs",
      path: "/flow-runs",
      icon: Activity,
      count: flowRunCount,
    },
    {
      label: "Deployments",
      path: "/deployments",
      icon: Box,
    },
    {
      label: "Task Monitor",
      path: "/task-monitor",
      icon: CheckSquare,
    },
    {
      label: "Execution Logs",
      path: "/execution-logs",
      icon: Terminal,
    },
  ];

  // Common navigation item styling
  const getNavLinkClass = (isActive: boolean) => `
    mb-0 group relative flex min-h-[40px] w-full shrink-0
    items-center gap-3 whitespace-nowrap
    rounded-full px-3 text-[13px]
    transition-all duration-200

    ${
      isActive
        ? "bg-blue-500 text-white shadow-[0_4px_12px_rgba(59,130,246,0.3)]"
        : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/70 dark:hover:text-slate-50"
    }

    lg:mb-1
    ${isCollapsed ? "lg:justify-center lg:px-0" : ""}
  `;

  // Common custom tooltip styling
  const tooltipClass = `
    pointer-events-none absolute left-full top-1/2 z-[70]
    ml-3 hidden -translate-y-1/2 whitespace-nowrap
    rounded-3xl
    bg-white px-3.5 py-2
    text-xs font-medium text-black shadow-lg
    opacity-0 invisible
    transition-all duration-150
    group-hover:opacity-100 group-hover:visible
    dark:bg-slate-800 dark:text-slate-100
    lg:block
  `;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed z-50 flex flex-col gap-3
          transition-[width,transform,opacity] duration-200 ease-in-out

          /* Mobile */
          left-3 right-auto top-3
          w-[208px] max-h-[calc(100vh-24px)]
          ${
            isOpen
              ? "translate-y-0 opacity-100"
              : "-translate-y-3 opacity-0 pointer-events-none"
          }

          /* Desktop */
          lg:left-3 lg:right-auto lg:top-1/2
          lg:-translate-y-1/2 lg:translate-x-0
          lg:opacity-100 lg:pointer-events-auto
          lg:max-h-[calc(100vh-24px)]
          ${isCollapsed ? "lg:w-[62px]" : "lg:w-[208px]"}
        `}
      >
        {/* Main navigation */}
        <div
          className={`
            flex flex-col
            ${isCollapsed ? "rounded-[28px]" : "rounded-[24px]"}
            border border-white/70 bg-white/75
            p-2 shadow-xl backdrop-blur-xl
            dark:border-slate-700/70 dark:bg-slate-900/80
          `}
        >
          {/* Collapse rail: desktop only */}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`
              group relative hidden min-h-[40px] w-full
              items-center gap-3 rounded-full px-3
              text-[13px] text-slate-600
              transition hover:bg-slate-200/70 hover:text-slate-900
              dark:text-slate-300 dark:hover:bg-slate-700/70 dark:hover:text-slate-50
              lg:flex
              ${isCollapsed ? "justify-center px-0" : ""}
            `}
          >
            {isCollapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <>
                <PanelLeftClose size={18} />
                <span className="whitespace-nowrap">Collapse</span>
              </>
            )}

            {isCollapsed && (
              <span className={tooltipClass}>Expand sidebar</span>
            )}
          </button>

          {/* Navigation items */}
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={onClose}
                className={({ isActive }) => getNavLinkClass(isActive)}
              >
                <Icon size={18} strokeWidth={1.8} className="shrink-0" />

                {/* Mobile: always show labels */}
                <span className="flex-1 whitespace-nowrap lg:hidden">
                  {item.label}
                </span>

                {/* Desktop: hide labels when collapsed */}
                {!isCollapsed && (
                  <span className="hidden flex-1 whitespace-nowrap lg:block">
                    {item.label}
                  </span>
                )}

                {/* Flow run count */}
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`
                      rounded-full bg-red-100 px-2 py-0.5
                      text-[11px] font-medium text-red-700
                      dark:bg-red-950 dark:text-red-300
                      ${isCollapsed ? "lg:hidden" : ""}
                    `}
                  >
                    {item.count}
                  </span>
                )}

                {/* Custom tooltip */}
                {isCollapsed && (
                  <span className={tooltipClass}>{item.label}</span>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Administration and actions */}
        <div
          className={`
            flex flex-col
            ${isCollapsed ? "rounded-[28px]" : "rounded-[24px]"}
            border border-white/70 bg-white/75
            p-2 shadow-xl backdrop-blur-xl
            dark:border-slate-700/70 dark:bg-slate-900/80
          `}
        >
          {/* Administration */}
          {isAdmin && (
            <NavLink
              to="/admin"
              end
              onClick={onClose}
              className={({ isActive }) => getNavLinkClass(isActive)}
            >
              <Shield size={18} strokeWidth={1.8} className="shrink-0" />

              {/* Mobile */}
              <span className="whitespace-nowrap lg:hidden">
                Administration
              </span>

              {/* Desktop */}
              {!isCollapsed && (
                <span className="hidden whitespace-nowrap lg:block">
                  Administration
                </span>
              )}

              {/* Custom tooltip */}
              {isCollapsed && (
                <span className={tooltipClass}>Administration</span>
              )}
            </NavLink>
          )}

          {/* Sign out */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut?.();
            }}
            aria-label="Sign out"
            className={`
              group relative flex min-h-[40px] w-full
              items-center gap-3 rounded-full px-3
              text-[13px] text-slate-600
              transition hover:bg-red-100 hover:text-red-600
              dark:text-slate-300 dark:hover:bg-red-950/60 dark:hover:text-red-400
              ${isCollapsed ? "lg:justify-center lg:px-0" : ""}
            `}
          >
            <LogOut size={18} strokeWidth={1.8} className="shrink-0" />

            {/* Mobile */}
            <span className="whitespace-nowrap lg:hidden">Sign out</span>

            {/* Desktop */}
            {!isCollapsed && (
              <span className="hidden whitespace-nowrap lg:block">
                Sign out
              </span>
            )}

            {/* Custom tooltip */}
            {isCollapsed && <span className={tooltipClass}>Sign out</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
