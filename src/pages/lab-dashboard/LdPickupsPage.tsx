import { useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil } from "lucide-react";
import { pickups, type LdPickup } from "@/hooks/useLdPhase3";
import { useLdClients } from "@/hooks/useLabDashboard";
import { nextPickupStatus } from "@/lib/ld-phase3";
import { format } from "date-fns";
import { toast } from "sonner";

const STATUS_LABEL: Record<string, string> = { requested: "Requested", scheduled: "Requested", assigned: "Rider assigned", en_route: "On the way", collected: "Collected", completed: "Collected", cancelled: "Cancelled" };
const NEXT_LABEL: Record<string, string> = { assigned: "Assign rider", en_route: "Mark on the way", collected: "Mark collected" };
const today = () => format(new Date(), "yyyy-MM-dd");
const empty = { client_id: "", pickup_date: today(), pickup_time: "", pickup_type: "pickup", urgency: "normal", tray_count: 0, cast_count: 0, estimated_cases: 1, driver_name: "", driver_phone: "", notes: "", status: "requested" };

export default function LdPickupsPage() {
  const { data = [], isLoading } = pickups.useList();
  const { data: clients = [] } = useLdClients();
  const save = pickups.useSave();
  const [filter, setFilter] = useState<"open" | "today" | "done">("open");
  const [form, setForm] = useState<any>(null);

  const clientName = (id: string | null) => (clients as any[]).find((c) => c.id === id)?.clinic_name || "—";
  const isDone = (s: string) => ["collected", "completed", "cancelled"].includes(s);
  const rows = data.filter((p) => filter === "done" ? isDone(p.status) : filter === "today" ? p.pickup_date === today() && !isDone(p.status) : !isDone(p.status));

  const advance = (p: LdPickup) => {
    const next = nextPickupStatus(p.status === "scheduled" ? "requested" : p.status);
    if (!next) return;
    if (next === "assigned" && !p.driver_name) { setForm({ ...p, status: "assigned" }); return; }
    save.mutate({ id: p.id, status: next, ...(next === "collected" ? { completed_at: new Date().toISOString() } : {}) } as any, { onSuccess: () => toast.success(STATUS_LABEL[next]) });
  };
  const submit = () => {
    if (!form.client_id) return toast.error("Pick a clinic");
    if (form.status === "assigned" && !form.driver_name) return toast.error("Enter the rider's name");
    const { id, ...rest } = form;
    const payload = { ...rest, tray_count: Number(rest.tray_count), cast_count: Number(rest.cast_count), estimated_cases: Number(rest.estimated_cases) || null, pickup_time: rest.pickup_time || null };
    save.mutate({ id, ...payload }, { onSuccess: () => { toast.success("Pickup saved"); setForm(null); } });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Inbound Pickups" description="Clinic pickups of impressions, trays and casts waiting for a rider">
        <Button className="gap-2" onClick={() => setForm({ ...empty })}><Plus className="h-4 w-4" /> New pickup</Button>
      </PageHeader>
      <div className="flex gap-2">
        {([["open", "Open"], ["today", "Today"], ["done", "Done"]] as const).map(([k, l]) => (
          <Button key={k} size="sm" variant={filter === k ? "default" : "outline"} className="rounded-full" onClick={() => setFilter(k)}>{l}</Button>
        ))}
      </div>
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-muted/30 text-muted-foreground">
              <th className="text-left p-3 font-medium">Clinic</th><th className="text-left p-3 font-medium">When</th><th className="text-left p-3 font-medium">Items</th>
              <th className="text-left p-3 font-medium">Urgency</th><th className="text-left p-3 font-medium">Rider</th><th className="text-left p-3 font-medium">Status</th><th className="p-3" />
            </tr></thead>
            <tbody>
              {isLoading ? <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">Loading…</td></tr>
                : !rows.length ? <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No pickups here. Log a clinic request with “New pickup”.</td></tr>
                : rows.map((p) => {
                  const next = nextPickupStatus(p.status === "scheduled" ? "requested" : p.status);
                  return (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="p-3 font-medium">{clientName(p.client_id)}</td>
                      <td className="p-3 text-xs">{p.pickup_date}{p.pickup_time ? ` · ${p.pickup_time.slice(0, 5)}` : ""}</td>
                      <td className="p-3 text-xs">{p.tray_count} trays, {p.cast_count} casts{p.estimated_cases ? `, ~${p.estimated_cases} cases` : ""}</td>
                      <td className="p-3">{p.urgency === "urgent" ? <Badge variant="destructive">Urgent</Badge> : <Badge variant="secondary">Normal</Badge>}</td>
                      <td className="p-3 text-xs">{p.driver_name || "—"}{p.driver_phone ? <div className="text-muted-foreground">{p.driver_phone}</div> : null}</td>
                      <td className="p-3"><Badge variant="outline">{STATUS_LABEL[p.status] || p.status}</Badge></td>
                      <td className="p-3 text-right whitespace-nowrap">
                        {next && !isDone(p.status) && <Button size="sm" variant="outline" onClick={() => advance(p)}>{NEXT_LABEL[next]}</Button>}
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setForm({ ...p, driver_name: p.driver_name || "", driver_phone: p.driver_phone || "", notes: p.notes || "", pickup_time: p.pickup_time || "", client_id: p.client_id || "" })}><Pencil className="h-3.5 w-3.5" /></Button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{form?.id ? "Edit pickup" : "New pickup"}</DialogTitle></DialogHeader>
          {form && <div className="grid gap-3">
            <div><Label>Clinic *</Label>
              <Select value={form.client_id || undefined} onValueChange={(v) => setForm({ ...form, client_id: v })}>
                <SelectTrigger><SelectValue placeholder="Choose clinic" /></SelectTrigger>
                <SelectContent>{(clients as any[]).map((c) => <SelectItem key={c.id} value={c.id}>{c.clinic_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Date</Label><Input type="date" value={form.pickup_date} onChange={(e) => setForm({ ...form, pickup_date: e.target.value })} /></div>
              <div><Label>Time</Label><Input type="time" value={form.pickup_time} onChange={(e) => setForm({ ...form, pickup_time: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Trays</Label><Input type="number" min={0} value={form.tray_count} onChange={(e) => setForm({ ...form, tray_count: e.target.value })} /></div>
              <div><Label>Casts</Label><Input type="number" min={0} value={form.cast_count} onChange={(e) => setForm({ ...form, cast_count: e.target.value })} /></div>
              <div><Label>Cases</Label><Input type="number" min={0} value={form.estimated_cases ?? ""} onChange={(e) => setForm({ ...form, estimated_cases: e.target.value })} /></div>
            </div>
            <div><Label>Urgency</Label>
              <Select value={form.urgency} onValueChange={(v) => setForm({ ...form, urgency: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="normal">Normal</SelectItem><SelectItem value="urgent">Urgent</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Rider name</Label><Input value={form.driver_name} onChange={(e) => setForm({ ...form, driver_name: e.target.value })} /></div>
              <div><Label>Rider phone</Label><Input value={form.driver_phone} onChange={(e) => setForm({ ...form, driver_phone: e.target.value })} /></div>
            </div>
            <div><Label>Notes</Label><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>}
          <DialogFooter><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button onClick={submit} disabled={save.isPending}>Save pickup</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
