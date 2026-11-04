import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { useTreatments } from "@/hooks/useTreatments";
import { useCreateTreatmentPlan } from "@/hooks/useTreatmentPlans";

interface Row { procedure_name: string; estimated_cost: string; tooth_number: string; qty: string }
const emptyRow = (): Row => ({ procedure_name: "", estimated_cost: "", tooth_number: "", qty: "1" });
const qtyOf = (r: Row) => Math.max(1, Math.floor(Number(r.qty) || 1));
const lineTotal = (r: Row) => (Number(r.estimated_cost) || 0) * qtyOf(r);
const today = () => new Date().toISOString().split("T")[0];

export function NewTreatmentPlanDialog({ open, onOpenChange, patientId }: { open: boolean; onOpenChange: (o: boolean) => void; patientId: string }) {
  const { data: treatments = [] } = useTreatments();
  const createPlan = useCreateTreatmentPlan();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState("");
  const [rows, setRows] = useState<Row[]>([emptyRow()]);

  const reset = () => { setName(""); setStartDate(today()); setEndDate(""); setRows([emptyRow()]); };
  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const validRows = rows.filter((r) => r.procedure_name.trim());
  const total = validRows.reduce((s, r) => s + lineTotal(r), 0);
  const canSave = name.trim() && validRows.length > 0 && !createPlan.isPending;

  const handleSave = () => {
    if (!canSave) return;
    createPlan.mutate(
      {
        patient_id: patientId,
        name: name.trim(),
        start_date: startDate,
        estimated_end: endDate || null,
        procedures: validRows.map((r) => ({
          procedure_name: qtyOf(r) > 1 ? `${r.procedure_name.trim()} ×${qtyOf(r)}` : r.procedure_name.trim(),
          estimated_cost: lineTotal(r),
          tooth_number: r.tooth_number ? Number(r.tooth_number) : null,
        })),
      },
      { onSuccess: () => { reset(); onOpenChange(false); } },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>New Treatment Plan</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="plan-name">Plan name</Label>
            <Input id="plan-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Full mouth restoration" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="plan-start">Start date</Label>
              <Input id="plan-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-end">Estimated end</Label>
              <Input id="plan-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <div className="grid grid-cols-[1fr_56px_80px_60px_32px] gap-2 text-xs text-muted-foreground"><span>Procedure</span><span>Qty</span><span>Unit cost</span><span>Tooth</span><span /></div>
            {rows.map((row, i) => (
              <div key={i} className="grid grid-cols-[1fr_56px_80px_60px_32px] gap-2 items-center">
                <Select
                  value={treatments.find((t) => t.name === row.procedure_name)?.id ?? ""}
                  onValueChange={(id) => {
                    const t = treatments.find((x) => x.id === id);
                    if (t) update(i, { procedure_name: t.name, estimated_cost: String(t.price ?? "") });
                  }}
                >
                  <SelectTrigger className="h-9"><SelectValue placeholder={row.procedure_name || "Select procedure"} /></SelectTrigger>
                  <SelectContent>
                    {treatments.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input className="h-9" type="number" min={1} step={1} aria-label="Quantity" placeholder="Qty" title="Quantity (units)" value={row.qty} onChange={(e) => update(i, { qty: e.target.value })} />
                <Input className="h-9" type="number" min={0} aria-label="Unit cost" placeholder="Unit cost" title={qtyOf(row) > 1 ? `Line total ₦${lineTotal(row).toLocaleString()}` : undefined} value={row.estimated_cost} onChange={(e) => update(i, { estimated_cost: e.target.value })} />
                <Input className="h-9" type="number" min={11} max={85} aria-label="Tooth" placeholder="Tooth" value={row.tooth_number} onChange={(e) => update(i, { tooth_number: e.target.value })} />
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Remove procedure" disabled={rows.length === 1} onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setRows((r) => [...r, emptyRow()])}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Add procedure
            </Button>
          </div>
          <div className="flex justify-between text-sm font-medium border-t pt-2">
            <span>Estimated total</span><span>₦{total.toLocaleString()}</span>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-secondary hover:bg-secondary/90" disabled={!canSave} onClick={handleSave}>
            {createPlan.isPending ? "Saving..." : "Create plan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
