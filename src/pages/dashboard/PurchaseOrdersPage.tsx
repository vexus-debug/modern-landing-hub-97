import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Trash2, ShoppingCart, PackageCheck, Send, XCircle } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { toast } from "@/hooks/use-toast";
import { useInventory } from "@/hooks/useInventory";
import { useSuppliers, usePurchaseOrders, useSavePurchaseOrder, useReceivePurchaseOrder, type PurchaseOrder, type POItem } from "@/hooks/useProcurement";
import { format } from "date-fns";

const naira = (n: number) => `₦${Math.round(n).toLocaleString()}`;
const statuses = ["all", "draft", "ordered", "received", "cancelled"] as const;
const th = "py-3 px-4 text-left font-medium text-muted-foreground text-xs uppercase tracking-wider";

export default function PurchaseOrdersPage() {
  const { data: pos = [], isLoading } = usePurchaseOrders();
  const { data: suppliers = [] } = useSuppliers();
  const { data: inventory = [] } = useInventory();
  const save = useSavePurchaseOrder();
  const receive = useReceivePurchaseOrder();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [expected, setExpected] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<POItem[]>([]);
  const [receiving, setReceiving] = useState<PurchaseOrder | null>(null);
  const [recvQty, setRecvQty] = useState<Record<string, number>>({});

  const supplierName = useMemo(() => Object.fromEntries(suppliers.map((s) => [s.id, s.name])), [suppliers]);
  const total = lines.reduce((s, l) => s + l.qty * l.unit_cost, 0);
  const shown = pos.filter((p) => tab === "all" || p.status === tab);

  useEffect(() => {
    const sid = params.get("supplier");
    if (sid) { startNew(sid); setParams({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  function startNew(sid = "") {
    setSupplierId(sid); setExpected(""); setNotes(""); setLines([]); setOpen(true);
  }

  const addLine = (invId: string) => {
    const it = inventory.find((i) => i.id === invId);
    if (!it || lines.some((l) => l.inventory_id === invId)) return;
    setLines([...lines, { inventory_id: it.id, name: it.name, qty: 1, unit_cost: Number(it.unit_cost || 0) }]);
  };
  const setLine = (i: number, patch: Partial<POItem>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const submit = async (status: "draft" | "ordered") => {
    if (!supplierId) return toast({ title: "Choose a supplier", variant: "destructive" });
    if (!lines.length) return toast({ title: "Add at least one item", variant: "destructive" });
    try {
      await save.mutateAsync({
        supplier_id: supplierId, po_number: `PO-${format(new Date(), "yyMMdd")}-${Math.floor(Math.random() * 9000 + 1000)}`,
        status, expected_date: expected || null, notes: notes || null,
        items: lines.map((l) => ({ ...l, total: l.qty * l.unit_cost })) as never, total_amount: total,
      });
      toast({ title: status === "draft" ? "Draft saved" : "Order placed" });
      setOpen(false);
    } catch (e) { toast({ title: "Error", description: (e as Error).message, variant: "destructive" }); }
  };

  const setStatus = async (po: PurchaseOrder, status: string) => {
    try { await save.mutateAsync({ id: po.id, status } as never); } catch (e) { toast({ title: "Error", description: (e as Error).message, variant: "destructive" }); }
  };

  const openReceive = (po: PurchaseOrder) => {
    const items = (po.items as unknown as POItem[]) ?? [];
    setRecvQty(Object.fromEntries(items.map((i) => [i.inventory_id, i.qty])));
    setReceiving(po);
  };

  const confirmReceive = async () => {
    if (!receiving) return;
    try {
      await receive.mutateAsync({ po: receiving, received: recvQty });
      toast({ title: "Order received", description: "Stock levels updated." });
      setReceiving(null);
    } catch (e) { toast({ title: "Error", description: (e as Error).message, variant: "destructive" }); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Purchase Orders" description="Orders placed with suppliers and their delivery status">
        <Button className="h-11" onClick={() => startNew()}><Plus className="mr-2 h-4 w-4" /> New Order</Button>
      </PageHeader>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>{statuses.map((s) => <TabsTrigger key={s} value={s} className="capitalize">{s} ({s === "all" ? pos.length : pos.filter((p) => p.status === s).length})</TabsTrigger>)}</TabsList>
      </Tabs>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {!isLoading && shown.length === 0 ? (
            <EmptyState icon={ShoppingCart} title="No purchase orders" description="Create an order to restock from a supplier." actionLabel="New Order" onAction={() => startNew()} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b bg-muted/20"><th className={th}>PO #</th><th className={th}>Supplier</th><th className={th}>Ordered</th><th className={`${th} hidden md:table-cell`}>Expected</th><th className={th}>Items</th><th className={th}>Total</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
                <tbody>
                  {shown.map((po) => {
                    const items = (po.items as unknown as POItem[]) ?? [];
                    return (
                      <tr key={po.id} className="border-b border-border/30 last:border-0">
                        <td className="py-2 px-4 font-medium tabular-nums">{po.po_number}</td>
                        <td className="py-2 px-4">{po.supplier_id ? supplierName[po.supplier_id] ?? "—" : "—"}</td>
                        <td className="py-2 px-4 text-muted-foreground">{po.order_date}</td>
                        <td className="py-2 px-4 hidden md:table-cell text-muted-foreground">{po.received_date ? `Received ${po.received_date}` : po.expected_date ?? "—"}</td>
                        <td className="py-2 px-4 text-muted-foreground" title={items.map((i) => `${i.qty} × ${i.name}`).join(", ")}>{items.length}</td>
                        <td className="py-2 px-4 tabular-nums">{naira(Number(po.total_amount))}</td>
                        <td className="py-2 px-4"><Badge variant={po.status === "received" ? "secondary" : po.status === "cancelled" ? "destructive" : "outline"} className="capitalize">{po.status}</Badge></td>
                        <td className="py-2 px-4">
                          <div className="flex gap-1">
                            {po.status === "draft" && <Button size="sm" variant="outline" className="h-9" onClick={() => setStatus(po, "ordered")}><Send className="mr-1 h-3.5 w-3.5" />Place</Button>}
                            {po.status === "ordered" && <Button size="sm" className="h-9" onClick={() => openReceive(po)}><PackageCheck className="mr-1 h-3.5 w-3.5" />Receive</Button>}
                            {(po.status === "draft" || po.status === "ordered") && <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive" aria-label="Cancel order" onClick={() => setStatus(po, "cancelled")}><XCircle className="h-4 w-4" /></Button>}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>New Purchase Order</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Supplier *</Label>
                <Select value={supplierId} onValueChange={setSupplierId}>
                  <SelectTrigger><SelectValue placeholder="Choose supplier" /></SelectTrigger>
                  <SelectContent>{suppliers.filter((s) => s.is_active).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label className="text-xs">Expected delivery</Label><Input type="date" value={expected} onChange={(e) => setExpected(e.target.value)} /></div>
            </div>
            <div className="space-y-1"><Label className="text-xs">Add item</Label>
              <Select value="" onValueChange={addLine}>
                <SelectTrigger><SelectValue placeholder="Choose a stock item to add" /></SelectTrigger>
                <SelectContent>{inventory.map((i) => <SelectItem key={i.id} value={i.id}>{i.name} (have {i.quantity})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {lines.map((l, i) => (
              <div key={l.inventory_id} className="grid grid-cols-[1fr_80px_110px_auto] gap-2 items-end">
                <div><p className="text-sm font-medium truncate">{l.name}</p><p className="text-xs text-muted-foreground tabular-nums">{naira(l.qty * l.unit_cost)}</p></div>
                <div className="space-y-1"><Label className="text-xs">Qty</Label><Input type="number" min={1} value={l.qty} onChange={(e) => setLine(i, { qty: Math.max(1, parseInt(e.target.value) || 1) })} /></div>
                <div className="space-y-1"><Label className="text-xs">Unit cost</Label><Input type="number" min={0} value={l.unit_cost} onChange={(e) => setLine(i, { unit_cost: parseFloat(e.target.value) || 0 })} /></div>
                <Button size="icon" variant="ghost" className="h-10 w-10" aria-label="Remove" onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <div className="flex justify-between border-t border-border pt-3 font-semibold"><span>Total</span><span className="tabular-nums">{naira(total)}</span></div>
            <div className="space-y-1"><Label className="text-xs">Notes</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} /></div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => submit("draft")} disabled={save.isPending}>Save Draft</Button>
            <Button onClick={() => submit("ordered")} disabled={save.isPending}>Place Order</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!receiving} onOpenChange={(o) => !o && setReceiving(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Receive {receiving?.po_number}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Confirm how many of each item arrived. Stock will be updated.</p>
          <div className="space-y-2">
            {((receiving?.items as unknown as POItem[]) ?? []).map((it) => (
              <div key={it.inventory_id} className="flex items-center justify-between gap-3">
                <span className="text-sm">{it.name} <span className="text-muted-foreground">(ordered {it.qty})</span></span>
                <Input type="number" min={0} className="w-24" value={recvQty[it.inventory_id] ?? 0} onChange={(e) => setRecvQty({ ...recvQty, [it.inventory_id]: Math.max(0, parseInt(e.target.value) || 0) })} />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReceiving(null)}>Cancel</Button>
            <Button onClick={confirmReceive} disabled={receive.isPending}>{receive.isPending ? "Updating..." : "Confirm Received"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
