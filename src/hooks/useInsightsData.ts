import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** One parallel fetch (no waterfalls) of everything the Insights pages need, from a start date. */
export function useInsightsData(since: string) {
  return useQuery({
    queryKey: ["insights", since],
    staleTime: 60_000,
    queryFn: async () => {
      const [appts, invoices, expenses, patients, staff, logs] = await Promise.all([
        supabase.from("appointments").select("appointment_date, appointment_time, chair, status, staff_id, treatment_id").gte("appointment_date", since).limit(5000),
        supabase.from("invoices").select("invoice_date, total_amount, amount_paid").gte("invoice_date", since).limit(5000),
        supabase.from("expenses").select("expense_date, amount, category").gte("expense_date", since).limit(5000),
        supabase.from("patients").select("referral_source").limit(10000),
        supabase.from("staff").select("id, full_name, role"),
        supabase.from("inventory_logs").select("inventory_id, change_type, quantity_change, created_at").gte("created_at", since).limit(5000),
      ]);
      for (const r of [appts, invoices, expenses, patients, staff, logs]) if (r.error) throw r.error;
      return {
        appts: appts.data ?? [], invoices: invoices.data ?? [], expenses: expenses.data ?? [],
        patients: patients.data ?? [], staff: staff.data ?? [], logs: logs.data ?? [],
      };
    },
  });
}
