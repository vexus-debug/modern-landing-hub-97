import { useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { StageKey, getStage, statusForStage, stageLabel } from "@/lib/ld-production";

function invalidate(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["ld-cases"] });
  qc.invalidateQueries({ queryKey: ["ld-case-history"] });
  qc.invalidateQueries({ queryKey: ["ld-dashboard-stats"] });
}

async function logHistory(caseId: string, field: string, oldV: string, newV: string, by?: string | null, byName?: string) {
  await supabase.from("ld_case_history").insert({
    lab_case_id: caseId, field_changed: field, old_value: oldV, new_value: newV,
    changed_by: by || null, changed_by_name: byName || "",
  } as any);
}

export interface MoveArgs {
  c: any;
  to: StageKey;
  override?: string;
  by?: string | null;
  byName?: string;
}

export async function moveCaseStage({ c, to, override, by, byName }: MoveArgs) {
  const from = getStage(c);
  const status = statusForStage(to, c.status);
  const patch: Record<string, unknown> = { production_stage: to, status };
  const today = new Date().toISOString().slice(0, 10);
  if (status === "in-progress" && !c.started_date) patch.started_date = today;
  if (status === "ready" && !c.completed_date) patch.completed_date = today;
  if (status === "delivered" && !c.delivered_date) patch.delivered_date = today;
  const { error } = await supabase.from("ld_cases").update(patch as any).eq("id", c.id);
  if (error) throw error;
  await logHistory(c.id, "stage", stageLabel(from), stageLabel(to) + (override ? ` (override: ${override.trim()})` : ""), by, byName);
  if (status !== c.status) await logHistory(c.id, "status", c.status, status, by, byName);
}

export function useMoveStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: MoveArgs | MoveArgs[]) => {
      const list = Array.isArray(args) ? args : [args];
      for (const a of list) await moveCaseStage(a);
      return list.length;
    },
    onSuccess: (n) => { invalidate(qc); toast.success(n > 1 ? `${n} cases moved` : "Stage updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useHoldCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ c, hold, reason, notes, by, byName }: { c: any; hold: boolean; reason?: string; notes?: string; by?: string | null; byName?: string }) => {
      const from = getStage(c);
      const patch = hold
        ? { production_stage: "on_hold", stage_before_hold: from, hold_reason: reason, hold_notes: notes || null, held_at: new Date().toISOString() }
        : { production_stage: c.stage_before_hold || "received", stage_before_hold: null, hold_reason: null, hold_notes: null, held_at: null };
      const { error } = await supabase.from("ld_cases").update(patch as any).eq("id", c.id);
      if (error) throw error;
      await logHistory(c.id, "hold", hold ? "" : c.hold_reason || "", hold ? `On hold: ${reason}${notes ? ` — ${notes}` : ""}` : "Hold released", by, byName);
    },
    onSuccess: (_d, v) => { invalidate(qc); toast.success(v.hold ? "Case put on hold" : "Hold released"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useRemakeCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ c, fault, notes, free, by, byName }: { c: any; fault: string; notes: string; free: boolean; by?: string | null; byName?: string }) => {
      const child = {
        client_id: c.client_id, patient_name: c.patient_name, work_type_id: c.work_type_id, work_type_name: c.work_type_name,
        assigned_technician_id: c.assigned_technician_id, tooth_number: c.tooth_number, shade: c.shade,
        instructions: c.instructions, job_description: c.job_description, is_urgent: c.is_urgent,
        lab_fee: free ? 0 : c.lab_fee, remark: "Remake", repeat_of_case_id: c.id,
        original_technician_id: c.original_technician_id ?? c.assigned_technician_id,
        teeth: c.teeth ?? [], shade_map: c.shade_map ?? {}, material: c.material, doctor_name: c.doctor_name,
        remake_fault: fault, remake_notes: notes || null, production_stage: "received", status: "pending", created_by: by || null,
      };
      const { data, error } = await supabase.from("ld_cases").insert([child as any]).select("id, case_number").single();
      if (error) throw error;
      const { error: e2 } = await supabase.from("ld_cases").update({ production_stage: "remake_spawned", remake_fault: fault, remake_notes: notes || null } as any).eq("id", c.id);
      if (e2) throw e2;
      await logHistory(c.id, "remake", "", `Remake ${(data as any)?.case_number ?? ""} created (${fault}${free ? ", free" : ""})`, by, byName);
      return data as any;
    },
    onSuccess: (d) => { invalidate(qc); toast.success(`Remake ${d?.case_number ?? ""} created`); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateCaseFields() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...values }: { id: string } & Record<string, unknown>) => {
      const { error } = await supabase.from("ld_cases").update(values as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { invalidate(qc); toast.success("Saved"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Keyboard-wedge barcode scanner: fast keystrokes ending with Enter, ignored inside inputs. */
export function useBarcodeScanner(onScan: (code: string) => void) {
  const buf = useRef(""); const last = useRef(0); const cb = useRef(onScan);
  cb.current = onScan;
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const now = Date.now();
      if (now - last.current > 60) buf.current = "";
      last.current = now;
      if (e.key === "Enter") { if (buf.current.length >= 3) cb.current(buf.current); buf.current = ""; return; }
      if (e.key.length === 1) buf.current += e.key;
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
}

export function beep() {
  try {
    const ctx = new AudioContext(); const o = ctx.createOscillator(); o.frequency.value = 880;
    o.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.12);
  } catch { /* audio unavailable */ }
}
