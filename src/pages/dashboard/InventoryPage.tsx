import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Plus, Pencil, Trash2, Package, MinusCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useInventory, useAddInventoryItem, useDeleteInventoryItem } from "@/hooks/useInventory";
import { useAdjustStock, useInventoryLogs, stockStatus } from "@/hooks/useProcurement";
import { usePatients } from "@/hooks/usePatients";
import { EditInventoryDialog } from "@/components/dashboard/EditInventoryDialog";
import { InventoryThumb, InventoryImagePicker } from "@/components/dashboard/InventoryImage";
import { useAuth } from "@/hooks/useAuth";
import type { InventoryItem } from "@/hooks/useInventory";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TableSkeleton } from "@/components/dashboard/TableSkeleton";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const categories = ["Consumables", "Materials", "Medication", "Instruments", "General"];
const reasons = ["Clinical Procedure", "Expired", "Broken/Damaged", "Audit Reconciliation"];
const naira = (n: number) => `₦${Math.round(n).toLocaleString()}`;
const th = "py-3 px-4 text-left font-medium text-muted-foreground text-xs uppercase tracking-wider";

export default function InventoryPage() {
  const { data: inventory = [], isLoading } = useInventory();
  const { data: logs = [] } = useInventoryLogs();
  const { data: patients = [] } = usePatients();
  const addItem = useAddInventoryItem();
  const adjust = useAdjustStock();
  const deleteItem = useDeleteInventoryItem();
  const { roles } = useAuth();
  const isAdmin = roles.includes("admin");

  const [addOpen, setAddOpen] = useState(false);
  const [restockId, setRestockId] = useState<string | null>(null);
  const [restockQty, setRestockQty] = useState("");
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [useOpen, setUseOpen] = useState<{ id: string } | null>(null);
  const [useForm, setUseForm] = useState({ qty: "", reason: reasons[0], patientId: "none" });
  const [logType, setLogType] = useState("all");

  const [n, setN] = useState({ name: "", sku: "", category: "General", quantity: "", min: "", unit: "pcs", supplier: "", cost: "" });
  const [newImage, setNewImage] = useState<string | null>(null);

  const byId = useMemo(() => Object.fromEntries(inventory.map((i) => [i.id, i])), [inventory]);
  const patientName = useMemo(() => Object.fromEntries(patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`])), [patients]);
  const lowStock = inventory.filter((i) => i.quantity <= i.min_stock);
  const totalValue = inventory.reduce((s, i) => s + i.quantity * Number(i.unit_cost || 0), 0);
  const byCategory = categories.map((c) => ({
    c, value: inventory.filter((i) => i.category === c).reduce((s, i) => s + i.quantity * Number(i.unit_cost || 0), 0),
  })).filter((x) => x.value > 0);
  const filteredLogs = logs.filter((l) => logType === "all" || l.change_type === logType);

  const err = (e: unknown) => toast({ title: "Error", description: (e as Error).message, variant: "destructive" });

  const handleAddItem = async () => {
    if (!n.name.trim()) return toast({ title: "Name is required", variant: "destructive" });
    try {
      await addItem.mutateAsync({
        name: n.name, sku: n.sku || null, category: n.category, quantity: parseInt(n.quantity) || 0,
        min_stock: parseInt(n.min) || 5, unit: n.unit, supplier: n.supplier, unit_cost: parseFloat(n.cost) || 0,
        image_url: newImage, last_restocked: new Date().toISOString().split("T")[0],
      });
      toast({ title: "Item added" });
      setAddOpen(false);
      setN({ name: "", sku: "", category: "General", quantity: "", min: "", unit: "pcs", supplier: "", cost: "" });
      setNewImage(null);
    } catch (e) { err(e); }
  };

  const handleRestock = async () => {
    const qty = parseInt(restockQty);
    if (!restockId || !qty || qty < 1) return;
    try {
      await adjust.mutateAsync({ inventoryId: restockId, delta: qty, changeType: "restock", reason: "Manual restock" });
      toast({ title: "Stock updated" });
      setRestockId(null);
    } catch (e) { err(e); }
  };

  const handleUse = async () => {
    const qty = parseInt(useForm.qty);
    if (!useOpen || !qty || qty < 1) return toast({ title: "Enter a quantity", variant: "destructive" });
    try {
      await adjust.mutateAsync({
        inventoryId: useOpen.id, delta: -qty,
        changeType: useForm.reason === "Clinical Procedure" ? "use" : useForm.reason === "Audit Reconciliation" ? "adjustment" : "waste",
        reason: useForm.reason, patientId: useForm.patientId === "none" ? null : useForm.patientId,
      });
      toast({ title: "Stock reduced" });
      setUseOpen(null);
    } catch (e) { err(e); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this item?")) return;
    try { await deleteItem.mutateAsync(id); toast({ title: "Item deleted" }); } catch (e) { err(e); }
  };

  const useItem = useOpen ? byId[useOpen.id] : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        description={`${inventory.length} items tracked · ${naira(totalValue)} in stock`}
        badge={lowStock.length > 0 ? <Badge variant="outline" className="text-[10px]">{lowStock.length} low stock</Badge> : undefined}
      >
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="h-11" onClick={() => { setUseForm({ qty: "", reason: reasons[0], patientId: "none" }); setUseOpen({ id: inventory[0]?.id ?? "" }); }} disabled={!inventory.length}>
            <MinusCircle className="mr-2 h-4 w-4" /> Log Use / Waste
          </Button>
          <Button size="sm" className="h-11" onClick={() => setAddOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add Item</Button>
        </div>
      </PageHeader>

      {lowStock.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <p className="text-sm"><span className="font-medium">Low stock:</span> {lowStock.map((i) => i.name).join(", ")}</p>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="stock">
        <TabsList>
          <TabsTrigger value="stock">Stock</TabsTrigger>
          <TabsTrigger value="activity">Activity Log</TabsTrigger>
          <TabsTrigger value="summary">Valuation</TabsTrigger>
        </TabsList>

        <TabsContent value="stock">
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              {isLoading ? <TableSkeleton columns={7} rows={6} /> : inventory.length === 0 ? (
                <EmptyState icon={Package} title="No inventory items" description="Add items to start tracking your inventory." actionLabel="Add Item" onAction={() => setAddOpen(true)} />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b bg-muted/20">
                      <th className={th}>Item</th><th className={th}>Category</th><th className={th}>Stock / Min</th>
                      <th className={`${th} hidden md:table-cell`}>Unit Cost</th><th className={`${th} hidden md:table-cell`}>Value</th>
                      <th className={`${th} hidden lg:table-cell`}>Supplier</th><th className={th}>Status</th><th className={th}>Actions</th>
                    </tr></thead>
                    <tbody>
                      {inventory.map((item) => {
                        const st = stockStatus(item);
                        return (
                          <tr key={item.id} className="border-b border-border/30 last:border-0 hover:bg-accent/30">
                            <td className="py-2 px-4">
                              <div className="flex items-center gap-3">
                                <InventoryThumb url={item.image_url} name={item.name} />
                                <div><p className="font-medium">{item.name}</p>{item.sku && <p className="text-xs text-muted-foreground">{item.sku}</p>}</div>
                              </div>
                            </td>
                            <td className="py-2 px-4 text-muted-foreground">{item.category}</td>
                            <td className="py-2 px-4 tabular-nums"><span className="font-semibold">{item.quantity}</span> <span className="text-muted-foreground">/ {item.min_stock} {item.unit}</span></td>
                            <td className="py-2 px-4 hidden md:table-cell tabular-nums">{naira(Number(item.unit_cost || 0))}</td>
                            <td className="py-2 px-4 hidden md:table-cell tabular-nums">{naira(item.quantity * Number(item.unit_cost || 0))}</td>
                            <td className="py-2 px-4 hidden lg:table-cell text-muted-foreground">{item.supplier}</td>
                            <td className="py-2 px-4">
                              <Badge variant={st === "ok" ? "secondary" : "destructive"}>{st === "ok" ? "In Stock" : st === "low" ? "Low Stock" : "Expired"}</Badge>
                            </td>
                            <td className="py-2 px-4">
                              <div className="flex items-center gap-1">
                                <Button variant="outline" size="sm" className="h-9" onClick={() => { setRestockId(item.id); setRestockQty(""); }}>Restock</Button>
                                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Log use or waste" onClick={() => { setUseForm({ qty: "", reason: reasons[0], patientId: "none" }); setUseOpen({ id: item.id }); }}><MinusCircle className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Edit" onClick={() => setEditItem(item)}><Pencil className="h-4 w-4" /></Button>
                                {isAdmin && <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" aria-label="Delete" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button>}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card className="overflow-hidden">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Stock activity</CardTitle>
              <Select value={logType} onValueChange={setLogType}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["all", "restock", "use", "waste", "adjustment"].map((t) => <SelectItem key={t} value={t} className="capitalize">{t === "all" ? "All changes" : t}</SelectItem>)}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent className="p-0">
              {filteredLogs.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No stock changes recorded yet.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b bg-muted/20"><th className={th}>When</th><th className={th}>Item</th><th className={th}>Type</th><th className={th}>Change</th><th className={`${th} hidden md:table-cell`}>Reason</th><th className={`${th} hidden md:table-cell`}>Patient</th></tr></thead>
                    <tbody>
                      {filteredLogs.map((l) => {
                        const it = byId[l.inventory_id];
                        return (
                          <tr key={l.id} className="border-b border-border/30 last:border-0">
                            <td className="py-2 px-4 text-muted-foreground whitespace-nowrap">{format(new Date(l.created_at), "dd MMM, HH:mm")}</td>
                            <td className="py-2 px-4"><div className="flex items-center gap-2"><InventoryThumb url={it?.image_url} name={it?.name ?? "Item"} size="h-8 w-8" />{it?.name ?? "Deleted item"}</div></td>
                            <td className="py-2 px-4"><Badge variant={l.change_type === "restock" ? "secondary" : l.change_type === "waste" ? "destructive" : "outline"} className="capitalize">{l.change_type}</Badge></td>
                            <td className="py-2 px-4 tabular-nums font-medium">{l.quantity_change > 0 ? "+" : ""}{l.quantity_change} <span className="text-muted-foreground text-xs">({l.previous_quantity}→{l.new_quantity})</span></td>
                            <td className="py-2 px-4 hidden md:table-cell text-muted-foreground">{l.reason}</td>
                            <td className="py-2 px-4 hidden md:table-cell text-muted-foreground">{l.patient_id ? patientName[l.patient_id] ?? "—" : "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="summary" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Total stock value</p><p className="text-2xl font-semibold tabular-nums">{naira(totalValue)}</p></CardContent></Card>
            <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Low stock items</p><p className="text-2xl font-semibold tabular-nums">{lowStock.length}</p></CardContent></Card>
            <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Items tracked</p><p className="text-2xl font-semibold tabular-nums">{inventory.length}</p></CardContent></Card>
          </div>
          <Card>
            <CardHeader><CardTitle className="text-base">Value by category</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {byCategory.length === 0 ? <p className="text-sm text-muted-foreground">Add unit costs to items to see their value.</p> : byCategory.map((x) => (
                <div key={x.c}>
                  <div className="flex justify-between text-sm"><span>{x.c}</span><span className="tabular-nums">{naira(x.value)}</span></div>
                  <div className="h-2 rounded-full bg-muted mt-1"><div className="h-2 rounded-full bg-primary" style={{ width: `${(x.value / totalValue) * 100}%` }} /></div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Add Inventory Item</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <InventoryImagePicker value={newImage} onChange={setNewImage} />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Name *</Label><Input value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} placeholder="e.g. Latex Gloves" /></div>
              <div className="space-y-1"><Label className="text-xs">SKU</Label><Input value={n.sku} onChange={(e) => setN({ ...n, sku: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Category</Label>
                <Select value={n.category} onValueChange={(v) => setN({ ...n, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label className="text-xs">Unit</Label><Input value={n.unit} onChange={(e) => setN({ ...n, unit: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1"><Label className="text-xs">Quantity</Label><Input type="number" value={n.quantity} onChange={(e) => setN({ ...n, quantity: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Min Stock</Label><Input type="number" value={n.min} onChange={(e) => setN({ ...n, min: e.target.value })} placeholder="5" /></div>
              <div className="space-y-1"><Label className="text-xs">Unit Cost (₦)</Label><Input type="number" value={n.cost} onChange={(e) => setN({ ...n, cost: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label className="text-xs">Supplier</Label><Input value={n.supplier} onChange={(e) => setN({ ...n, supplier: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAddItem} disabled={addItem.isPending}>{addItem.isPending ? "Adding..." : "Add Item"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!restockId} onOpenChange={(o) => !o && setRestockId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Restock {restockId ? byId[restockId]?.name : ""}</DialogTitle></DialogHeader>
          <div className="space-y-1"><Label className="text-xs">Quantity to add</Label><Input type="number" min={1} value={restockQty} onChange={(e) => setRestockQty(e.target.value)} /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestockId(null)}>Cancel</Button>
            <Button onClick={handleRestock} disabled={adjust.isPending}>Update Stock</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!useOpen} onOpenChange={(o) => !o && setUseOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log use or waste</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">Item</Label>
              <div className="flex items-center gap-2">
                <InventoryThumb url={useItem?.image_url} name={useItem?.name ?? ""} />
                <Select value={useOpen?.id} onValueChange={(v) => setUseOpen({ id: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{inventory.map((i) => <SelectItem key={i.id} value={i.id}>{i.name} ({i.quantity} {i.unit})</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Quantity used</Label><Input type="number" min={1} value={useForm.qty} onChange={(e) => setUseForm({ ...useForm, qty: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Reason</Label>
                <Select value={useForm.reason} onValueChange={(v) => setUseForm({ ...useForm, reason: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{reasons.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1"><Label className="text-xs">Patient (optional)</Label>
              <Select value={useForm.patientId} onValueChange={(v) => setUseForm({ ...useForm, patientId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No patient</SelectItem>
                  {patients.slice(0, 300).map((p) => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUseOpen(null)}>Cancel</Button>
            <Button onClick={handleUse} disabled={adjust.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EditInventoryDialog item={editItem} open={!!editItem} onOpenChange={(o) => !o && setEditItem(null)} />
    </div>
  );
}
