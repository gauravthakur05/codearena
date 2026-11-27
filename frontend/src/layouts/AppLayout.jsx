import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";

const links = [
  ["/dashboard", "Dashboard"],
  ["/problems", "Problems"],
  ["/contests", "Contests"],
  ["/leaderboard", "Leaderboard"],
  ["/submissions", "Submissions"],
];

const navClass = ({ isActive }) =>
  `px-3 py-1.5 text-sm transition-colors ${isActive ? "text-ink bg-raised" : "text-ink-soft hover:text-ink"}`;

export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="h-14 shrink-0 border-b border-line bg-panel flex items-center px-6 gap-8">
        <Link to={user ? "/dashboard" : "/"} className="font-semibold tracking-tight">CodeArena</Link>
        <nav className="flex gap-1">
          {links.map(([to, text]) => <NavLink key={to} to={to} className={navClass}>{text}</NavLink>)}
          {user?.role === "ADMIN" && <NavLink to="/admin" className={navClass}>Admin</NavLink>}
        </nav>
        <div className="ml-auto flex items-center gap-4 text-sm">
          {user ? (
            <>
              <Link to="/profile" className="text-ink-soft hover:text-ink">{user.username}</Link>
              <button onClick={logout} className="text-ink-soft hover:text-ink">Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="text-ink-soft hover:text-ink">Log in</NavLink>
              <Link to="/register" className="bg-accent text-bg px-3 py-1.5 font-medium hover:bg-ink transition-colors">Sign up</Link>
            </>
          )}
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
