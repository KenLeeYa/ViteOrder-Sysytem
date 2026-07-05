import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { CategoriesAdminPage, ProductNotesAdminPage, ProductsAdminPage, SettingsPage } from "./pages/AdminPages";
import { DashboardPage } from "./pages/DashboardPage";
import { KitchenPage } from "./pages/KitchenPage";
import { LoginPage } from "./pages/LoginPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { OrdersPage } from "./pages/OrdersPage";
import { PosPage } from "./pages/PosPage";
import { PublicMenuPage } from "./pages/PublicMenuPage";
import { DailyReportPage, ProductReportPage } from "./pages/ReportsPage";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/pos" replace />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="menu" element={<PublicMenuPage />} />
        <Route path="menu/:branchId" element={<PublicMenuPage />} />
        <Route path="pos" element={<ProtectedRoute allowed={["OWNER", "MANAGER", "STAFF"]}><PosPage /></ProtectedRoute>} />
        <Route path="orders" element={<ProtectedRoute allowed={["OWNER", "MANAGER", "STAFF"]}><OrdersPage /></ProtectedRoute>} />
        <Route path="orders/:id" element={<ProtectedRoute allowed={["OWNER", "MANAGER", "STAFF"]}><OrderDetailPage /></ProtectedRoute>} />
        <Route path="kitchen" element={<ProtectedRoute allowed={["OWNER", "MANAGER", "STAFF", "KITCHEN"]}><KitchenPage /></ProtectedRoute>} />
        <Route path="dashboard" element={<ProtectedRoute allowed={["OWNER", "MANAGER"]}><DashboardPage /></ProtectedRoute>} />
        <Route path="reports/daily" element={<ProtectedRoute allowed={["OWNER", "MANAGER"]} headquartersOnly><DailyReportPage /></ProtectedRoute>} />
        <Route path="reports/products" element={<ProtectedRoute allowed={["OWNER", "MANAGER"]} headquartersOnly><ProductReportPage /></ProtectedRoute>} />
        <Route path="admin/products" element={<ProtectedRoute allowed={["OWNER", "MANAGER"]}><ProductsAdminPage /></ProtectedRoute>} />
        <Route path="admin/product-notes" element={<ProtectedRoute allowed={["OWNER", "MANAGER"]}><ProductNotesAdminPage /></ProtectedRoute>} />
        <Route path="admin/categories" element={<ProtectedRoute allowed={["OWNER", "MANAGER"]}><CategoriesAdminPage /></ProtectedRoute>} />
        <Route path="admin/settings" element={<ProtectedRoute allowed={["OWNER"]}><SettingsPage /></ProtectedRoute>} />
      </Route>
    </Routes>
  );
}
