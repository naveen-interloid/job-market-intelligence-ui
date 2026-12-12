import type { UserResponse } from "../types/auth.ts";
import { apiRequest } from "../services/app.ts";

let pendingUserRequest: Promise<UserResponse> | null = null;

export function getCurrentUser(): Promise<UserResponse> {
  if (!pendingUserRequest) {
    pendingUserRequest = apiRequest<UserResponse>("/auth/me").finally(() => {
      pendingUserRequest = null;
    });
  }

  return pendingUserRequest;
}

export function prefetchCurrentUser(): void {
  void getCurrentUser().catch(() => {
  });
}

export async function logout(): Promise<void> {
  pendingUserRequest = null;
  await apiRequest("/auth/logout", {
    method: "POST",
  });
}
