import { useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { addons, type LdAddon } from "@/hooks/useLdPhase3";
import { formatNaira } from "@/lib/ld-phase3";
import { toast } from "sonner";

const KINDS = [
  { value: "rush", label: "Rush / express" },
  { value: "material", label: "Material upgrade" },
  { value: "characterization", label: "Characterization" },
  { value: "implant", label: "Implant component" },
  { value: "model", label: "Model / split cast" },
  { value: "other", label: "Other" },
];
const empty = { name: "", kind: "rush", amount: 0, is_percent: false, is_active: true, notes: "" };

export default function LdAddonsPage() {
  const { data = [], isLoading } = addons.useList();
  const save = addons.useSave();
  const remove = addons.useRemove();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>(empty);

  const submit = () => {
    if (!form.name.trim()) return toast.error("Name is required");
    save.mutate({ ...form, amount: Number(form.amount) || 0 }, { onSuccess: () => { toast.success("Saved"); setOpen(false); } });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Add-ons & Surcharges" description="Rush fees, material upgrades and extra charges added to cases">
        <Button className="gap-2" onClick={() => { setForm(empty); setOpen(true); }}><Plus className="h-4 w-4" /> Add charge</Button>
      </PageHeader>
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-muted/30 text-muted-foreground">
              <th className="text-left p-3 font-medium">Name</th><th className="text-left p-3 font-medium">Type</th>
              <th className="text-right p-3 font-medium">Charge</th><th className="text-left p-3 font-medium">Status</th><th className="p-3" />
            </tr></thead>
            <tbody>
              {isLoading ? <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Loading…</td></tr>
                : !data.length ? <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No charges yet. Add a rush fee or material upgrade to start.</td></tr>
                : data.map((a: LdAddon) => (
                  <tr key={a.id} className="border-b last:border-0">
                    <td className="p-3 font-medium">{a.name}{a.notes && <p className="text-xs text-muted-foreground font-normal">{a.notes}</p>}</td>
                    <td className="p-3 text-xs">{KINDS.find((k) => k.value === a.kind)?.label || a.kind}</td>
                    <td className="p-3 text-right font-medium">{a.is_percent ? `+${a.amount}%` : formatNaira(a.amount)}</td>
                    <td className="p-3"><Badge variant={a.is_active ? "default" : "secondary"}>{a.is_active ? "Active" : "Off"}</Badge></td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setForm({ ...a, notes: a.notes || "" }); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => confirm("Delete this charge?") && remove.mutate(a.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{form.id ? "Edit charge" : "Add charge"}</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. 24-hour rush" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Type</Label>
                <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>{form.is_percent ? "Percent (%)" : "Amount (₦)"}</Label><Input type="number" min={0} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
            </div>
            <div className="flex items-center justify-between"><Label>Charge as a % of case fee</Label><Switch checked={form.is_percent} onCheckedChange={(v) => setForm({ ...form, is_percent: v })} /></div>
            <div className="flex items-center justify-between"><Label>Active</Label><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /></div>
            <div><Label>Notes</Label><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={submit} disabled={save.isPending}>Save charge</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
