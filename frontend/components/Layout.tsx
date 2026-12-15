import { NavLink, Outlet } from "react-router-dom";
import { CalendarDays, BarChart3, LogOut, Repeat, Users } from "lucide-react";
import { useAuth } from "../auth";

export default function Layout() {
  const { user, logout } = useAuth();
  const isManager = user?.role === "manager";
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><CalendarDays size={22} /> ShiftPlanner</div>
        <nav>
          <NavLink to="/" end><CalendarDays size={16} /> Roster</NavLink>
          <NavLink to="/swaps"><Repeat size={16} /> Swaps</NavLink>
          {isManager && <NavLink to="/employees"><Users size={16} /> Employees</NavLink>}
          {isManager && <NavLink to="/reports"><BarChart3 size={16} /> Reports</NavLink>}
        </nav>
        <div className="who">
          <span>{user?.name} <em className="pill">{user?.role}</em></span>
          <button className="btn ghost" onClick={logout}><LogOut size={16} /> Logout</button>
        </div>
      </header>
      <main className="content"><Outlet /></main>
    </div>
  );
}
