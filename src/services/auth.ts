import type { UserResponse } from "../types/auth.ts";
import { apiRequest } from "../services/app.ts";


export function getCurrentUser(): Promise<UserResponse> {
  return apiRequest<UserResponse>("/auth/me");
}


export async function logout():Promise<void> {
    await apiRequest("/auth/logout", {
    method: "POST",
  });
}
