import { Navigate } from "react-router-dom";
import { canAccess } from "../lib/auth";
import { isHeadquartersData } from "../lib/permissions";
import { useStore } from "../lib/store";
import type { Role } from "../lib/types";

export function ProtectedRoute({ allowed, headquartersOnly = false, children }: { allowed: Role[]; headquartersOnly?: boolean; children: React.ReactNode }) {
  const { currentUser, data } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (!canAccess(currentUser.role, allowed)) return <Navigate to={currentUser.role === "KITCHEN" ? "/kitchen" : "/pos"} replace />;
  if (headquartersOnly && !isHeadquartersData(data)) return <Navigate to="/pos" replace />;
  return <>{children}</>;
}
