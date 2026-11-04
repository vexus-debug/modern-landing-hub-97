import { useMemo, useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, AlertTriangle } from "lucide-react";
import { inventoryRows, materialLots, type LdMaterialLot } from "@/hooks/useLdPhase3";
import { MATERIAL_KINDS, daysUntil, isExpiringSoon, isLowStock } from "@/lib/ld-phase3";
import { toast } from "sonner";

type TabKey = "disc" | "resin" | "implant" | "consumable" | "lots";
const emptyItem = { name: "", material_kind: "disc", category: "general", quantity: 0, unit: "pcs", min_stock: 5, supplier: "" };
const emptyLot = { lot_number: "", inventory_id: "", ce_iso_mark: "", expiry_date: "", quantity: 0, recalled: false, specs: {} as Record<string, string>, notes: "" };

/** Spec fields shown per material type. */
const SPEC_FIELDS: Record<string, { key: string; label: string }[]> = {
  disc: [{ key: "dimensions", label: "Disc size (e.g. 98×14mm)" }, { key: "translucency", label: "Translucency (e.g. HT, ML)" }],
  resin: [{ key: "wavelength", label: "Wavelength (385 or 405 nm)" }, { key: "resin_type", label: "Resin type" }],
  implant: [{ key: "platform", label: "Implant platform (e.g. NP 3.5)" }, { key: "system", label: "Implant system" }],
  consumable: [],
};

export default function LdMaterialsPage() {
  const { data: items = [] } = inventoryRows.useList();
  const { data: lots = [] } = materialLots.useList();
  const saveItem = inventoryRows.useSave();
  const saveLot = materialLots.useSave();
  const [tab, setTab] = useState<TabKey>("disc");
  const [pill, setPill] = useState<"all" | "low" | "expiring">("all");
  const [itemForm, setItemForm] = useState<any>(null);
  const [lotForm, setLotForm] = useState<any>(null);

  const itemKind = (id: string | null) => items.find((i) => i.id === id)?.material_kind || "consumable";
  const lotsByItem = useMemo(() => {
    const m = new Map<string, LdMaterialLot[]>();
    lots.forEach((l) => l.inventory_id && m.set(l.inventory_id, [...(m.get(l.inventory_id) || []), l]));
    return m;
  }, [lots]);

  const lowCount = items.filter((i) => isLowStock(i.quantity, i.min_stock)).length;
  const expCount = lots.filter((l) => !l.recalled && isExpiringSoon(l.expiry_date)).length;

  const tabItems = items
    .filter((i) => (i.material_kind || "consumable") === tab)
    .filter((i) => pill === "all" || (pill === "low" ? isLowStock(i.quantity, i.min_stock) : (lotsByItem.get(i.id) || []).some((l) => isExpiringSoon(l.expiry_date))));
  const tabLots = lots.filter((l) => pill !== "expiring" || isExpiringSoon(l.expiry_date));

  const submitItem = () => {
    if (!itemForm.name.trim()) return toast.error("Name is required");
    saveItem.mutate({ ...itemForm, quantity: Number(itemForm.quantity), min_stock: Number(itemForm.min_stock) }, { onSuccess: () => { toast.success("Material saved"); setItemForm(null); } });
  };
  const submitLot = () => {
    if (!lotForm.lot_number.trim()) return toast.error("Lot number is required");
    saveLot.mutate({ ...lotForm, inventory_id: lotForm.inventory_id || null, expiry_date: lotForm.expiry_date || null, quantity: Number(lotForm.quantity) }, { onSuccess: () => { toast.success("Lot saved"); setLotForm(null); } });
  };
  const lotKind = lotForm ? itemKind(lotForm.inventory_id) : "consumable";

  return (
    <div className="space-y-6">
      <PageHeader title="Materials & Lots" description="Discs, resins, implant parts and consumables with lot tracking">
        <Button variant="outline" onClick={() => setLotForm({ ...emptyLot })}><Plus className="h-4 w-4 mr-1" /> Add lot</Button>
        <Button onClick={() => setItemForm({ ...emptyItem, material_kind: tab === "lots" ? "disc" : tab })}><Plus className="h-4 w-4 mr-1" /> Add material</Button>
      </PageHeader>

      <div className="flex flex-wrap gap-2">
        {([["all", "All"], ["low", `Low stock (${lowCount})`], ["expiring", `Expiring ≤ 30 days (${expCount})`]] as const).map(([k, l]) => (
          <Button key={k} size="sm" variant={pill === k ? "default" : "outline"} className="rounded-full" onClick={() => setPill(k)}>{l}</Button>
        ))}
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
        <TabsList className="flex-wrap h-auto">
          {MATERIAL_KINDS.map((k) => <TabsTrigger key={k.value} value={k.value}>{k.label}</TabsTrigger>)}
          <TabsTrigger value="lots">Manage Lots</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {tab !== "lots" ? (
            <table className="w-full text-sm">
              <thead><tr className="border-b bg-muted/30 text-muted-foreground">
                <th className="text-left p-3 font-medium">Material</th><th className="text-right p-3 font-medium">In stock</th>
                <th className="text-right p-3 font-medium">Minimum</th><th className="text-left p-3 font-medium">Lots</th><th className="text-left p-3 font-medium">Supplier</th><th className="p-3" />
              </tr></thead>
              <tbody>
                {!tabItems.length ? <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">Nothing here yet. Use “Add material” to register stock.</td></tr>
                  : tabItems.map((i) => {
                    const its = lotsByItem.get(i.id) || [];
                    return (
                      <tr key={i.id} className="border-b last:border-0">
                        <td className="p-3 font-medium">{i.name}</td>
                        <td className="p-3 text-right">{i.quantity} {i.unit} {isLowStock(i.quantity, i.min_stock) && <Badge variant="destructive" className="ml-1 text-[10px]">Low</Badge>}</td>
                        <td className="p-3 text-right">{i.min_stock}</td>
                        <td className="p-3 text-xs">{its.length ? its.map((l) => <Badge key={l.id} variant={l.recalled ? "destructive" : isExpiringSoon(l.expiry_date) ? "outline" : "secondary"} className="mr-1">{l.lot_number}</Badge>) : <span className="text-muted-foreground">None</span>}</td>
                        <td className="p-3 text-xs">{i.supplier || "—"}</td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <Button size="sm" variant="ghost" onClick={() => setLotForm({ ...emptyLot, inventory_id: i.id })}>+ Lot</Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setItemForm({ id: i.id, name: i.name, material_kind: i.material_kind, category: i.category, quantity: i.quantity, unit: i.unit, min_stock: i.min_stock, supplier: i.supplier || "" })}><Pencil className="h-3.5 w-3.5" /></Button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead><tr className="border-b bg-muted/30 text-muted-foreground">
                <th className="text-left p-3 font-medium">Lot</th><th className="text-left p-3 font-medium">Material</th><th className="text-left p-3 font-medium">Specs</th>
                <th className="text-left p-3 font-medium">CE / ISO</th><th className="text-left p-3 font-medium">Expiry</th><th className="text-right p-3 font-medium">Qty</th><th className="p-3" />
              </tr></thead>
              <tbody>
                {!tabLots.length ? <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No lots registered yet.</td></tr>
                  : tabLots.map((l) => {
                    const d = daysUntil(l.expiry_date);
                    return (
                      <tr key={l.id} className="border-b last:border-0">
                        <td className="p-3 font-medium">{l.lot_number} {l.recalled && <Badge variant="destructive" className="ml-1 text-[10px]">Recalled</Badge>}</td>
                        <td className="p-3">{items.find((i) => i.id === l.inventory_id)?.name || "—"}</td>
                        <td className="p-3 text-xs">{Object.entries(l.specs || {}).filter(([, v]) => v).map(([k, v]) => `${k.replace("_", " ")}: ${v}`).join(", ") || "—"}</td>
                        <td className="p-3 text-xs">{l.ce_iso_mark || "—"}</td>
                        <td className="p-3 text-xs">
                          {l.expiry_date || "—"}
                          {d !== null && d <= 30 && <span className="ml-1 inline-flex items-center gap-1 text-destructive"><AlertTriangle className="h-3 w-3" />{d < 0 ? "Expired" : `${d}d left`}</span>}
                        </td>
                        <td className="p-3 text-right">{l.quantity}</td>
                        <td className="p-3 text-right"><Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setLotForm({ ...l, inventory_id: l.inventory_id || "", ce_iso_mark: l.ce_iso_mark || "", expiry_date: l.expiry_date || "", notes: l.notes || "", specs: l.specs || {} })}><Pencil className="h-3.5 w-3.5" /></Button></td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!itemForm} onOpenChange={(o) => !o && setItemForm(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{itemForm?.id ? "Edit material" : "Add material"}</DialogTitle></DialogHeader>
          {itemForm && <div className="grid gap-3">
            <div><Label>Name *</Label><Input value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} /></div>
            <div><Label>Type</Label>
              <Select value={itemForm.material_kind} onValueChange={(v) => setItemForm({ ...itemForm, material_kind: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{MATERIAL_KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Quantity</Label><Input type="number" value={itemForm.quantity} onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })} /></div>
              <div><Label>Unit</Label><Input value={itemForm.unit} onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })} /></div>
              <div><Label>Minimum</Label><Input type="number" value={itemForm.min_stock} onChange={(e) => setItemForm({ ...itemForm, min_stock: e.target.value })} /></div>
            </div>
            <div><Label>Supplier</Label><Input value={itemForm.supplier} onChange={(e) => setItemForm({ ...itemForm, supplier: e.target.value })} /></div>
          </div>}
          <DialogFooter><Button variant="outline" onClick={() => setItemForm(null)}>Cancel</Button><Button onClick={submitItem} disabled={saveItem.isPending}>Save material</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!lotForm} onOpenChange={(o) => !o && setLotForm(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{lotForm?.id ? "Edit lot" : "Add lot"}</DialogTitle></DialogHeader>
          {lotForm && <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Lot number *</Label><Input value={lotForm.lot_number} onChange={(e) => setLotForm({ ...lotForm, lot_number: e.target.value })} /></div>
              <div><Label>Quantity</Label><Input type="number" value={lotForm.quantity} onChange={(e) => setLotForm({ ...lotForm, quantity: e.target.value })} /></div>
            </div>
            <div><Label>Material</Label>
              <Select value={lotForm.inventory_id || "none"} onValueChange={(v) => setLotForm({ ...lotForm, inventory_id: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="none">Not linked</SelectItem>{items.map((i) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>CE / ISO mark</Label><Input value={lotForm.ce_iso_mark} onChange={(e) => setLotForm({ ...lotForm, ce_iso_mark: e.target.value })} placeholder="CE 0123 / ISO 6872" /></div>
              <div><Label>Expiry date</Label><Input type="date" value={lotForm.expiry_date} onChange={(e) => setLotForm({ ...lotForm, expiry_date: e.target.value })} /></div>
            </div>
            {(SPEC_FIELDS[lotKind] || []).map((f) => (
              <div key={f.key}><Label>{f.label}</Label><Input value={lotForm.specs?.[f.key] || ""} onChange={(e) => setLotForm({ ...lotForm, specs: { ...lotForm.specs, [f.key]: e.target.value } })} /></div>
            ))}
            <div className="flex items-center justify-between rounded-md border border-destructive/30 p-3"><Label>Recalled — do not use</Label><Switch checked={lotForm.recalled} onCheckedChange={(v) => setLotForm({ ...lotForm, recalled: v })} /></div>
          </div>}
          <DialogFooter><Button variant="outline" onClick={() => setLotForm(null)}>Cancel</Button><Button onClick={submitLot} disabled={saveLot.isPending}>Save lot</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
