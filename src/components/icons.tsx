import type { ComponentType, SVGProps } from "react";

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  size?: number | string;
  strokeWidth?: number | string;
  color?: string;
}

export type AppIcon = ComponentType<IconProps>;

function IconSvg({
  size = 24,
  strokeWidth = 2,
  color = "currentColor",
  className,
  children,
  ...props
}: IconProps & { children: React.ReactNode }) {
  const hasA11yLabel =
    props["aria-label"] != null ||
    props["aria-labelledby"] != null ||
    props.role != null;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={hasA11yLabel ? undefined : true}
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function Activity(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
    </IconSvg>
  );
}

export function ArrowLeft(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </IconSvg>
  );
}

export function Box(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </IconSvg>
  );
}

export function CheckCircle2(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="m16 9-5.5 5.5L8 12" />
    </IconSvg>
  );
}

export function CheckSquare(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="m16 9-5.5 5.5L8 12" />
    </IconSvg>
  );
}

export function Clock(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </IconSvg>
  );
}

export function Eye(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </IconSvg>
  );
}

export function History(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </IconSvg>
  );
}

export function KeyRound(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />
      <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />
    </IconSvg>
  );
}

export function LayoutGrid(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </IconSvg>
  );
}

export function LoaderCircle(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </IconSvg>
  );
}

export function LogOut(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    </IconSvg>
  );
}

export function Menu(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M4 5h16" />
      <path d="M4 12h16" />
      <path d="M4 19h16" />
    </IconSvg>
  );
}

export function PanelLeftClose(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="m16 15-3-3 3-3" />
    </IconSvg>
  );
}

export function PanelLeftOpen(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="m14 9 3 3-3 3" />
    </IconSvg>
  );
}

export function RotateCcw(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </IconSvg>
  );
}

export function Shield(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    </IconSvg>
  );
}

export function Terminal(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M12 19h8" />
      <path d="m4 17 6-6-6-6" />
    </IconSvg>
  );
}

export function TrendingUp(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M16 7h6v6" />
      <path d="m22 7-8.5 8.5-5-5L2 17" />
    </IconSvg>
  );
}

export function Workflow(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect width="8" height="8" x="3" y="3" rx="2" />
      <path d="M7 11v4a2 2 0 0 0 2 2h4" />
      <rect width="8" height="8" x="13" y="13" rx="2" />
    </IconSvg>
  );
}

export function X(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </IconSvg>
  );
}

export function XCircle(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </IconSvg>
  );
}

export function ZoomIn(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" x2="16.65" y1="21" y2="16.65" />
      <line x1="11" x2="11" y1="8" y2="14" />
      <line x1="8" x2="14" y1="11" y2="11" />
    </IconSvg>
  );
}

export function ZoomOut(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" x2="16.65" y1="21" y2="16.65" />
      <line x1="8" x2="14" y1="11" y2="11" />
    </IconSvg>
  );
}
