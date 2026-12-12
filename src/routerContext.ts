import { createContext, useContext } from "react";

export interface RouterLocation {
  pathname: string;
  search: string;
  hash: string;
}

export interface NavigateOptions {
  replace?: boolean;
}

export type NavigateFunction = (to: string, options?: NavigateOptions) => void;

export interface RouterContextValue {
  location: RouterLocation;
  navigate: NavigateFunction;
  isNavigating: boolean;
}

export const RouterContext = createContext<RouterContextValue | null>(null);
export const ParamsContext = createContext<Record<string, string>>({});

export function useLocation(): RouterLocation {
  const context = useContext(RouterContext);
  if (!context) {
    throw new Error("useLocation must be used inside RouterProvider.");
  }
  return context.location;
}

export function useNavigate(): NavigateFunction {
  const context = useContext(RouterContext);
  if (!context) {
    throw new Error("useNavigate must be used inside RouterProvider.");
  }
  return context.navigate;
}

export function useIsNavigating(): boolean {
  const context = useContext(RouterContext);
  if (!context) {
    throw new Error("useIsNavigating must be used inside RouterProvider.");
  }
  return context.isNavigating;
}

export function useParams<
  T extends Record<string, string | undefined> = Record<
    string,
    string | undefined
  >,
>(): T {
  return useContext(ParamsContext) as T;
}
