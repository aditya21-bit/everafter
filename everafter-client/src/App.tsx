import { ReactNode, useEffect } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ArrowLeft, Flower2 } from "lucide-react";
import { useAuth } from "./auth";
import Toaster from "./components/Toaster";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Editor from "./pages/Editor";
import ForgotPassword from "./pages/ForgotPassword";
import Landing from "./pages/Landing";
import Public from "./pages/Public";
import VerifyEmail from "./pages/VerifyEmail";

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    // Only the landing page is for search engines; cards and private pages are not.
    document.querySelector('meta[name="robots"]')?.setAttribute("content", pathname === "/" ? "index,follow" : "noindex,nofollow");
  }, [pathname, hash]);
  return null;
}

function Private({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="grid min-h-[100svh] place-items-center bg-[#FFF9F5]" role="status">
      <div className="text-center"><Flower2 className="mx-auto animate-pulse text-[#722F37]" /><p className="mt-3 font-display text-2xl text-[#722F37]">A moment…</p></div>
    </div>
  );
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

function NotFound() {
  useEffect(() => { document.title = "Page not found · EverAfter"; }, []);
  return (
    <main className="grid min-h-[100svh] place-items-center bg-[#FFF9F5] px-6 text-center">
      <div>
        <p className="eyebrow text-[#b96a4b]">404</p>
        <h1 className="mt-3 text-6xl text-[#722F37]">This page floated away</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 opacity-60">The link may be old, or the page may have moved. The cards are still here though.</p>
        <Link to="/" className="btn mt-7"><ArrowLeft size={17} /> Back to EverAfter</Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
        <Route path="/cards/new" element={<Private><Editor /></Private>} />
        <Route path="/cards/:id/edit" element={<Private><Editor /></Private>} />
        <Route path="/card/:slug" element={<Public />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </>
  );
}
