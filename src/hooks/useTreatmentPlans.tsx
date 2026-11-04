import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface NewPlanProcedure {
  procedure_name: string;
  estimated_cost: number;
  tooth_number?: number | null;
}

export interface NewTreatmentPlan {
  patient_id: string;
  name: string;
  start_date?: string;
  estimated_end?: string | null;
  procedures: NewPlanProcedure[];
}

export function useCreateTreatmentPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ procedures, ...plan }: NewTreatmentPlan) => {
      const total_cost = procedures.reduce((s, p) => s + (Number(p.estimated_cost) || 0), 0);
      const { data: created, error } = await supabase
        .from("treatment_plans")
        .insert({ ...plan, estimated_end: plan.estimated_end || null, total_cost, status: "draft" })
        .select()
        .single();
      if (error) throw error;
      if (procedures.length) {
        const { error: procErr } = await supabase
          .from("treatment_plan_procedures")
          .insert(procedures.map((p) => ({ ...p, plan_id: created.id, status: "pending" })));
        if (procErr) {
          // Roll back the empty plan so staff don't see a half-saved plan.
          await supabase.from("treatment_plans").delete().eq("id", created.id);
          throw procErr;
        }
      }
      return created;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["patient-treatment-plans", vars.patient_id] });
      qc.invalidateQueries({ queryKey: ["treatment-plans-all"] });
      toast({ title: "Treatment plan created" });
    },
    onError: (e: Error) => toast({ title: "Could not create plan", description: e.message, variant: "destructive" }),
  });
}

export function useAllTreatmentPlans() {
  return useQuery({
    queryKey: ["treatment-plans-all"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("treatment_plans")
        .select("*, patients(first_name, last_name, phone), treatment_plan_procedures(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
}

function invalidatePlans(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["treatment-plans-all"] });
  qc.invalidateQueries({ queryKey: ["patient-treatment-plans"] });
}

export function useUpdateTreatmentPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Record<string, unknown>) => {
      const { error } = await supabase.from("treatment_plans").update(updates as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => invalidatePlans(qc),
    onError: (e: Error) => toast({ title: "Could not update plan", description: e.message, variant: "destructive" }),
  });
}

export function useUpdatePlanProcedure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Record<string, unknown>) => {
      const { error } = await supabase.from("treatment_plan_procedures").update(updates as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => invalidatePlans(qc),
    onError: (e: Error) => toast({ title: "Could not update procedure", description: e.message, variant: "destructive" }),
  });
}

export function useAddPlanProcedure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: { plan_id: string; procedure_name: string; estimated_cost: number; tooth_number?: number | null; surfaces?: string[]; phase?: number }) => {
      const { error } = await supabase.from("treatment_plan_procedures").insert({ ...p, status: "pending" });
      if (error) throw error;
    },
    onSuccess: () => { invalidatePlans(qc); toast({ title: "Added to treatment plan" }); },
    onError: (e: Error) => toast({ title: "Could not add procedure", description: e.message, variant: "destructive" }),
  });
}
