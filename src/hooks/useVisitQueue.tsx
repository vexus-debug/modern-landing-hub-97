import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { applyAction, type VisitAction } from "@/lib/visit-flow";

export interface VisitRow {
  id: string;
  patient_id: string;
  staff_id: string;
  appointment_date: string;
  appointment_time: string;
  chair: string | null;
  status: string;
  is_walk_in: boolean;
  notes: string | null;
  priority: string;
  visit_reason: string | null;
  checked_in_at: string | null;
  called_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  patients: { first_name: string; last_name: string; phone: string | null } | null;
  staff: { full_name: string } | null;
  treatments: { name: string } | null;
}

const SELECT = "*, patients(first_name, last_name, phone), staff(full_name), treatments(name)";

/** Today's visits, kept live via realtime + a light poll so wait timers stay honest. */
export function useTodayVisits() {
  const qc = useQueryClient();
  const today = format(new Date(), "yyyy-MM-dd");

  useEffect(() => {
    const channel = supabase
      .channel(`visits-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" }, () => {
        qc.invalidateQueries({ queryKey: ["visits", today] });
        qc.invalidateQueries({ queryKey: ["appointments"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc, today]);

  return useQuery({
    queryKey: ["visits", today],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select(SELECT)
        .eq("appointment_date", today)
        .order("appointment_time");
      if (error) throw error;
      return (data ?? []) as unknown as VisitRow[];
    },
  });
}

const ACTION_TOAST: Record<VisitAction, string> = {
  confirm: "Appointment confirmed",
  check_in: "Patient checked in",
  call: "Patient called",
  start: "Visit started",
  complete: "Visit completed",
  no_show: "Marked as no-show",
  cancel: "Appointment cancelled",
};

export function useVisitAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action, extra }: { id: string; action: VisitAction; extra?: Record<string, unknown> }) => {
      const patch = { ...applyAction(action), ...(extra ?? {}) };
      const { error } = await supabase.from("appointments").update(patch as never).eq("id", id);
      if (error) throw error;
      return action;
    },
    onSuccess: (action) => {
      qc.invalidateQueries({ queryKey: ["visits"] });
      qc.invalidateQueries({ queryKey: ["appointments"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast({ title: ACTION_TOAST[action] });
    },
    onError: (e: Error) => toast({ title: "Couldn't update", description: e.message, variant: "destructive" }),
  });
}

/** Short chime so the front desk hears that a patient was called. */
export function playCallChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 660].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq;
      o.connect(g);
      g.connect(ctx.destination);
      const t = ctx.currentTime + i * 0.25;
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.start(t);
      o.stop(t + 0.25);
    });
  } catch {
    /* audio not available */
  }
}
