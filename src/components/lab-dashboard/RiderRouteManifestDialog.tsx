import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowDown, ArrowUp, Printer } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { useAddLdPickupSchedule } from "@/hooks/useLdExtendedFeatures";
import type { DispatchRider } from "@/hooks/useDispatchRiders";
import { escapeHtml, openPrintWindow } from "@/lib/print-document";

export interface ManifestStop { client_id: string | null; clinic: string; cases: { id: string; case_number: string; patient_name?: string | null }[]; packages: number }

/** Groups selected cases into one stop per clinic, keeping first-seen order. */
export function buildStops(cases: any[]): ManifestStop[] {
  const map = new Map<string, ManifestStop>();
  for (const c of cases) {
    const key = c.client_id || "none";
    if (!map.has(key)) map.set(key, { client_id: c.client_id ?? null, clinic: c.client?.clinic_name || "Unknown clinic", cases: [], packages: 0 });
    const stop = map.get(key)!;
    stop.cases.push({ id: c.id, case_number: c.case_number, patient_name: c.patient_name });
    stop.packages = stop.cases.length;
  }
  return [...map.values()];
}

interface Props { open: boolean; onOpenChange: (o: boolean) => void; cases: any[]; riders: DispatchRider[]; onDone: () => void }

export function RiderRouteManifestDialog({ open, onOpenChange, cases, riders, onDone }: Props) {
  const add = useAddLdPickupSchedule();
  const initial = useMemo(() => buildStops(cases), [cases]);
  const [stops, setStops] = useState<ManifestStop[]>(initial);
  const [rider, setRider] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) setStops(initial); }, [open, initial]);
  const ref = useMemo(() => `M-${format(new Date(), "yyMMdd-HHmm")}`, [open]);

  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= stops.length) return;
    const next = [...stops]; [next[i], next[j]] = [next[j], next[i]]; setStops(next);
  };
  const setPackages = (i: number, v: number) => setStops(stops.map((s, k) => (k === i ? { ...s, packages: Math.max(1, v || 1) } : s)));

  const print = () => {
    const rows = stops.map((s, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(s.clinic)}</td><td>${escapeHtml(s.cases.map((c) => c.case_number).join(", "))}</td><td class="num">${s.packages}</td><td style="width:160px"></td><td style="width:90px"></td></tr>`).join("");
    const ok = openPrintWindow(`Route manifest ${ref}`, `
      <header><h1>Rider Route Manifest ${escapeHtml(ref)}</h1><p>${escapeHtml(date)} · Rider: ${escapeHtml(rider || "—")} · ${escapeHtml(phone || "")}</p></header>
      <table><thead><tr><th>#</th><th>Clinic</th><th>Cases</th><th class="num">Packages</th><th>Received by (sign)</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="total">Total packages: ${stops.reduce((a, s) => a + s.packages, 0)}</div>`);
    if (!ok) toast.error("Allow pop-ups to print");
  };

  const save = async () => {
    if (!rider.trim()) return toast.error("Enter the rider's name");
    setSaving(true);
    try {
      for (const [i, s] of stops.entries()) {
        await add.mutateAsync({
          client_id: s.client_id, pickup_date: date, pickup_time: null, pickup_type: "delivery",
          driver_name: rider, driver_phone: phone || null, status: "scheduled", estimated_cases: s.cases.length,
          notes: `Manifest ${ref} · stop ${i + 1}/${stops.length} · ${s.packages} package(s) · cases ${s.cases.map((c) => c.case_number).join(", ")}`,
          completed_at: null, created_by: null,
        } as any);
      }
      toast.success(`Route ${ref} created with ${stops.length} stop(s)`);
      onDone();
    } catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Route manifest {ref}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label>Rider</Label>
            {riders.length > 0 ? (
              <Select value={rider} onValueChange={setRider}>
                <SelectTrigger><SelectValue placeholder="Choose rider" /></SelectTrigger>
                <SelectContent>{riders.map((r) => <SelectItem key={r.user_id} value={r.full_name}>{r.full_name}</SelectItem>)}</SelectContent>
              </Select>
            ) : <Input value={rider} onChange={(e) => setRider(e.target.value)} placeholder="Rider name" />}
          </div>
          <div><Label>Rider phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <div><Label>Date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        </div>
        <div className="space-y-2 mt-2">
          {stops.map((s, i) => (
            <div key={s.client_id ?? i} className="flex items-center gap-3 rounded-md border p-3">
              <span className="font-semibold w-6">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{s.clinic}</p>
                <p className="text-xs text-muted-foreground truncate">{s.cases.map((c) => c.case_number).join(", ")}</p>
              </div>
              <div className="w-20"><Input type="number" min={1} value={s.packages} onChange={(e) => setPackages(i, Number(e.target.value))} aria-label="Packages" /></div>
              <Button size="icon" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => move(i, 1)} disabled={i === stops.length - 1} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={print} className="gap-2"><Printer className="h-4 w-4" /> Print manifest</Button>
          <Button onClick={save} disabled={saving}>Create route</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
