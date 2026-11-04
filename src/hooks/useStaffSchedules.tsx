import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface StaffScheduleRow {
  id?: string;
  staff_id: string;
  day_of_week: number;
  is_working: boolean;
  shift_start: string;
  shift_end: string;
  break_start: string | null;
  break_end: string | null;
  chair: string | null;
}

export function useStaffSchedules(staffId?: string) {
  return useQuery({
    queryKey: ["staff_schedules", staffId ?? "all"],
    queryFn: async () => {
      let q = supabase.from("staff_schedules" as never).select("*");
      if (staffId) q = q.eq("staff_id", staffId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as StaffScheduleRow[];
    },
  });
}

export function useUpsertStaffSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: StaffScheduleRow) => {
      const { id: _id, ...rest } = row;
      const { error } = await supabase
        .from("staff_schedules" as never)
        .upsert(rest as never, { onConflict: "staff_id,day_of_week" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["staff_schedules"] }),
    onError: (e: Error) => toast({ title: "Couldn't save shift", description: e.message, variant: "destructive" }),
  });
}
