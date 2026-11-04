import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const db = supabase as any;
type Table = "insurance_claims" | "estimates" | "payment_plans";
const KEYS: Record<Table, string> = { insurance_claims: "claims", estimates: "estimates", payment_plans: "payment-plans" };

function useList<T>(table: Table) {
  return useQuery({
    queryKey: [KEYS[table]],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await db.from(table).select("*, patients(first_name, last_name), invoices(invoice_number)").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => ({
        ...r,
        patient_name: r.patients ? `${r.patients.first_name} ${r.patients.last_name}` : "Unknown",
        invoice_number: r.invoices?.invoice_number ?? null,
      })) as T[];
    },
  });
}

function useSave(table: Table) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...values }: Record<string, any>) => {
      const q = id ? db.from(table).update(values).eq("id", id) : db.from(table).insert(values);
      const { error } = await q;
      if (error) throw error;
    },
    onMutate: async ({ id, ...values }) => {
      if (!id) return;
      await qc.cancelQueries({ queryKey: [KEYS[table]] });
      const prev = qc.getQueryData<any[]>([KEYS[table]]);
      qc.setQueryData<any[]>([KEYS[table]], (old) => old?.map((r) => (r.id === id ? { ...r, ...values } : r)));
      return { prev };
    },
    onError: (e: any, _v, ctx: any) => {
      if (ctx?.prev) qc.setQueryData([KEYS[table]], ctx.prev);
      toast({ title: "Could not save", description: e.message, variant: "destructive" });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: [KEYS[table]] }),
  });
}

export interface ClaimRow { id: string; patient_id: string; invoice_id: string | null; insurer: string; policy_number: string; preauth_code: string; claimed_amount: number; approved_amount: number; status: string; submitted_at: string; notes: string | null; patient_name: string; invoice_number: string | null }
export interface EstimateRow { id: string; patient_id: string; items: { description: string; unit_price: number; quantity: number }[]; discount_type: "percent" | "fixed"; discount_value: number; total_amount: number; valid_until: string | null; status: string; invoice_id: string | null; notes: string | null; created_at: string; patient_name: string; invoice_number: string | null }
export interface PlanRow { id: string; patient_id: string; invoice_id: string | null; total_amount: number; deposit: number; installments: number; frequency: "weekly" | "biweekly" | "monthly"; paid_amount: number; start_date: string; status: string; patient_name: string; invoice_number: string | null }

export const useClaims = () => useList<ClaimRow>("insurance_claims");
export const useSaveClaim = () => useSave("insurance_claims");
export const useEstimates = () => useList<EstimateRow>("estimates");
export const useSaveEstimate = () => useSave("estimates");
export const usePaymentPlans = () => useList<PlanRow>("payment_plans");
export const useSavePaymentPlan = () => useSave("payment_plans");

/** Records an instalment: payment row + invoice paid amount + plan progress. */
export function useRecordInstallment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ plan, amount, method }: { plan: PlanRow; amount: number; method: string }) => {
      if (plan.invoice_id) {
        const { error: pe } = await db.from("payments").insert({ invoice_id: plan.invoice_id, amount, payment_method: method });
        if (pe) throw pe;
        const { data: inv } = await db.from("invoices").select("total_amount, amount_paid").eq("id", plan.invoice_id).single();
        if (inv) {
          const paid = Number(inv.amount_paid) + amount;
          await db.from("invoices").update({ amount_paid: paid, status: paid >= Number(inv.total_amount) ? "paid" : "partial" }).eq("id", plan.invoice_id);
        }
      }
      const newPaid = Number(plan.paid_amount) + amount;
      const done = Number(plan.deposit) + newPaid >= Number(plan.total_amount) - 0.01;
      const { error } = await db.from("payment_plans").update({ paid_amount: newPaid, status: done ? "completed" : "active" }).eq("id", plan.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Instalment recorded" });
      ["payment-plans", "invoices", "billing_stats"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
    onError: (e: any) => toast({ title: "Could not record", description: e.message, variant: "destructive" }),
  });
}
