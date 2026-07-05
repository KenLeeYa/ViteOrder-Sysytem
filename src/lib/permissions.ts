import type { AppData, User } from "./types";

export const HEADQUARTERS_STORE_ID = "store-vietorder-demo";

export function isHeadquartersData(data: AppData) {
  return data.store.id === HEADQUARTERS_STORE_ID;
}

export function canManageHeadquarters(user: User | null | undefined, data: AppData) {
  return user?.role === "OWNER" && isHeadquartersData(data);
}

export function canViewHeadquartersReports(user: User | null | undefined, data: AppData) {
  return !!user && ["OWNER", "MANAGER"].includes(user.role) && isHeadquartersData(data);
}

export function canManageStoreSettings(user: User | null | undefined) {
  return user?.role === "OWNER";
}
