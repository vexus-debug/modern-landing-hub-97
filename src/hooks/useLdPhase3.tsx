import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/** Small CRUD factory for Phase 3 lab tables. */
function makeTable<T>(table: string, order: string, ascending = true) {
  const key = [table];
  const useList = () =>
    useQuery({
      queryKey: key,
      queryFn: async () => {
        const { data, error } = await supabase.from(table as any).select("*").order(order, { ascending });
        if (error) throw error;
        return (data ?? []) as unknown as T[];
      },
    });
  const useSave = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async ({ id, ...values }: Partial<T> & { id?: string }) => {
        const q = id
          ? supabase.from(table as any).update(values as any).eq("id", id)
          : supabase.from(table as any).insert(values as any);
        const { error } = await q;
        if (error) throw error;
      },
      onSuccess: () => qc.invalidateQueries({ queryKey: key }),
      onError: (e: any) => toast.error(e.message),
    });
  };
  const useRemove = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async (id: string) => {
        const { error } = await supabase.from(table as any).delete().eq("id", id);
        if (error) throw error;
      },
      onSuccess: () => qc.invalidateQueries({ queryKey: key }),
      onError: (e: any) => toast.error(e.message),
    });
  };
  return { useList, useSave, useRemove };
}

export interface LdAddon { id: string; name: string; kind: string; amount: number; is_percent: boolean; is_active: boolean; notes: string | null }
export interface LdMaterialLot { id: string; inventory_id: string | null; lot_number: string; ce_iso_mark: string | null; expiry_date: string | null; quantity: number; recalled: boolean; specs: Record<string, any>; notes: string | null }
export interface LdPickup { id: string; client_id: string | null; pickup_date: string; pickup_time: string | null; pickup_type: string; status: string; urgency: string; tray_count: number; cast_count: number; estimated_cases: number | null; driver_name: string | null; driver_phone: string | null; notes: string | null; completed_at: string | null }
export interface LdExternalBill { id: string; external_lab_id: string; amount: number; bill_date: string; due_date: string | null; reference: string | null; notes: string | null }
export interface LdExternalPayment { id: string; external_lab_id: string; amount: number; payment_date: string; notes: string | null; units: number; unit_type: string; case_id: string | null }
export interface LdInventoryRow { id: string; name: string; category: string; material_kind: string; quantity: number; unit: string; min_stock: number; supplier: string | null; notes: string | null }

export const addons = makeTable<LdAddon>("ld_addons", "name");
export const materialLots = makeTable<LdMaterialLot>("ld_material_lots", "expiry_date");
export const pickups = makeTable<LdPickup>("ld_pickup_schedules", "pickup_date", false);
export const externalBills = makeTable<LdExternalBill>("ld_external_lab_bills", "bill_date", false);
export const externalPayments = makeTable<LdExternalPayment>("ld_external_lab_payments", "payment_date", false);
export const inventoryRows = makeTable<LdInventoryRow>("ld_inventory", "name");
