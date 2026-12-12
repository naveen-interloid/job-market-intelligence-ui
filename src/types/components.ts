import type { ReactNode } from "react";

export interface AppErrorBoundaryProps {
  children: ReactNode;
}

export interface AppErrorBoundaryState {
  hasError: boolean;
}

export interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
  onSignOut?: () => void;
}
