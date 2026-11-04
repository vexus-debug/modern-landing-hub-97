import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/** Workstation events are stored in the case history as JSON, one row per event. */
export type WorkEventKind = "labor" | "qc_inspection" | "cam_scan" | "cam_milling" | "cam_sintering" | "cam_printing";

export interface WorkEvent { id: string; lab_case_id: string; field_changed: WorkEventKind; created_at: string; changed_by_name: string | null; data: any }

export function useWorkEvents(kinds: WorkEventKind[], limit = 500) {
  return useQuery({
    queryKey: ["ld-work-events", kinds.join(","), limit],
    queryFn: async () => {
      const { data, error } = await supabase.from("ld_case_history")
        .select("id, lab_case_id, field_changed, new_value, created_at, changed_by_name")
        .in("field_changed", kinds).order("created_at", { ascending: false }).limit(limit);
      if (error) throw error;
      return (data ?? []).map((r: any) => {
        let d: any = {}; try { d = JSON.parse(r.new_value || "{}"); } catch { d = { note: r.new_value }; }
        return { ...r, data: d } as WorkEvent;
      });
    },
  });
}

export function useLogWorkEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rows: { caseId: string; kind: WorkEventKind; data: any; by?: string | null; byName?: string }[]) => {
      const { error } = await supabase.from("ld_case_history").insert(rows.map((r) => ({
        lab_case_id: r.caseId, field_changed: r.kind, old_value: "", new_value: JSON.stringify(r.data),
        changed_by: r.by || null, changed_by_name: r.byName || "",
      })) as any);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ld-work-events"] }); qc.invalidateQueries({ queryKey: ["ld-case-history"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
}
