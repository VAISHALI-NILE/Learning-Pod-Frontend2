import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./lib/auth";
import { ToastProvider } from "./components/ui/Toast";
import { AppShell } from "./components/layout/AppShell";
import { RequireAuth, RequireGuest } from "./components/layout/Guards";
import { Spinner } from "./components/ui/primitives";
import { Login, Signup, ForgotPassword, ResetPassword } from "./pages/Auth";
import Landing from "./pages/Landing";

// Route-level code splitting for the signed-in app.
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Discover = lazy(() => import("./pages/Discover"));
const CreatePod = lazy(() => import("./pages/CreatePod"));
const PodDetail = lazy(() => import("./pages/PodDetail"));
const JoinByCode = lazy(() => import("./pages/JoinByCode"));
const Schedule = lazy(() => import("./pages/Schedule"));
const People = lazy(() => import("./pages/People"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Notifications = lazy(() => import("./pages/Notifications"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      refetchOnWindowFocus: true,
      retry: (count, err) => err?.status >= 500 || err?.status === 0 ? count < 2 : false,
    },
  },
});

const Loading = () => <div className="fullpage" style={{ minHeight: "50vh" }}><Spinner /></div>;

export function AppRoutes() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<RequireGuest />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/sign-up" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<RequireAuth />}>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/explore" element={<Discover />} />
            <Route path="/pods/new" element={<CreatePod />} />
            <Route path="/pods/:id" element={<PodDetail />} />
            <Route path="/join/:code" element={<JoinByCode />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/people" element={<People />} />
            <Route path="/u/:id" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
