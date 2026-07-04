import { Navigate } from "react-router-dom";
import { canAccess } from "../lib/auth";
import { useStore } from "../lib/store";
import type { Role } from "../lib/types";

export function ProtectedRoute({ allowed, children }: { allowed: Role[]; children: React.ReactNode }) {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (!canAccess(currentUser.role, allowed)) return <Navigate to={currentUser.role === "KITCHEN" ? "/kitchen" : "/pos"} replace />;
  return <>{children}</>;
}
