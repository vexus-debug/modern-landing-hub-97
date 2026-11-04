import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/auth/AuthShell";

export default function Login() {
  const navigate = useNavigate();

  const handleLogin = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.message;
    if (data.user) {
      const { data: rolesData } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
      const roles = (rolesData ?? []).map((r: any) => r.role);
      const labRoles = ["lab_technician", "lab_entry_clerk"];
      const isLabOnly = roles.length > 0 && roles.every((r: string) => labRoles.includes(r));
      navigate(isLabOnly ? "/lab-dashboard" : "/dashboard");
    }
    return null;
  };

  return <AuthShell portal="clinic" onSubmit={handleLogin} />;
}
