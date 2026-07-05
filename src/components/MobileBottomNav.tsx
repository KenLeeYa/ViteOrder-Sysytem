import { LogOut, type LucideIcon } from "lucide-react";
import { NavLink } from "react-router-dom";
import type { User } from "../lib/types";

export type MobileNavItem = {
  to: string;
  label: string;
  branchLabel?: string;
  icon: LucideIcon;
};

export function MobileBottomNav({
  canManageHeadquarters,
  currentUser,
  items,
  onLogout,
}: {
  canManageHeadquarters: boolean;
  currentUser: User | null;
  items: MobileNavItem[];
  onLogout: () => void;
}) {
  return (
    <nav className="bottom-nav" aria-label="Mobile staff navigation">
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} className={({ isActive }) => `bottom-item ${isActive ? "active" : ""}`}>
          <item.icon size={19} />
          <span>{item.branchLabel && !canManageHeadquarters ? item.branchLabel : item.label}</span>
        </NavLink>
      ))}
      {currentUser && (
        <button className="bottom-item bottom-logout" type="button" onClick={onLogout}>
          <LogOut size={19} />
          <span>登出</span>
        </button>
      )}
    </nav>
  );
}
