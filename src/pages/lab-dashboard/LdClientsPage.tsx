import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Pencil, Trash2, Eye, X } from "lucide-react";
import { format } from "date-fns";
import { useLdClients, useCreateLdClient, useUpdateLdClient, useDeleteLdClient, useLdInvoices, useLdCases } from "@/hooks/useLabDashboard";
import { useAuth } from "@/hooks/useAuth";
import { agingBucket, balanceDue, isCreditStopped } from "@/lib/ld-phase4";

const SCANNERS = ["3Shape", "iTero", "Medit", "Carestream", "Sirona"];
type Doctor = { name: string; phone?: string; contact_pref?: string; occlusion?: string; contacts?: string; margin?: string; notes?: string };
const naira = (n: number) => `₦${Math.round(n).toLocaleString()}`;

function ClientFormDialog({ open, onOpenChange, client, clients, isAdmin }: { open: boolean; onOpenChange: (o: boolean) => void; client: any; clients: any[]; isAdmin: boolean }) {
  const create = useCreateLdClient();
  const update = useUpdateLdClient();
  const [f, setF] = useState<any>(null);
  const v = f ?? {
    clinic_name: client?.clinic_name ?? "", doctor_name: client?.doctor_name ?? "", clinic_code: client?.clinic_code ?? "",
    phone: client?.phone ?? "", email: client?.email ?? "", address: client?.address ?? "", notes: client?.notes ?? "",
    dso_name: client?.dso_name ?? "", parent_client_id: client?.parent_client_id ?? "",
    scanner_ids: client?.scanner_ids ?? {}, payment_terms_days: client?.payment_terms_days ?? 30,
    credit_limit: client?.credit_limit ?? 0, credit_hold: client?.credit_hold ?? false, doctors: (client?.doctors ?? []) as Doctor[],
  };
  const set = (k: string, val: any) => setF({ ...v, [k]: val });
  const close = (o: boolean) => { if (!o) setF(null); onOpenChange(o); };
  const save = () => {
    if (!v.clinic_name || !v.doctor_name) return;
    const payload = { ...v, parent_client_id: v.parent_client_id || null, payment_terms_days: Number(v.payment_terms_days) || 0, credit_limit: Number(v.credit_limit) || 0 };
    if (!isAdmin && client) delete payload.phone;
    const done = { onSuccess: () => close(false) };
    client ? update.mutate({ id: client.id, ...payload }, done) : create.mutate(payload, done);
  };
  const setDoc = (i: number, k: keyof Doctor, val: string) => set("doctors", v.doctors.map((d: Doctor, j: number) => (j === i ? { ...d, [k]: val } : d)));

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{client ? "Edit Client" : "Add Client"}</DialogTitle></DialogHeader>
        <Tabs defaultValue="basic">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="basic">Basics</TabsTrigger>
            <TabsTrigger value="dso">Group (DSO)</TabsTrigger>
            <TabsTrigger value="scanners">Scanners</TabsTrigger>
            <TabsTrigger value="credit">Credit</TabsTrigger>
            <TabsTrigger value="doctors">Doctors</TabsTrigger>
          </TabsList>
          <TabsContent value="basic" className="grid grid-cols-2 gap-3 pt-2">
            <div className="col-span-2"><Label>Clinic Name *</Label><Input value={v.clinic_name} onChange={(e) => set("clinic_name", e.target.value)} /></div>
            <div><Label>Main Doctor *</Label><Input value={v.doctor_name} onChange={(e) => set("doctor_name", e.target.value)} /></div>
            <div><Label>Clinic Code</Label><Input value={v.clinic_code} onChange={(e) => set("clinic_code", e.target.value)} /></div>
            <div><Label>Phone</Label><Input value={v.phone} disabled={!isAdmin && !!client} placeholder={isAdmin ? "" : "Admin only"} onChange={(e) => set("phone", e.target.value)} /></div>
            <div><Label>Email</Label><Input type="email" value={v.email} onChange={(e) => set("email", e.target.value)} /></div>
            <div className="col-span-2"><Label>Address</Label><Input value={v.address} onChange={(e) => set("address", e.target.value)} /></div>
            <div className="col-span-2"><Label>Notes</Label><Input value={v.notes} onChange={(e) => set("notes", e.target.value)} /></div>
          </TabsContent>
          <TabsContent value="dso" className="grid grid-cols-2 gap-3 pt-2">
            <div><Label>Group / DSO name</Label><Input value={v.dso_name} onChange={(e) => set("dso_name", e.target.value)} placeholder="Leave empty if independent" /></div>
            <div>
              <Label>Head office (parent clinic)</Label>
              <Select value={v.parent_client_id || "none"} onValueChange={(x) => set("parent_client_id", x === "none" ? "" : x)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {clients.filter((c) => c.id !== client?.id).map((c) => <SelectItem key={c.id} value={c.id}>{c.clinic_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </TabsContent>
          <TabsContent value="scanners" className="grid grid-cols-2 gap-3 pt-2">
            {SCANNERS.map((s) => (
              <div key={s}><Label>{s} ID</Label><Input value={v.scanner_ids?.[s] ?? ""} onChange={(e) => set("scanner_ids", { ...v.scanner_ids, [s]: e.target.value })} /></div>
            ))}
          </TabsContent>
          <TabsContent value="credit" className="grid grid-cols-2 gap-3 pt-2">
            <div><Label>Payment terms (days)</Label><Input type="number" value={v.payment_terms_days} onChange={(e) => set("payment_terms_days", e.target.value)} /></div>
            <div><Label>Credit limit (₦, 0 = none)</Label><Input type="number" value={v.credit_limit} onChange={(e) => set("credit_limit", e.target.value)} /></div>
            <div className="col-span-2 flex items-center gap-3"><Switch checked={v.credit_hold} onCheckedChange={(x) => set("credit_hold", x)} /><Label>Hard credit stop — put this clinic on hold</Label></div>
          </TabsContent>
          <TabsContent value="doctors" className="space-y-3 pt-2">
            {v.doctors.map((d: Doctor, i: number) => (
              <Card key={i} className="border-border/50"><CardContent className="p-3 grid grid-cols-2 gap-2">
                <div><Label>Name</Label><Input value={d.name} onChange={(e) => setDoc(i, "name", e.target.value)} /></div>
                <div className="flex items-end gap-2"><div className="flex-1"><Label>Phone</Label><Input value={d.phone ?? ""} onChange={(e) => setDoc(i, "phone", e.target.value)} /></div>
                  <Button variant="ghost" size="icon" onClick={() => set("doctors", v.doctors.filter((_: any, j: number) => j !== i))}><X className="h-4 w-4" /></Button></div>
                <div><Label>Occlusion</Label><Input value={d.occlusion ?? ""} onChange={(e) => setDoc(i, "occlusion", e.target.value)} placeholder="e.g. Light contact" /></div>
                <div><Label>Contacts</Label><Input value={d.contacts ?? ""} onChange={(e) => setDoc(i, "contacts", e.target.value)} placeholder="e.g. Tight" /></div>
                <div><Label>Margin</Label><Input value={d.margin ?? ""} onChange={(e) => setDoc(i, "margin", e.target.value)} placeholder="e.g. Chamfer" /></div>
                <div><Label>Contact by</Label><Input value={d.contact_pref ?? ""} onChange={(e) => setDoc(i, "contact_pref", e.target.value)} placeholder="WhatsApp / call" /></div>
                <div className="col-span-2"><Label>Other preferences</Label><Textarea rows={2} value={d.notes ?? ""} onChange={(e) => setDoc(i, "notes", e.target.value)} /></div>
              </CardContent></Card>
            ))}
            <Button variant="outline" size="sm" onClick={() => set("doctors", [...v.doctors, { name: "" }])}><Plus className="h-4 w-4 mr-1" />Add doctor</Button>
          </TabsContent>
        </Tabs>
        <Button className="w-full" onClick={save} disabled={create.isPending || update.isPending || !v.clinic_name || !v.doctor_name}>{client ? "Update" : "Add Client"}</Button>
      </DialogContent>
    </Dialog>
  );
}

function ClientAccount360Drawer({ client, onClose, invoices, cases, clients }: { client: any; onClose: () => void; invoices: any[]; cases: any[]; clients: any[] }) {
  const inv = invoices.filter((i) => i.client_id === client?.id);
  const cs = cases.filter((c) => c.client_id === client?.id);
  const outstanding = inv.reduce((s, i) => s + balanceDue(i), 0);
  const billed = inv.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const paid = inv.reduce((s, i) => s + Number(i.amount_paid || 0), 0);
  const parent = clients.find((c) => c.id === client?.parent_client_id);
  return (
    <Sheet open={!!client} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        {client && <>
          <SheetHeader><SheetTitle>{client.clinic_name}</SheetTitle></SheetHeader>
          <Tabs defaultValue="summary" className="mt-4">
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="summary">Summary</TabsTrigger><TabsTrigger value="setup">Setup</TabsTrigger>
              <TabsTrigger value="doctors">Doctors</TabsTrigger><TabsTrigger value="cases">Cases</TabsTrigger>
              <TabsTrigger value="statements">Statements</TabsTrigger>
            </TabsList>
            <TabsContent value="summary" className="grid grid-cols-2 gap-3 pt-2">
              {[["Billed", naira(billed)], ["Paid", naira(paid)], ["Outstanding", naira(outstanding)], ["Credit limit", client.credit_limit ? naira(client.credit_limit) : "None"], ["Active cases", cs.filter((c) => c.status !== "delivered").length], ["Total cases", cs.length]].map(([l, val]) => (
                <Card key={l as string} className="border-border/50"><CardContent className="p-3"><p className="text-xs text-muted-foreground">{l}</p><p className="text-lg font-semibold">{val}</p></CardContent></Card>
              ))}
              {isCreditStopped(outstanding, Number(client.credit_limit || 0), client.credit_hold) && <p className="col-span-2 text-sm text-destructive">On credit stop — check before starting new work.</p>}
            </TabsContent>
            <TabsContent value="setup" className="space-y-2 pt-2 text-sm">
              <p><span className="text-muted-foreground">Group:</span> {client.dso_name || "Independent"}{parent ? ` · Head office: ${parent.clinic_name}` : ""}</p>
              <p><span className="text-muted-foreground">Terms:</span> {client.payment_terms_days ?? 30} days</p>
              <p><span className="text-muted-foreground">Scanners:</span> {Object.entries(client.scanner_ids || {}).filter(([, x]) => x).map(([k, x]) => `${k}: ${x}`).join(" · ") || "None"}</p>
              <p><span className="text-muted-foreground">Address:</span> {client.address || "—"}</p>
            </TabsContent>
            <TabsContent value="doctors" className="space-y-2 pt-2">
              {!(client.doctors || []).length && <p className="text-sm text-muted-foreground">No doctor profiles yet.</p>}
              {(client.doctors || []).map((d: Doctor, i: number) => (
                <Card key={i} className="border-border/50"><CardContent className="p-3 text-sm space-y-1">
                  <p className="font-medium">{d.name}</p>
                  <p className="text-muted-foreground">Occlusion: {d.occlusion || "—"} · Contacts: {d.contacts || "—"} · Margin: {d.margin || "—"}</p>
                  {d.notes && <p>{d.notes}</p>}
                </CardContent></Card>
              ))}
            </TabsContent>
            <TabsContent value="cases" className="pt-2">
              <table className="w-full text-sm"><tbody>
                {cs.slice(0, 50).map((c) => <tr key={c.id} className="border-b border-border/30"><td className="p-2 font-mono text-xs">{c.case_number}</td><td className="p-2">{c.patient_name}</td><td className="p-2">{c.work_type_name}</td><td className="p-2"><Badge variant="outline">{c.status}</Badge></td></tr>)}
              </tbody></table>
              {!cs.length && <p className="text-sm text-muted-foreground">No cases.</p>}
            </TabsContent>
            <TabsContent value="statements" className="pt-2">
              <table className="w-full text-sm"><tbody>
                {inv.map((i) => <tr key={i.id} className="border-b border-border/30"><td className="p-2 font-mono text-xs">{i.invoice_number}</td><td className="p-2">{format(new Date(i.invoice_date), "dd MMM yy")}</td><td className="p-2 text-right">{naira(i.total_amount)}</td><td className="p-2 text-right">{naira(balanceDue(i))}</td></tr>)}
              </tbody></table>
              {!inv.length && <p className="text-sm text-muted-foreground">No invoices.</p>}
            </TabsContent>
          </Tabs>
        </>}
      </SheetContent>
    </Sheet>
  );
}

export default function LdClientsPage() {
  const { data: clients = [], isLoading } = useLdClients();
  const { data: invoices = [] } = useLdInvoices();
  const { data: cases = [] } = useLdCases();
  const deleteClient = useDeleteLdClient();
  const { roles } = useAuth();
  const isAdmin = roles.includes("admin") || roles.includes("lab_manager");
  const maskPhone = (phone: string | null) => (!phone ? "—" : isAdmin ? phone : "xxxxxxxxx");

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editClient, setEditClient] = useState<any>(null);
  const [viewClient, setViewClient] = useState<any>(null);

  const flags = useMemo(() => {
    const today = new Date();
    const m = new Map<string, { outstanding: number; aged: boolean }>();
    for (const i of invoices as any[]) {
      if (!i.client_id || balanceDue(i) <= 0) continue;
      const cur = m.get(i.client_id) ?? { outstanding: 0, aged: false };
      cur.outstanding += balanceDue(i);
      const b = agingBucket(i.due_date, i.invoice_date, today);
      if (b === "61_90" || b === "90_plus") cur.aged = true;
      m.set(i.client_id, cur);
    }
    return m;
  }, [invoices]);

  const filtered = clients.filter((c: any) =>
    !search || c.clinic_name?.toLowerCase().includes(search.toLowerCase()) || c.doctor_name?.toLowerCase().includes(search.toLowerCase()) || c.dso_name?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Clients</h1>
          <p className="text-sm text-muted-foreground">Clinics & doctors who send lab work</p>
        </div>
        <Button onClick={() => { setEditClient(null); setDialogOpen(true); }}><Plus className="h-4 w-4 mr-1" /> Add Client</Button>
      </div>
      <ClientFormDialog key={editClient?.id ?? "new"} open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditClient(null); }} client={editClient} clients={clients} isAdmin={isAdmin} />
      <ClientAccount360Drawer client={viewClient} onClose={() => setViewClient(null)} invoices={invoices} cases={cases} clients={clients} />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search clients..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <Card className="border-border/50">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  {["Clinic", "Doctor", "Code", "Phone", "Outstanding", "Flags", "Status"].map((h) => <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>)}
                  <th className="text-right p-3 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">Loading...</td></tr>
                ) : !filtered.length ? (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No clients found</td></tr>
                ) : filtered.map((c: any) => {
                  const fl = flags.get(c.id);
                  const stopped = isCreditStopped(fl?.outstanding ?? 0, Number(c.credit_limit || 0), c.credit_hold);
                  const scanners = Object.entries(c.scanner_ids || {}).filter(([, x]) => x).map(([k]) => k);
                  return (
                    <tr key={c.id} className="border-b border-border/30 hover:bg-muted/20">
                      <td className="p-3 font-medium">{c.clinic_name}</td>
                      <td className="p-3">{c.doctor_name}</td>
                      <td className="p-3 font-mono text-xs">{c.clinic_code || "—"}</td>
                      <td className="p-3 text-xs">{maskPhone(c.phone)}</td>
                      <td className="p-3">{fl ? naira(fl.outstanding) : "—"}</td>
                      <td className="p-3"><div className="flex flex-wrap gap-1">
                        {c.dso_name && <Badge variant="secondary">DSO: {c.dso_name}</Badge>}
                        {scanners.map((s) => <Badge key={s} variant="outline">{s}</Badge>)}
                        {fl?.aged && <Badge variant="destructive">60+ days late</Badge>}
                        {stopped && <Badge variant="destructive">Credit stop</Badge>}
                      </div></td>
                      <td className="p-3"><Badge variant={c.status === "active" ? "default" : "secondary"}>{c.status}</Badge></td>
                      <td className="p-3 text-right">
                        <div className="flex gap-1 justify-end">
                          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="View account" onClick={() => setViewClient(c)}><Eye className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Edit" onClick={() => { setEditClient(c); setDialogOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Client</AlertDialogTitle>
                                <AlertDialogDescription>Are you sure you want to delete {c.doctor_name} ({c.clinic_name})? This cannot be undone.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteClient.mutate(c.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
