import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { dayBefore, type DatedPrice } from "@/lib/ld-price-history";

export interface LdWorkTypePrice extends DatedPrice {
  id: string;
  notes: string | null;
}

const db = () => supabase.from("ld_work_type_prices" as any) as any;

export function useLdWorkTypePrices() {
  return useQuery({
    queryKey: ["ld-work-type-prices"],
    queryFn: async () => {
      const { data, error } = await db().select("*").order("effective_from", { ascending: false });
      if (error) throw error;
      return (data || []) as LdWorkTypePrice[];
    },
  });
}

/** Adds a new standard price from a date. Closes the earlier ongoing price the day before; old cases keep their saved fee. */
export function useAddLdWorkTypePrice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { work_type_id: string; base_price: number; allocation_price: number | null; effective_from: string; notes?: string }) => {
      const { data: open, error: e1 } = await db().select("id,effective_from")
        .eq("work_type_id", v.work_type_id).is("effective_to", null).lt("effective_from", v.effective_from);
      if (e1) throw e1;
      for (const r of open || []) {
        const { error } = await db().update({ effective_to: dayBefore(v.effective_from) }).eq("id", r.id);
        if (error) throw error;
      }
      const { data: later } = await db().select("effective_from").eq("work_type_id", v.work_type_id)
        .gt("effective_from", v.effective_from).order("effective_from").limit(1);
      const effective_to = later?.[0] ? dayBefore(later[0].effective_from) : null;
      const { error } = await db().insert({ ...v, effective_to });
      if (error) throw error;
      // Keep the service's headline price in step when the new price already applies.
      const today = new Date().toISOString().slice(0, 10);
      if (v.effective_from <= today && (!effective_to || effective_to >= today)) {
        await supabase.from("ld_work_types").update({ base_price: v.base_price, allocation_price: v.allocation_price } as any).eq("id", v.work_type_id);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ld-work-type-prices"] });
      qc.invalidateQueries({ queryKey: ["ld-work-types"] });
      toast.success("New price saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteLdWorkTypePrice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db().delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ld-work-type-prices"] }); toast.success("Price removed"); },
    onError: (e: Error) => toast.error(e.message),
  });
}
