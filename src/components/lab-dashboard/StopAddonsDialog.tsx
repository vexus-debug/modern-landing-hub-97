import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { useLdCases, useUpdateLdCase, useLdWorkTypes } from "@/hooks/useLabDashboard";

/** Pulls case numbers out of a manifest note like "... · cases 8968, 8969". */
export function caseNumbersFromNotes(notes?: string | null): string[] {
  const m = notes?.match(/cases\s+([^·"]+)/i);
  return m ? m[1].split(",").map((s) => s.trim()).filter(Boolean) : [];
}

type Fees = { gingival: boolean; gingivalCost: number; claspUnits: number; claspCost: number; courier: number; express: number };
const feesOf = (c: any): Fees => ({
  gingival: !!c.gingival_masking, gingivalCost: Number(c.gingival_masking_cost) || 0,
  claspUnits: Number(c.clasp_units) || 0, claspCost: Number(c.clasp_cost) || 0,
  courier: Number(c.courier_amount) || 0, express: Number(c.express_surcharge) || 0,
});
const total = (f: Fees) => (f.gingival ? f.gingivalCost : 0) + f.claspUnits * f.claspCost + f.courier + f.express;

interface Props { open: boolean; onOpenChange: (o: boolean) => void; schedule: any | null }

export function StopAddonsDialog({ open, onOpenChange, schedule }: Props) {
  const { data: cases = [] } = useLdCases();
  const { data: workTypes = [] } = useLdWorkTypes();
  const update = useUpdateLdCase();
  const stopCases = useMemo(() => {
    if (!schedule) return [];
    const nums = caseNumbersFromNotes(schedule.notes);
    return (cases as any[]).filter((c) => nums.includes(String(c.case_number)));
  }, [cases, schedule]);
  const [fees, setFees] = useState<Record<string, Fees>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setFees(Object.fromEntries(stopCases.map((c) => [c.id, feesOf(c)])));
  }, [open, stopCases]);

  const gmPrice = Number((workTypes as any[]).find((w) => w.name?.toLowerCase().includes("gingival"))?.base_price) || 0;
  const set = (id: string, patch: Partial<Fees>) => setFees((p) => ({ ...p, [id]: { ...p[id], ...patch } }));

  const save = async () => {
    setSaving(true);
    try {
      for (const c of stopCases) {
        const f = fees[c.id]; if (!f) continue;
        await update.mutateAsync({
          id: c.id,
          gingival_masking: f.gingival, gingival_masking_cost: f.gingival ? f.gingivalCost : 0,
          clasp_units: f.claspUnits, clasp_cost: f.claspCost,
          courier_amount: f.courier, express_surcharge: f.express,
        } as any);
      }
      toast.success("Charges saved");
      onOpenChange(false);
    } catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  const num = (v: string) => Math.max(0, Number(v) || 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Add-ons & charges</DialogTitle></DialogHeader>
        {stopCases.length === 0 ? (
          <p className="text-sm text-muted-foreground">No cases found on this stop. Add charges from the case itself on the Cases page.</p>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">Charges are saved on each case separately. You can tick more than one.</p>
            {stopCases.map((c) => {
              const f = fees[c.id]; if (!f) return null;
              return (
                <div key={c.id} className="rounded-lg border p-3 space-y-3">
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="font-semibold">Case {c.case_number}</span>
                    <span className="text-muted-foreground truncate min-w-0">{c.patient_name || ""}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 shrink-0">
                      <Checkbox id={`gm-${c.id}`} checked={f.gingival}
                        onCheckedChange={(v) => set(c.id, { gingival: !!v, gingivalCost: v && !f.gingivalCost ? gmPrice : f.gingivalCost })} />
                      <Label htmlFor={`gm-${c.id}`} className="text-sm cursor-pointer">Gingival masking</Label>
                    </div>
                    {f.gingival && <Input type="number" min={0} className="text-base" value={f.gingivalCost} onChange={(e) => set(c.id, { gingivalCost: num(e.target.value) })} placeholder="Cost (₦)" />}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label className="text-xs">Clasps (units)</Label><Input type="number" min={0} className="text-base" value={f.claspUnits} onChange={(e) => set(c.id, { claspUnits: num(e.target.value) })} /></div>
                    <div><Label className="text-xs">Cost per clasp (₦)</Label><Input type="number" min={0} className="text-base" value={f.claspCost} onChange={(e) => set(c.id, { claspCost: num(e.target.value) })} /></div>
                    <div><Label className="text-xs">Courier charge (₦)</Label><Input type="number" min={0} className="text-base" value={f.courier} onChange={(e) => set(c.id, { courier: num(e.target.value) })} /></div>
                    <div><Label className="text-xs">Express surcharge (₦)</Label><Input type="number" min={0} className="text-base" value={f.express} onChange={(e) => set(c.id, { express: num(e.target.value) })} /></div>
                  </div>
                  <p className="text-xs text-right">Extra charges: <span className="font-semibold tabular-nums">₦{total(f).toLocaleString()}</span></p>
                </div>
              );
            })}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving || stopCases.length === 0}>{saving ? "Saving…" : "Save charges"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
