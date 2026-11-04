import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Table2, CalendarClock } from "lucide-react";
import { format } from "date-fns";
import { useLdWorkTypes, useCreateLdWorkType, useUpdateLdWorkType } from "@/hooks/useLabDashboard";
import { CLINICAL_DOMAINS, PRICE_TIER_LABELS, formatNaira } from "@/lib/ld-phase3";
import { PriceMatrixEditor } from "@/components/lab-dashboard/catalogue/PriceMatrixEditor";
import { PriceHistoryDialog } from "@/components/lab-dashboard/catalogue/PriceHistoryDialog";
import { useLdWorkTypePrices } from "@/hooks/useLdWorkTypePrices";
import { priceOnDate, priceStatus } from "@/lib/ld-price-history";

const fmtDate = (d: string) => format(new Date(d + "T00:00:00"), "MMM dd, yyyy");

export default function LdWorkTypesPage() {
  const { data: workTypes = [], isLoading } = useLdWorkTypes();
  const { data: prices = [] } = useLdWorkTypePrices();
  const today = format(new Date(), "yyyy-MM-dd");
  const [historyWt, setHistoryWt] = useState<any>(null);
  const createWt = useCreateLdWorkType();
  const updateWt = useUpdateLdWorkType();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editWt, setEditWt] = useState<any>(null);
  const [domain, setDomain] = useState<string>("all");
  const [matrixWt, setMatrixWt] = useState<any>(null);
  const domainStats = useMemo(() => CLINICAL_DOMAINS.map((d) => {
    const list = (workTypes as any[]).filter((w) => (w.domain || "fixed") === d.value);
    return { ...d, count: list.length, active: list.filter((w) => w.is_active).length };
  }), [workTypes]);
  const shown = domain === "all" ? workTypes : (workTypes as any[]).filter((w) => (w.domain || "fixed") === domain);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const allocRaw = fd.get("allocation_price") as string;
    const values = {
      name: fd.get("name") as string,
      category: fd.get("category") as string,
      description: fd.get("description") as string,
      base_price: Number(fd.get("base_price") || 0),
      allocation_price: allocRaw && allocRaw.trim() !== "" ? Number(allocRaw) : null,
      estimated_days: Number(fd.get("estimated_days") || 3),
      is_active: fd.get("is_active") === "on",
      requires_external_lab: fd.get("requires_external_lab") === "on",
      domain: (fd.get("domain") as string) || "fixed",
      per_unit: fd.get("per_unit") === "on",
      min_units: Math.max(1, Number(fd.get("min_units") || 1)),
    };
    if (editWt) {
      updateWt.mutate({ id: editWt.id, ...values }, { onSuccess: () => { setDialogOpen(false); setEditWt(null); } });
    } else {
      createWt.mutate(values, { onSuccess: () => setDialogOpen(false) });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Restoration Services</h1>
          <p className="text-sm text-muted-foreground">Services by clinical domain, with tier price schedules and unit rules</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditWt(null); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-1" /> Add Work Type</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editWt ? "Edit Work Type" : "Add Work Type"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2"><Label>Name *</Label><Input name="name" required defaultValue={editWt?.name || ""} /></div>
                <div>
                  <Label>Category</Label>
                  <select name="category" className="w-full border rounded-md p-2 text-sm bg-background" defaultValue={editWt?.category || "general"}>
                    <option value="general">General</option>
                    <option value="crown_bridge">Crown & Bridge</option>
                    <option value="orthodontics">Orthodontics</option>
                    <option value="implant">Implant</option>
                    <option value="denture">Denture</option>
                    <option value="ceramic">Ceramic</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <Label>Base Price (₦)</Label>
                  <Input name="base_price" type="number" step="0.01" defaultValue={editWt?.base_price || 0} />
                  {editWt && <p className="text-[11px] text-muted-foreground mt-1">To change the price from a specific date without affecting past orders, use Price History.</p>}
                </div>
                <div><Label>Est. Days</Label><Input name="estimated_days" type="number" defaultValue={editWt?.estimated_days || 3} /></div>
                <div>
                  <Label>Clinical domain</Label>
                  <select name="domain" className="w-full border rounded-md p-2 text-sm bg-background" defaultValue={editWt?.domain || "fixed"}>
                    {CLINICAL_DOMAINS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
                <div><Label>Minimum units</Label><Input name="min_units" type="number" min={1} defaultValue={editWt?.min_units || 1} /></div>
                <div className="col-span-2 flex items-center justify-between rounded-md border p-3">
                  <div>
                    <Label>Charge per unit</Label>
                    <p className="text-[11px] text-muted-foreground">For bridges and multi-unit work: price × number of units, never below the minimum.</p>
                  </div>
                  <Switch name="per_unit" defaultChecked={editWt?.per_unit ?? false} />
                </div>
                <div className="col-span-2 rounded-md border-2 border-destructive/40 bg-destructive/5 p-3 space-y-1">
                  <Label className="text-destructive font-semibold">Allocation Price (₦) — optional</Label>
                  <Input name="allocation_price" type="number" step="0.01" defaultValue={editWt?.allocation_price ?? ""} placeholder="Leave blank to use Base Price" />
                  <p className="text-[11px] text-muted-foreground">Used <strong>only</strong> for staff % allocation & salary calculations. Invoices keep using the Base Price.</p>
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <Label>Active</Label>
                  <Switch name="is_active" defaultChecked={editWt?.is_active ?? true} />
                </div>
                <div className="col-span-2 flex items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary/5 p-3">
                  <div>
                    <Label className="font-semibold">Requires External Lab</Label>
                    <p className="text-[11px] text-muted-foreground">If ON, staff must pick an External Lab when creating a case with this work type (e.g. Zirconia Crown).</p>
                  </div>
                  <Switch name="requires_external_lab" defaultChecked={editWt?.requires_external_lab ?? false} />
                </div>
                <div className="col-span-2"><Label>Description</Label><Input name="description" defaultValue={editWt?.description || ""} /></div>
              </div>
              <Button type="submit" className="w-full">{editWt ? "Update" : "Add Work Type"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {domainStats.map((d) => (
          <button
            key={d.value}
            type="button"
            onClick={() => setDomain(domain === d.value ? "all" : d.value)}
            className={`rounded-lg border p-4 text-left transition-colors ${domain === d.value ? "border-primary bg-primary/5" : "border-border/60 bg-card hover:bg-muted/30"}`}
          >
            <p className="text-sm text-muted-foreground">{d.label}</p>
            <p className="text-2xl font-semibold">{d.count}</p>
            <p className="text-xs text-muted-foreground">{d.active} active services</p>
          </button>
        ))}
      </div>

      <Card className="border-border/50">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="text-left p-3 font-medium text-muted-foreground">Name</th>
                  <th className="text-left p-3 font-medium text-muted-foreground">Domain</th>
                  <th className="text-right p-3 font-medium text-muted-foreground">Base Price</th>
                  <th className="text-left p-3 font-medium text-muted-foreground">Tier prices</th>
                  <th className="text-right p-3 font-medium text-muted-foreground">Min units</th>
                  <th className="text-right p-3 font-medium text-muted-foreground">Est. Days</th>
                  <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-right p-3 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">Loading...</td></tr>
                ) : !shown.length ? (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No services in this group yet. Add one with “Add Work Type”.</td></tr>
                ) : (shown as any[]).map((w: any) => {
                  const tiers = Object.entries((w.tier_prices || {}) as Record<string, number>);
                  return (
                  <tr key={w.id} className="border-b border-border/30 hover:bg-muted/20">
                    <td className="p-3 font-medium">{w.name} {w.requires_external_lab && <Badge variant="outline" className="ml-1 text-[10px] border-primary/50 text-primary">Ext Lab Required</Badge>}</td>
                    <td className="p-3 text-xs">{CLINICAL_DOMAINS.find((d) => d.value === (w.domain || "fixed"))?.label}</td>
                    <td className="p-3 text-right">
                      {(() => {
                        const cur = priceOnDate(prices, w.id, today);
                        const next = prices
                          .filter((p) => p.work_type_id === w.id && priceStatus(p, today) === "scheduled")
                          .sort((a, b) => a.effective_from.localeCompare(b.effective_from))[0];
                        return (
                          <div className="flex flex-col items-end gap-0.5">
                            <span>{formatNaira(cur ? cur.base_price : w.base_price)}</span>
                            {cur && <span className="text-[10px] text-muted-foreground">From {fmtDate(cur.effective_from)}</span>}
                            {next && (
                              <Badge variant="outline" className="text-[10px] whitespace-nowrap">
                                Scheduled {formatNaira(next.base_price)} · {fmtDate(next.effective_from)}
                              </Badge>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="p-3 text-xs">
                      {tiers.length ? tiers.map(([k, v]) => (
                        <Badge key={k} variant="secondary" className="mr-1 mb-1 text-[10px]">{(PRICE_TIER_LABELS as any)[k] || k}: {formatNaira(v)}</Badge>
                      )) : <span className="text-muted-foreground">Standard only</span>}
                    </td>
                    <td className="p-3 text-right">{w.per_unit ? w.min_units : "—"}</td>
                    <td className="p-3 text-right">{w.estimated_days}</td>
                    <td className="p-3"><Badge variant={w.is_active ? "default" : "secondary"}>{w.is_active ? "Active" : "Inactive"}</Badge></td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Price history" aria-label="Price history" onClick={() => setHistoryWt(w)}><CalendarClock className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Price schedule" onClick={() => setMatrixWt(w)}><Table2 className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Edit" onClick={() => { setEditWt(w); setDialogOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      <PriceMatrixEditor workType={matrixWt} onClose={() => setMatrixWt(null)} />
      <PriceHistoryDialog workType={historyWt} prices={prices} onClose={() => setHistoryWt(null)} />
    </div>
  );
}
