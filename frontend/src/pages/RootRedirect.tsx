import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Spinner } from "@/components/ui/states";
import LandingPage from "./LandingPage";

export default function RootRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!user) return <LandingPage />;

  if (user.role === "STUDENT") return <Navigate to="/student" replace />;
  if (user.role === "TEACHER") return <Navigate to="/teacher" replace />;
  if (user.role === "ADMIN") return <Navigate to="/admin" replace />;

  return <Navigate to="/login" replace />;
}
