import { useQuery } from "@tanstack/react-query";
import { addDays, format, subDays } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/** Staff record id for the signed-in user, used to filter "my" patients. */
export function useMyStaffId() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-staff-id", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase.from("staff").select("id").eq("user_id", user!.id).maybeSingle();
      return data?.id ?? null;
    },
  });
}

export function useUnpaidInvoices(enabled: boolean) {
  return useQuery({
    queryKey: ["overview-unpaid-invoices"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("id, invoice_date, total_amount, amount_paid, status, patient_id")
        .neq("status", "paid")
        .neq("status", "cancelled")
        .limit(1000);
      if (error) throw error;
      const today = format(new Date(), "yyyy-MM-dd");
      const old = format(subDays(new Date(), 30), "yyyy-MM-dd");
      let todayDue = 0, todayCount = 0, aged = 0, total = 0;
      for (const r of data ?? []) {
        const bal = Math.max(0, Number(r.total_amount ?? 0) - Number(r.amount_paid ?? 0));
        if (bal <= 0) continue;
        total += bal;
        if (r.invoice_date === today) { todayDue += bal; todayCount++; }
        if (r.invoice_date && r.invoice_date < old) aged += bal;
      }
      return { todayDue, todayCount, aged, total };
    },
  });
}

export function useTodayCollections(enabled: boolean) {
  return useQuery({
    queryKey: ["overview-today-collections"],
    enabled,
    queryFn: async () => {
      const start = format(new Date(), "yyyy-MM-dd");
      const { data, error } = await supabase.from("payments").select("amount, created_at").gte("created_at", start);
      if (error) throw error;
      return (data ?? []).reduce((s, p) => s + Number(p.amount ?? 0), 0);
    },
  });
}

export function useLabCasesDueSoon(enabled: boolean) {
  return useQuery({
    queryKey: ["overview-lab-due"],
    enabled,
    queryFn: async () => {
      const soon = format(addDays(new Date(), 2), "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("lab_cases")
        .select("id, case_number, due_date, status, is_urgent, dentist_id, work_type, delivered_date")
        .lte("due_date", soon)
        .is("delivered_date", null)
        .order("due_date")
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Allergies and clinical alerts for a set of patients (today's roster). */
export function usePatientAlerts(patientIds: string[]) {
  const key = [...patientIds].sort().join(",");
  return useQuery({
    queryKey: ["overview-patient-alerts", key],
    enabled: patientIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("id, allergies, clinical_alerts")
        .in("id", patientIds);
      if (error) throw error;
      const map: Record<string, string[]> = {};
      for (const p of data ?? []) {
        const list: string[] = [];
        const a = (p as any).allergies;
        if (typeof a === "string" && a.trim() && !/^(none|nil|n\/a|no)$/i.test(a.trim())) list.push(`Allergy: ${a.trim()}`);
        const c = (p as any).clinical_alerts;
        if (Array.isArray(c)) list.push(...c.filter(Boolean).map(String));
        else if (typeof c === "string" && c.trim()) list.push(c.trim());
        if (list.length) map[p.id] = list;
      }
      return map;
    },
  });
}
