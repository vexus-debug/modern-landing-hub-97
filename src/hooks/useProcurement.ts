import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type Supplier = Tables<"suppliers">;
export type PurchaseOrder = Tables<"purchase_orders">;
export type InventoryLog = Tables<"inventory_logs">;
export type MaterialRecipe = Tables<"treatment_material_recipes">;
export type POItem = { inventory_id: string; name: string; qty: number; unit_cost: number };

const STALE = 60_000;

/* ---------- Image upload (private bucket; long-lived signed URL stored on the item) ---------- */
export async function uploadInventoryImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file");
  if (file.size > 5 * 1024 * 1024) throw new Error("Image must be under 5MB");
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${crypto.randomUUID()}_${Date.now()}.${ext}`;
  const bucket = supabase.storage.from("inventory-images");
  const { error } = await bucket.upload(path, file);
  if (error) throw error;
  const { data, error: e2 } = await bucket.createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (e2) throw e2;
  return data.signedUrl;
}

/* ---------- Suppliers ---------- */
export function useSuppliers() {
  return useQuery({
    queryKey: ["suppliers"],
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase.from("suppliers").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...s }: TablesInsert<"suppliers"> & { id?: string }) => {
      const q = id ? supabase.from("suppliers").update(s).eq("id", id) : supabase.from("suppliers").insert(s);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["suppliers"] }),
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("suppliers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["suppliers"] }),
  });
}

/* ---------- Stock activity log ---------- */
export function useInventoryLogs() {
  return useQuery({
    queryKey: ["inventory_logs"],
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_logs").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });
}

/** Change stock on hand and write an audit entry. delta may be negative. */
export async function adjustStock(opts: {
  inventoryId: string; delta: number; changeType: "restock" | "use" | "waste" | "adjustment";
  reason?: string; patientId?: string | null;
}) {
  const { error } = await (supabase.rpc as any)("adjust_stock", {
    _inventory_id: opts.inventoryId, _delta: opts.delta, _change_type: opts.changeType,
    _reason: opts.reason || null, _patient_id: opts.patientId || null,
  });
  if (error) throw error;
}

export function useAdjustStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adjustStock,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory"] });
      qc.invalidateQueries({ queryKey: ["inventory_logs"] });
    },
  });
}

/* ---------- Purchase orders ---------- */
export function usePurchaseOrders() {
  return useQuery({
    queryKey: ["purchase_orders"],
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase.from("purchase_orders").select("*").order("order_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useSavePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...po }: TablesInsert<"purchase_orders"> & { id?: string }) => {
      const q = id ? supabase.from("purchase_orders").update(po).eq("id", id) : supabase.from("purchase_orders").insert(po);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["purchase_orders"] }),
  });
}

/** Mark PO received: add each line's received qty to stock and log restocks. */
export function useReceivePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ po, received }: { po: PurchaseOrder; received: Record<string, number> }) => {
      const { error } = await (supabase.rpc as any)("receive_purchase_order", { _po_id: po.id, _received: received });
      if (error) throw error;
    },
    onSuccess: () => {
      ["purchase_orders", "inventory", "inventory_logs"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
  });
}

/* ---------- Treatment material recipes ---------- */
export function useMaterialRecipes() {
  return useQuery({
    queryKey: ["treatment_material_recipes"],
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase.from("treatment_material_recipes").select("*").order("treatment_name");
      if (error) throw error;
      return data;
    },
  });
}

export function useAddRecipeLine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (r: TablesInsert<"treatment_material_recipes">) => {
      const { error } = await supabase.from("treatment_material_recipes").insert(r);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["treatment_material_recipes"] }),
  });
}

export function useDeleteRecipeLine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("treatment_material_recipes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["treatment_material_recipes"] }),
  });
}

export async function deductRecipeMaterials(treatmentName: string, patientId?: string | null): Promise<number> {
  const { data, error } = await (supabase.rpc as any)("deduct_recipe_materials", { _treatment_name: treatmentName, _patient_id: patientId || null });
  if (error) throw error;
  return Number(data ?? 0);
}

/* ---------- Pure helpers (tested) ---------- */
export function stockStatus(item: { quantity: number; min_stock: number; expiry_date?: string | null }, today = new Date()) {
  if (item.expiry_date && new Date(item.expiry_date) < new Date(today.toDateString())) return "expired" as const;
  if (item.quantity <= item.min_stock) return "low" as const;
  return "ok" as const;
}

export function recipeCost(lines: { inventory_id: string; quantity_required: number }[], costById: Record<string, number>) {
  return lines.reduce((sum, l) => sum + Number(l.quantity_required) * (costById[l.inventory_id] ?? 0), 0);
}
