import { useState } from "react";
import { FileText, Plus, Printer, Trash2, ArrowRightLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { TableSkeleton } from "@/components/dashboard/TableSkeleton";
import { useEstimates, useSaveEstimate, type EstimateRow } from "@/hooks/usePhase3Billing";
import { useCreateInvoice } from "@/hooks/useInvoices";
import { usePatients } from "@/hooks/usePatients";
import { useTreatments } from "@/hooks/useTreatments";
import { useClinicSettings } from "@/hooks/useClinicSettings";
import { toast } from "@/hooks/use-toast";
import { discountAsPercent, estimateSubtotal, estimateTotal, money, type EstimateItem } from "@/lib/phase3-billing";
import { clinicHeaderHtml, escapeHtml, openPrintWindow } from "@/lib/print-document";

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  sent: "bg-primary/10 text-primary border-primary/20",
  accepted: "bg-secondary text-secondary-foreground border-border",
  converted: "bg-primary/15 text-primary border-primary/30",
  expired: "bg-destructive/10 text-destructive border-destructive/30",
};

export default function EstimatesPage() {
  const { data: estimates = [], isLoading } = useEstimates();
  const save = useSaveEstimate();
  const createInvoice = useCreateInvoice();
  const settings = useClinicSettings() as any;
  const [open, setOpen] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  const print = (e: EstimateRow) => {
    const rows = e.items.map((i) => `<tr><td>${escapeHtml(i.description)}</td><td class="num">${i.quantity}</td><td class="num">${escapeHtml(money(i.unit_price))}</td><td class="num">${escapeHtml(money(i.unit_price * i.quantity))}</td></tr>`).join("");
    const ok = openPrintWindow(`Estimate - ${e.patient_name}`, `${clinicHeaderHtml(settings?.data)}
      <h2>Treatment Estimate</h2><div class="meta"><span>Patient: <b>${escapeHtml(e.patient_name)}</b></span><span>Date: ${escapeHtml(e.created_at.slice(0, 10))}</span><span>Valid until: ${escapeHtml(e.valid_until || "—")}</span></div>
      <table><thead><tr><th>Treatment</th><th class="num">Qty</th><th class="num">Fee</th><th class="num">Total</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="total">Subtotal: ${escapeHtml(money(estimateSubtotal(e.items)))}<br/>Total: ${escapeHtml(money(e.total_amount))}</p>
      <footer>This is an estimate, not an invoice. Final fees may change after examination.</footer>`);
    if (!ok) toast({ title: "Allow pop-ups to print", variant: "destructive" });
  };

  const convert = async (e: EstimateRow) => {
    try {
      const inv: any = await createInvoice.mutateAsync({
        patient_id: e.patient_id,
        discount_percent: Math.round(discountAsPercent(e.items, e.discount_type, e.discount_value) * 100) / 100,
        payment_method: "cash", amount_paid: 0, notes: "From estimate",
        line_items: e.items.map((i) => ({ treatment_id: null, description: i.description, quantity: i.quantity, unit_price: i.unit_price, line_total: i.unit_price * i.quantity })),
      } as any);
      save.mutate({ id: e.id, status: "converted", invoice_id: inv.id });
      toast({ title: "Invoice created", description: `Invoice ${inv.invoice_number ?? ""} is ready in Billing.` });
    } catch (err: any) {
      toast({ title: "Could not convert", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Estimates" description="Price quotes given to patients before treatment">
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" />New estimate</Button>
      </PageHeader>
      <Card><CardContent className="p-0">
        {isLoading ? <TableSkeleton /> : estimates.length === 0 ? (
          <EmptyState icon={FileText} title="No estimates yet" description="Build a quote and turn it into an invoice in one tap." />
        ) : (
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Patient</TableHead><TableHead>Items</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Valid until</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>{estimates.map((e) => {
              const status = e.status !== "converted" && e.valid_until && e.valid_until < today ? "expired" : e.status;
              return (
                <TableRow key={e.id}>
                  <TableCell className="font-medium">{e.patient_name}</TableCell>
                  <TableCell className="tabular-nums">{e.items.length}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(e.total_amount)}</TableCell>
                  <TableCell className="tabular-nums">{e.valid_until || "—"}</TableCell>
                  <TableCell><Badge variant="outline" className={STATUS_STYLE[status]}>{status}{e.invoice_number ? ` · ${e.invoice_number}` : ""}</Badge></TableCell>
                  <TableCell className="text-right space-x-1 whitespace-nowrap">
                    <Button size="sm" variant="ghost" onClick={() => print(e)}><Printer className="h-4 w-4 mr-1" />Print</Button>
                    {e.status !== "converted" && <Button size="sm" variant="outline" disabled={createInvoice.isPending} onClick={() => convert(e)}><ArrowRightLeft className="h-4 w-4 mr-1" />To invoice</Button>}
                  </TableCell>
                </TableRow>
              );
            })}</TableBody>
          </Table></div>
        )}
      </CardContent></Card>
      <EstimateDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function EstimateDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: patients = [] } = usePatients();
  const { data: treatments = [] } = useTreatments() as any;
  const save = useSaveEstimate();
  const [patientId, setPatientId] = useState("");
  const [items, setItems] = useState<EstimateItem[]>([{ description: "", unit_price: 0, quantity: 1 }]);
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discount, setDiscount] = useState(0);
  const [validUntil, setValidUntil] = useState(() => new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10));
  const upd = (i: number, patch: Partial<EstimateItem>) => setItems(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  const clean = items.filter((i) => i.description.trim());
  const total = estimateTotal(clean, discountType, discount);

  const submit = () => save.mutate(
    { patient_id: patientId, items: clean, discount_type: discountType, discount_value: discount, total_amount: total, valid_until: validUntil, status: "sent" },
    { onSuccess: () => { onOpenChange(false); setItems([{ description: "", unit_price: 0, quantity: 1 }]); setPatientId(""); setDiscount(0); } },
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>New estimate</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Patient</Label>
            <Select value={patientId} onValueChange={setPatientId}>
              <SelectTrigger><SelectValue placeholder="Choose patient" /></SelectTrigger>
              <SelectContent>{patients.map((p) => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <datalist id="treatment-catalog">{(treatments || []).map((t: any) => <option key={t.id} value={t.name} />)}</datalist>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-[1fr_110px_70px_auto] gap-2 items-end">
              <div><Label className="text-xs">Treatment</Label><Input list="treatment-catalog" value={it.description} onChange={(e) => {
                const t = (treatments || []).find((x: any) => x.name === e.target.value);
                upd(i, { description: e.target.value, ...(t ? { unit_price: Number(t.price ?? t.cost ?? 0) } : {}) });
              }} /></div>
              <div><Label className="text-xs">Fee</Label><Input type="number" value={it.unit_price} onChange={(e) => upd(i, { unit_price: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Qty</Label><Input type="number" min={1} value={it.quantity} onChange={(e) => upd(i, { quantity: Number(e.target.value) })} /></div>
              <Button variant="ghost" size="icon" aria-label="Remove line" onClick={() => setItems(items.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setItems([...items, { description: "", unit_price: 0, quantity: 1 }])}><Plus className="h-4 w-4 mr-1" />Add line</Button>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Discount type</Label>
              <Select value={discountType} onValueChange={(v) => setDiscountType(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="percent">Percent %</SelectItem><SelectItem value="fixed">Fixed ₦</SelectItem></SelectContent>
              </Select>
            </div>
            <div><Label>Discount</Label><Input type="number" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} /></div>
            <div><Label>Valid until</Label><Input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} /></div>
          </div>
          <p className="text-right font-semibold tabular-nums">Total: {money(total)}</p>
        </div>
        <DialogFooter><Button disabled={!patientId || clean.length === 0 || save.isPending} onClick={submit}>Save estimate</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
