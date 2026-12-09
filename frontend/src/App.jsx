import { Suspense, lazy } from "react";
import { Route, Routes, Outlet } from "react-router-dom";
import { Loader2Icon } from "lucide-react";
import Home from "./pages/Home";
import Login from "./pages/Login";
import ProtectedRoute from "./components/Auth/ProtectedRoute";
import DashboardLayout from "./components/Dashboard/DashboardLayout";

const Dashboard = lazy(() => import("./pages/dashboard/Dashboard"));
const SchedulePost = lazy(() => import("./pages/dashboard/SchedulePost"));
const Analytics = lazy(() => import("./pages/dashboard/Analytics"));
const AIGenerator = lazy(() => import("./pages/dashboard/AIGenerator"));
const Account = lazy(() => import("./pages/dashboard/Account"));

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route 
            element={
              <Suspense 
                fallback={
                  <div className="h-full flex items-center justify-center p-12 text-slate-400">
                    <Loader2Icon className="size-8 animate-spin" />
                  </div>
                }
              >
                <Outlet />
              </Suspense>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="schedule" element={<SchedulePost />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="ai-generator" element={<AIGenerator />} />
            <Route path="account" element={<Account />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
