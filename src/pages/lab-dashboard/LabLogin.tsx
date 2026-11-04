import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/auth/AuthShell";

export default function LabLogin() {
  const navigate = useNavigate();

  const handleLogin = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.message;
    if (data.user) {
      const { data: rolesData } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
      const roles = (rolesData ?? []).map((r: any) => r.role);
      const hasLabAccess = ["lab_manager", "lab_technician", "lab_entry_clerk", "admin"].some((r) => roles.includes(r));
      if (!hasLabAccess) {
        await supabase.auth.signOut();
        return "You don't have lab access. Ask your administrator for a lab account.";
      }
      navigate("/lab-dashboard");
    }
    return null;
  };

  return <AuthShell portal="lab" onSubmit={handleLogin} />;
}
