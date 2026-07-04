import type { Role, User } from "./types";

export async function hashPassword(password: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function canAccess(role: Role, allowed: Role[]) {
  return allowed.includes(role);
}

export function canManageProducts(user?: User | null) {
  return !!user && ["OWNER", "MANAGER"].includes(user.role);
}

export function canViewReports(user?: User | null) {
  return !!user && ["OWNER", "MANAGER"].includes(user.role);
}

export function canCheckout(user?: User | null) {
  return !!user && ["OWNER", "MANAGER", "STAFF"].includes(user.role);
}
