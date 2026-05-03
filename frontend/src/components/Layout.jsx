import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-blue-600 text-white shadow" : "text-slate-700 hover:bg-slate-100"
  }`;

const Layout = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/dashboard" className="text-lg font-bold tracking-tight text-blue-700">
            Team Task Manager
          </Link>
          <div className="flex items-center gap-3">
            <div className="hidden rounded-lg border bg-slate-50 px-3 py-2 text-sm text-slate-600 md:block">
              {user?.name} <span className="font-semibold text-slate-800">({user?.role})</span>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white transition hover:bg-slate-700"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-4 md:grid-cols-[230px_1fr]">
        <aside className="h-fit rounded-xl border bg-white p-3 shadow-sm">
          <nav className="flex flex-col gap-2">
            <NavLink to="/dashboard" className={navClass}>Dashboard</NavLink>
            <NavLink to="/projects" className={navClass}>Projects</NavLink>
            <NavLink to="/tasks" className={navClass}>Task Board</NavLink>
            {isAdmin && <NavLink to="/users" className={navClass}>Users</NavLink>}
            {isAdmin && (
              <div className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                Admin controls enabled
              </div>
            )}
          </nav>
        </aside>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
