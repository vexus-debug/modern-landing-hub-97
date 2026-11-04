import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRecordPayment } from "@/hooks/usePayments";
import { toast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { PAYMENT_METHODS, maxPayable } from "@/lib/phase2-clinical";
import { cn } from "@/lib/utils";

interface RecordPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoices: any[];
}

export function RecordPaymentDialog({ open, onOpenChange, invoices }: RecordPaymentDialogProps) {
  const unpaid = useMemo(
    () => invoices.filter((i) => maxPayable(i.total_amount, i.amount_paid) > 0),
    [invoices],
  );
  const [invoiceId, setInvoiceId] = useState("");
  const [method, setMethod] = useState<string>("cash");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const record = useRecordPayment();
  const qc = useQueryClient();

  useEffect(() => {
    if (!open) return;
    setInvoiceId(unpaid[0]?.id ?? "");
    setMethod("cash");
    setAmount("");
    setReference("");
  }, [open, unpaid]);

  const invoice = unpaid.find((i) => i.id === invoiceId);
  const max = invoice ? maxPayable(invoice.total_amount, invoice.amount_paid) : 0;
  const value = Number(amount);
  const invalid = !invoice || !(value > 0) || value > max || (method !== "cash" && !reference.trim());

  const submit = () => {
    if (invalid || !invoice) return;
    record.mutate(
      { invoice_id: invoice.id, amount: value, payment_method: method, reference: reference.trim() },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: ["patient_invoices"] });
          toast({ title: "Payment recorded", description: `₦${value.toLocaleString()} on ${invoice.invoice_number}` });
          onOpenChange(false);
        },
        onError: (e: any) => toast({ title: "Could not record payment", description: e.message, variant: "destructive" }),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
          <DialogDescription>Apply a payment to one of this patient's unpaid invoices.</DialogDescription>
        </DialogHeader>

        {unpaid.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">All invoices are fully paid.</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs">Invoice</Label>
              <Select value={invoiceId} onValueChange={setInvoiceId}>
                <SelectTrigger><SelectValue placeholder="Choose invoice" /></SelectTrigger>
                <SelectContent>
                  {unpaid.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.invoice_number} · balance ₦{maxPayable(i.total_amount, i.amount_paid).toLocaleString()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Payment method</Label>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Payment method">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    role="radio"
                    aria-checked={method === m.value}
                    onClick={() => setMethod(m.value)}
                    className={cn(
                      "min-h-11 rounded-md border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      method === m.value ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted",
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Amount (₦)</Label>
              <Input type="number" min={0} max={max} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`Up to ${max.toLocaleString()}`} />
              <div className="flex justify-between">
                {value > max ? <p className="text-xs text-destructive">More than the balance.</p> : <span />}
                <button type="button" className="text-xs text-primary underline" onClick={() => setAmount(String(max))}>Pay full balance</button>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Receipt / reference {method !== "cash" && "*"}</Label>
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder={method === "pos" ? "POS slip number" : method === "transfer" ? "Transfer reference" : "Optional receipt number"} />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={invalid || record.isPending} onClick={submit}>
            {record.isPending ? "Saving..." : "Record Payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
