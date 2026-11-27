import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import { RequireAuth } from "./components/Guards";
import { Loading } from "./components/ui/States";
import Landing from "./pages/Landing";
import AuthPage from "./pages/AuthPage";
import Problems from "./pages/Problems";
import Submissions from "./pages/Submissions";
import Leaderboard from "./pages/Leaderboard";
import Profile from "./pages/Profile";
import { ContestDetail, ContestList } from "./pages/Contests";
import AdminLayout from "./pages/admin/AdminLayout";
import ProblemList from "./pages/admin/ProblemList";
import ProblemForm from "./pages/admin/ProblemForm";
import { AdminContests, AllSubmissions, Jobs, Users } from "./pages/admin/Tables";

// Charts and the Monaco editor are heavy, so they load only when their pages are opened.
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Workspace = lazy(() => import("./pages/Workspace"));
const Overview = lazy(() => import("./pages/admin/Overview"));

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
    <Routes>
      <Route path="/problems/:slug" element={<Workspace />} />
      <Route element={<AppLayout />}>
        <Route index element={<Landing />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/problems" element={<Problems />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/contests" element={<ContestList />} />
        <Route path="/contests/:id" element={<ContestDetail />} />

        <Route element={<RequireAuth />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/submissions" element={<Submissions />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route element={<RequireAuth admin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Overview />} />
            <Route path="problems" element={<ProblemList />} />
            <Route path="problems/new" element={<ProblemForm />} />
            <Route path="problems/:id" element={<ProblemForm />} />
            <Route path="contests" element={<AdminContests />} />
            <Route path="users" element={<Users />} />
            <Route path="submissions" element={<AllSubmissions />} />
            <Route path="jobs" element={<Jobs />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </Suspense>
  );
}
