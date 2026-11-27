import { NavLink, Outlet } from "react-router-dom";

const tabs = [["/admin", "Overview", true], ["/admin/problems", "Problems"], ["/admin/contests", "Contests"], ["/admin/users", "Users"], ["/admin/submissions", "Submissions"], ["/admin/jobs", "Judge jobs"]];

export default function AdminLayout() {
  return (
    <div>
      <nav className="flex gap-1 border-b border-line mb-6">
        {tabs.map(([to, text, end]) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `px-3 py-2 text-sm -mb-px border-b-2 transition-colors ${isActive ? "border-accent text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}>{text}</NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
