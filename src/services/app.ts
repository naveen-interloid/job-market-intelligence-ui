import type { ApiRequestOptions } from "../types/auth";

const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {

  const response = await fetch(`${VITE_API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.detail || "API request failed");
  }

  return data as T;
}
