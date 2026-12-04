import { lazy, Suspense, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import { ForgotPasswordPage } from "./pages/PasswordRecoveryPage";
import DashboardPage from "./pages/DashboardPage";
import RoomsPage from "./pages/RoomsPage";
import MyRoomPage from "./pages/MyRoomPage";
import TenantsPage from "./pages/TenantsPage";
import BillsPage from "./pages/BillsPage";
import PaymentsPage from "./pages/PaymentsPage";
import FinancePage from "./components/FinancePage";
import MaintenancePage from "./pages/MaintenancePage";
import AnnouncementsPage from "./pages/AnnouncementsPage";
import ProfilePage from "./pages/ProfilePage";
import PropertyPage from "./pages/PropertyPage";

const AvailableRoomsPage = lazy(() => import("./pages/AvailableRoomsPage"));
const LandlordApplicationsPage = lazy(() => import("./pages/LandlordApplicationsPage"));

// Sidebar + top bar wrapped around every signed-in page.
function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f5f8f7] lg:flex">
      <a href="#main-content" className="sr-only fixed left-4 top-4 z-50 rounded-lg bg-white px-4 py-2 font-semibold text-[#0b2545] shadow-lg focus:not-sr-only">Skip to content</a>
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onMenu={() => setMenuOpen(true)} />
        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1440px]"><Outlet /></div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<Navigate to="/forgot-password" replace />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/property" element={<ProtectedRoute roles={["landlord"]}><PropertyPage /></ProtectedRoute>} />
            <Route path="/rooms" element={<ProtectedRoute roles={["landlord"]}><RoomsPage /></ProtectedRoute>} />
            <Route path="/my-room" element={<ProtectedRoute roles={["tenant"]}><MyRoomPage /></ProtectedRoute>} />
            <Route path="/available-rooms" element={<ProtectedRoute roles={["tenant"]}><Suspense fallback={<p role="status">Loading rooms…</p>}><AvailableRoomsPage /></Suspense></ProtectedRoute>} />
            <Route path="/my-applications" element={<ProtectedRoute roles={["tenant"]}><Navigate to="/available-rooms?tab=applications" replace /></ProtectedRoute>} />
            <Route path="/applications" element={<ProtectedRoute roles={["landlord"]}><Suspense fallback={<p role="status">Loading applications…</p>}><LandlordApplicationsPage /></Suspense></ProtectedRoute>} />
            <Route path="/tenants" element={<ProtectedRoute roles={["landlord"]}><TenantsPage /></ProtectedRoute>} />
            <Route path="/bills" element={<BillsPage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/billing" element={<FinancePage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<p className="p-8">Page not found.</p>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
