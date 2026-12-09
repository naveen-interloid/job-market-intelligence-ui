
export interface HeaderProps {
  pageTitle?: string;
  userName?: string;
  userRole?: string;
  lastSyncedAt?: string | null;
  onMenuClick?: () => void;
  onAdminClick?: () => void;
  onSignOut?: () => void;
  isMenuOpen?: boolean;
}

export type Theme = "light" | "dark";
