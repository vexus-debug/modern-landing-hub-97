import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Star, Phone, Mail, Pencil, Trash2, ShoppingCart, Truck } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useSuppliers, useSaveSupplier, useDeleteSupplier, usePurchaseOrders, type Supplier } from "@/hooks/useProcurement";
import { useExpenses } from "@/hooks/useExpenses";
import { supplierBalances, type PaymentLite } from "@/lib/clinic-payables";

const empty = { name: "", contact_person: "", phone: "", email: "", address: "", payment_terms: "", rating: 3, is_active: true };

const money = (v: number) => `₦${Math.round(v).toLocaleString()}`;

export default function SuppliersPage() {
  const { data: suppliers = [], isLoading } = useSuppliers();
  const { data: pos = [] } = usePurchaseOrders();
  const { data: expenses = [] } = useExpenses();
  const save = useSaveSupplier();
  const del = useDeleteSupplier();
  const { roles } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | undefined>();
  const [f, setF] = useState(empty);

  const openPOs = (id: string) => pos.filter((p) => p.supplier_id === id && (p.status === "ordered" || p.status === "draft")).length;

  const balances = supplierBalances(suppliers as { id: string; name: string }[], pos as any, expenses as unknown as PaymentLite[]);
  const owedBySupplier = new Map(balances.map((b) => [b.id, b.outstanding]));
  const totalOwed = balances.reduce((t, b) => t + b.outstanding, 0);
  const topOwed = balances.filter((b) => b.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding).slice(0, 3);

  const startEdit = (s?: Supplier) => {
    setEditId(s?.id);
    setF(s ? { name: s.name, contact_person: s.contact_person ?? "", phone: s.phone ?? "", email: s.email ?? "", address: s.address ?? "", payment_terms: s.payment_terms ?? "", rating: s.rating, is_active: s.is_active } : empty);
    setOpen(true);
  };

  const submit = async () => {
    if (!f.name.trim()) return toast({ title: "Name is required", variant: "destructive" });
    try {
      await save.mutateAsync({ id: editId, ...f });
      toast({ title: editId ? "Supplier updated" : "Supplier added" });
      setOpen(false);
    } catch (e) { toast({ title: "Error", description: (e as Error).message, variant: "destructive" }); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this supplier?")) return;
    try { await del.mutateAsync(id); } catch (e) { toast({ title: "Error", description: (e as Error).message, variant: "destructive" }); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Suppliers" description={`${suppliers.filter((s) => s.is_active).length} active suppliers`}>
        <Button className="h-11" onClick={() => startEdit()}><Plus className="mr-2 h-4 w-4" /> New Supplier</Button>
      </PageHeader>

      {/* Owed to suppliers KPI */}
      <Card className="border-amber-500/20">
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Owed to suppliers</p>
            <p className={`text-3xl font-bold tracking-tight ${totalOwed > 0 ? "text-amber-600" : ""}`}>{money(totalOwed)}</p>
          </div>
          {topOwed.length > 0 && (
            <div className="flex flex-wrap gap-2 sm:ml-auto">
              {topOwed.map((s) => (
                <Badge key={s.id} variant="outline" className="border-amber-500/30 text-amber-700 dark:text-amber-400">
                  {s.name}: {money(s.outstanding)}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {!isLoading && suppliers.length === 0 ? (
        <Card><EmptyState icon={Truck} title="No suppliers yet" description="Add the companies you buy supplies from." actionLabel="New Supplier" onAction={() => startEdit()} /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {suppliers.map((s) => (
            <Card key={s.id} className={s.is_active ? "" : "opacity-60"}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{s.name}</p>
                    {s.contact_person && <p className="text-sm text-muted-foreground">{s.contact_person}</p>}
                  </div>
                  <div className="flex gap-1">
                    {!s.is_active && <Badge variant="outline">Inactive</Badge>}
                    {openPOs(s.id) > 0 && <Badge variant="secondary">{openPOs(s.id)} open PO</Badge>}
                  </div>
                </div>
                {(owedBySupplier.get(s.id) ?? 0) > 0 && (
                  <Badge variant="outline" className="border-amber-500/30 text-amber-700 dark:text-amber-400">
                    Owed: {money(owedBySupplier.get(s.id)!)}
                  </Badge>
                )}
                <div className="flex gap-0.5" aria-label={`Rating ${s.rating} of 5`}>
                  {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-4 w-4 ${i <= s.rating ? "fill-primary text-primary" : "text-muted-foreground/40"}`} />)}
                </div>
                <div className="space-y-1 text-sm text-muted-foreground">
                  {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-2 hover:text-foreground"><Phone className="h-3.5 w-3.5" />{s.phone}</a>}
                  {s.email && <a href={`mailto:${s.email}`} className="flex items-center gap-2 hover:text-foreground"><Mail className="h-3.5 w-3.5" />{s.email}</a>}
                  {s.payment_terms && <p>Terms: {s.payment_terms}</p>}
                </div>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" className="h-10 flex-1" onClick={() => navigate(`/dashboard/purchase-orders?supplier=${s.id}`)}><ShoppingCart className="mr-1.5 h-4 w-4" /> Create PO</Button>
                  <Button size="icon" variant="ghost" className="h-10 w-10" aria-label="Edit" onClick={() => startEdit(s)}><Pencil className="h-4 w-4" /></Button>
                  {roles.includes("admin") && <Button size="icon" variant="ghost" className="h-10 w-10 text-destructive" aria-label="Delete" onClick={() => remove(s.id)}><Trash2 className="h-4 w-4" /></Button>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? "Edit Supplier" : "New Supplier"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">Company name *</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Contact person</Label><Input value={f.contact_person} onChange={(e) => setF({ ...f, contact_person: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Phone</Label><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label className="text-xs">Email</Label><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">Address</Label><Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">Payment terms</Label><Input value={f.payment_terms} onChange={(e) => setF({ ...f, payment_terms: e.target.value })} placeholder="e.g. 30 days" /></div>
            <div className="space-y-1"><Label className="text-xs">Reliability rating</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button key={i} type="button" aria-label={`${i} stars`} className="h-11 w-11 flex items-center justify-center" onClick={() => setF({ ...f, rating: i })}>
                    <Star className={`h-6 w-6 ${i <= f.rating ? "fill-primary text-primary" : "text-muted-foreground/40"}`} />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between"><Label>Active</Label><Switch checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={save.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
