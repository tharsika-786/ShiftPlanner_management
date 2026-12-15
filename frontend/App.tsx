import { Navigate, Route, Routes } from "react-router-dom";
import { ReactNode } from "react";
import { useAuth } from "./auth";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import RosterPage from "./pages/RosterPage";
import SwapsPage from "./pages/SwapsPage";
import EmployeesPage from "./pages/EmployeesPage";
import ReportsPage from "./pages/ReportsPage";

function Protected({ children, manager }: { children: ReactNode; manager?: boolean }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (manager && user.role !== "manager") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/" element={<RosterPage />} />
        <Route path="/swaps" element={<SwapsPage />} />
        <Route path="/employees" element={<Protected manager><EmployeesPage /></Protected>} />
        <Route path="/reports" element={<Protected manager><ReportsPage /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
