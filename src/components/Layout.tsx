import { BarChart3, ChefHat, ClipboardList, LayoutDashboard, LogOut, MenuSquare, MessageSquareText, Package, Settings, ShoppingCart, Tags } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { roleLabel } from "../lib/labels";
import { canManageHeadquarters } from "../lib/permissions";
import { useStore } from "../lib/store";
import type { Role } from "../lib/types";
import { PwaInstallPrompt } from "./PwaInstallPrompt";

const navItems: Array<{ to: string; label: string; branchLabel?: string; icon: typeof ShoppingCart; roles: Role[]; headquartersOnly?: boolean }> = [
  { to: "/pos", label: "點餐", icon: ShoppingCart, roles: ["OWNER", "MANAGER", "STAFF"] },
  { to: "/orders", label: "訂單", icon: ClipboardList, roles: ["OWNER", "MANAGER", "STAFF"] },
  { to: "/kitchen", label: "廚房", icon: ChefHat, roles: ["OWNER", "MANAGER", "STAFF", "KITCHEN"] },
  { to: "/dashboard", label: "儀表板", icon: LayoutDashboard, roles: ["OWNER", "MANAGER"] },
  { to: "/reports/daily", label: "日報", icon: BarChart3, roles: ["OWNER", "MANAGER"], headquartersOnly: true },
  { to: "/reports/products", label: "銷售統計", icon: BarChart3, roles: ["OWNER", "MANAGER"], headquartersOnly: true },
  { to: "/admin/products", label: "商品", icon: Package, roles: ["OWNER", "MANAGER"] },
  { to: "/admin/product-notes", label: "註記", icon: MessageSquareText, roles: ["OWNER", "MANAGER"] },
  { to: "/admin/categories", label: "分類", icon: Tags, roles: ["OWNER", "MANAGER"] },
  { to: "/admin/settings", label: "總部設定", branchLabel: "分店設定", icon: Settings, roles: ["OWNER"] },
];

export function Layout() {
  const { currentUser, data, logout } = useStore();
  const location = useLocation();
  const isPublicMenu = location.pathname.startsWith("/menu");

  if (isPublicMenu) return <Outlet />;

  const canManageHq = canManageHeadquarters(currentUser, data);
  const visibleNav = navItems.filter((item) => currentUser && item.roles.includes(currentUser.role) && (!item.headquartersOnly || canManageHq));

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <MenuSquare size={24} />
          <div>
            <strong>{data.store.name}</strong>
            <span>Web POS</span>
          </div>
        </div>
        <nav className="side-nav">
          {visibleNav.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
              <item.icon size={18} />
              <span>{item.branchLabel && !canManageHq ? item.branchLabel : item.label}</span>
            </NavLink>
          ))}
        </nav>
        {currentUser && (
          <div className="user-chip">
            <div>
              <strong>{currentUser.name}</strong>
              <span>{roleLabel[currentUser.role]}</span>
            </div>
            <button className="icon-button" title="登出" onClick={logout}>
              <LogOut size={18} />
            </button>
          </div>
        )}
      </aside>
      <main className="content">
        <Outlet />
      </main>
      <PwaInstallPrompt />
      <nav className="bottom-nav">
        {visibleNav.map((item) => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => `bottom-item ${isActive ? "active" : ""}`}>
            <item.icon size={19} />
            <span>{item.branchLabel && !canManageHq ? item.branchLabel : item.label}</span>
          </NavLink>
        ))}
        {currentUser && (
          <button className="bottom-item bottom-logout" type="button" onClick={logout}>
            <LogOut size={19} />
            <span>登出</span>
          </button>
        )}
      </nav>
    </div>
  );
}
