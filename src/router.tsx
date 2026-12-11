import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  ParamsContext,
  RouterContext,
  useLocation,
  useNavigate,
  type NavigateFunction,
  type RouterLocation,
} from "./routerContext";

function readLocation(): RouterLocation {
  return {
    pathname: window.location.pathname || "/",
    search: window.location.search,
    hash: window.location.hash,
  };
}

function normalizePath(path: string): string {
  if (path.length > 1 && path.endsWith("/")) {
    return path.slice(0, -1);
  }
  return path;
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<RouterLocation>(readLocation);
  const [isPending, startTransition] = useTransition();
  const pendingRef = useRef(false);

  // Keep a ref in sync so the popstate handler can read the latest value.
  pendingRef.current = isPending;

  const applyLocation = useCallback(
    (nextLocation: RouterLocation) => {
      startTransition(() => {
        setLocation(nextLocation);
      });
    },
    [startTransition],
  );

  useEffect(() => {
    const handlePopState = () => {
      applyLocation(readLocation());
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [applyLocation]);

  const navigate = useCallback<NavigateFunction>(
    (to, options) => {
      const targetUrl = new URL(to, window.location.origin);
      const nextLocation: RouterLocation = {
        pathname: targetUrl.pathname,
        search: targetUrl.search,
        hash: targetUrl.hash,
      };
      const nextUrl = `${nextLocation.pathname}${nextLocation.search}${nextLocation.hash}`;
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextUrl === currentUrl) return;

      if (options?.replace) {
        window.history.replaceState(null, "", nextUrl);
      } else {
        window.history.pushState(null, "", nextUrl);
      }

      applyLocation(nextLocation);
    },
    [applyLocation],
  );

  const value = useMemo(
    () => ({ location, navigate, isNavigating: isPending }),
    [location, navigate, isPending],
  );

  return (
    <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
  );
}

export function ParamsProvider({
  params,
  children,
}: {
  params: Record<string, string>;
  children: ReactNode;
}) {
  return (
    <ParamsContext.Provider value={params}>{children}</ParamsContext.Provider>
  );
}

export function Navigate({
  to,
  replace = false,
}: {
  to: string;
  replace?: boolean;
}) {
  const navigate = useNavigate();

  useEffect(() => {
    navigate(to, { replace });
  }, [navigate, replace, to]);

  return null;
}

export function NavLink({
  to,
  end = false,
  className,
  onClick,
  children,
  ...props
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "href"> & {
  to: string;
  end?: boolean;
  className?: string | ((state: { isActive: boolean }) => string);
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const currentPath = normalizePath(pathname);
  const targetPath = normalizePath(to);
  const isActive = end
    ? currentPath === targetPath
    : currentPath === targetPath ||
      (targetPath !== "/" && currentPath.startsWith(`${targetPath}/`));

  const resolvedClassName =
    typeof className === "function" ? className({ isActive }) : className;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    navigate(to);
  };

  return (
    <a
      href={to}
      aria-current={isActive ? "page" : undefined}
      onClick={handleClick}
      className={resolvedClassName}
      {...props}
    >
      {children}
    </a>
  );
}
