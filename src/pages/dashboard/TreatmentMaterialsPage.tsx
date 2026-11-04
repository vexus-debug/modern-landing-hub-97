import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, FlaskConical } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { InventoryThumb } from "@/components/dashboard/InventoryImage";
import { toast } from "@/hooks/use-toast";
import { useInventory } from "@/hooks/useInventory";
import { useTreatments } from "@/hooks/useTreatments";
import { useMaterialRecipes, useAddRecipeLine, useDeleteRecipeLine, recipeCost } from "@/hooks/useProcurement";

const naira = (n: number) => `₦${Math.round(n).toLocaleString()}`;

export default function TreatmentMaterialsPage() {
  const { data: recipes = [] } = useMaterialRecipes();
  const { data: inventory = [] } = useInventory();
  const { data: treatments = [] } = useTreatments();
  const add = useAddRecipeLine();
  const del = useDeleteRecipeLine();
  const [treatment, setTreatment] = useState("");
  const [itemId, setItemId] = useState("");
  const [qty, setQty] = useState("1");

  const byId = useMemo(() => Object.fromEntries(inventory.map((i) => [i.id, i])), [inventory]);
  const costById = useMemo(() => Object.fromEntries(inventory.map((i) => [i.id, Number(i.unit_cost || 0)])), [inventory]);
  const groups = useMemo(() => {
    const m = new Map<string, typeof recipes>();
    recipes.forEach((r) => m.set(r.treatment_name, [...(m.get(r.treatment_name) ?? []), r]));
    return [...m.entries()];
  }, [recipes]);
  const priceOf = (name: string) => Number(treatments.find((t) => t.name === name)?.price ?? 0);

  const submit = async () => {
    if (!treatment || !itemId || !(parseFloat(qty) > 0)) return toast({ title: "Choose treatment, material and quantity", variant: "destructive" });
    try {
      await add.mutateAsync({ treatment_name: treatment, inventory_id: itemId, quantity_required: parseFloat(qty) });
      setItemId(""); setQty("1");
    } catch (e) { toast({ title: "Error", description: (e as Error).message, variant: "destructive" }); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Treatment Materials" description="Which materials each treatment uses, and what they cost" />

      <Card>
        <CardHeader><CardTitle className="text-base">Add a material to a treatment</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-[1fr_1fr_100px_auto] items-end">
          <div className="space-y-1"><Label className="text-xs">Treatment</Label>
            <Select value={treatment} onValueChange={setTreatment}>
              <SelectTrigger><SelectValue placeholder="Choose treatment" /></SelectTrigger>
              <SelectContent>{treatments.map((t) => <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1"><Label className="text-xs">Material</Label>
            <Select value={itemId} onValueChange={setItemId}>
              <SelectTrigger><SelectValue placeholder="Choose stock item" /></SelectTrigger>
              <SelectContent>{inventory.map((i) => <SelectItem key={i.id} value={i.id}>{i.name} ({i.unit})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1"><Label className="text-xs">Qty</Label><Input type="number" min={0} step="0.1" value={qty} onChange={(e) => setQty(e.target.value)} /></div>
          <Button className="h-10" onClick={submit} disabled={add.isPending}><Plus className="mr-1 h-4 w-4" /> Add</Button>
        </CardContent>
      </Card>

      {groups.length === 0 ? (
        <Card><EmptyState icon={FlaskConical} title="No recipes yet" description="Link materials to treatments to see the material cost of each procedure." /></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {groups.map(([name, lines]) => {
            const cost = recipeCost(lines, costById);
            const price = priceOf(name);
            return (
              <Card key={name}>
                <CardHeader className="flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle className="text-base">{name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">Fee {naira(price)} · Margin {price ? Math.round(((price - cost) / price) * 100) : 0}%</p>
                  </div>
                  <div className="text-right"><p className="text-xs text-muted-foreground">Material cost</p><p className="font-semibold tabular-nums">{naira(cost)}</p></div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {lines.map((l) => {
                    const it = byId[l.inventory_id];
                    return (
                      <div key={l.id} className="flex items-center gap-3">
                        <InventoryThumb url={it?.image_url} name={it?.name ?? ""} size="h-9 w-9" />
                        <div className="flex-1 min-w-0"><p className="text-sm truncate">{it?.name ?? "Deleted item"}</p><p className="text-xs text-muted-foreground">{l.quantity_required} {it?.unit} × {naira(costById[l.inventory_id] ?? 0)}</p></div>
                        <span className="text-sm tabular-nums">{naira(Number(l.quantity_required) * (costById[l.inventory_id] ?? 0))}</span>
                        <Button size="icon" variant="ghost" className="h-9 w-9" aria-label="Remove" onClick={() => del.mutate(l.id)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
