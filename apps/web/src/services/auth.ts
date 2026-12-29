import {
  apiRequest,
  clearStoredTokens,
  setStoredTokens,
} from "@/lib/api-client";
import type { TokenPair, UserProfile } from "@/types/api";

export async function loginWithCredentials(
  username: string,
  password: string,
): Promise<UserProfile> {
  const tokens = await apiRequest<TokenPair>("/api/auth/token/", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  setStoredTokens(tokens.access, tokens.refresh);
  return fetchCurrentUser();
}

export async function fetchCurrentUser(): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/auth/me/");
}

export function logoutUser(): void {
  clearStoredTokens();
}
