import { AppShellSkeleton } from "@/components/ui/page-skeleton";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { hasPageAccess } from "@/config/roleAccess";
import { toast } from "sonner";
import { useEffect, useRef } from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { session, roles, loading } = useAuth();
  const location = useLocation();
  const toastShown = useRef(false);

  const hasAccess = roles.length === 0 ? true : hasPageAccess(roles, location.pathname);

  useEffect(() => {
    if (!loading && session && !hasAccess && !toastShown.current) {
      toastShown.current = true;
      toast.error("You don't have access to that page.");
    }
  }, [loading, session, hasAccess]);

  if (loading) {
    return (
      <AppShellSkeleton />
    );
  }

  if (!session) {
    const loginPath = location.pathname.startsWith("/lab-dashboard") ? "/lab-login" : "/login";
    return <Navigate to={loginPath} replace />;
  }

  // Lab-only users (lab_technician or lab_entry_clerk) should go to lab dashboard
  const labRoles = ["lab_manager", "lab_technician", "lab_entry_clerk"];
  const isLabOnly =
    roles.length > 0 && roles.every((r) => labRoles.includes(r));

  if (isLabOnly && location.pathname === "/dashboard") {
    return <Navigate to="/lab-dashboard" replace />;
  }

  if (!hasAccess) {
    return <Navigate to={isLabOnly ? "/lab-dashboard" : "/dashboard"} replace />;
  }

  return <>{children}</>;
}
