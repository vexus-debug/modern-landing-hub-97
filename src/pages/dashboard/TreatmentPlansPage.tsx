import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { SignaturePad } from "@/components/shared/SignaturePad";
import { NewTreatmentPlanDialog } from "@/components/patient-chart/NewTreatmentPlanDialog";
import { usePatients } from "@/hooks/usePatients";
import { useAllTreatmentPlans, useUpdateTreatmentPlan, useUpdatePlanProcedure } from "@/hooks/useTreatmentPlans";
import { useCreateInvoice } from "@/hooks/useInvoices";
import { toast } from "@/hooks/use-toast";
import {
  PLAN_STATUSES, PLAN_STATUS_LABEL, type PlanStatus, normalizePlanStatus, planTotals, lineCopay, groupByPhase, formatSurfaces,
} from "@/lib/phase2-clinical";
import { ClipboardList, Plus, Search, Receipt, CheckCircle2 } from "lucide-react";

const fmt = (v: number) => `₦${Math.round(v).toLocaleString()}`;

const STATUS_VARIANT: Record<PlanStatus, "default" | "secondary" | "outline" | "destructive"> = {
  draft: "outline", presented: "secondary", accepted: "default", in_progress: "default", completed: "secondary", declined: "destructive",
};

/** Clinic-wide hub; pass `patientId` to embed one patient's plans in Patient 360. */
export default function TreatmentPlansPage({ patientId }: { patientId?: string } = {}) {
  const { data: allPlans = [], isLoading } = useAllTreatmentPlans();
  const plans = useMemo(() => (patientId ? allPlans.filter((p: any) => p.patient_id === patientId) : allPlans), [allPlans, patientId]);
  const { data: patients = [] } = usePatients();
  const updatePlan = useUpdateTreatmentPlan();
  const updateProc = useUpdatePlanProcedure();
  const createInvoice = useCreateInvoice();

  const [tab, setTab] = useState<"all" | PlanStatus>("all");
  const [search, setSearch] = useState("");
  const [pickedPatientId, setNewPatientId] = useState("");
  const newPatientId = patientId || pickedPatientId;
  const [pickOpen, setPickOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [accepting, setAccepting] = useState<any>(null);
  const [signerName, setSignerName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: plans.length };
    plans.forEach((p: any) => { const s = normalizePlanStatus(p.status); c[s] = (c[s] || 0) + 1; });
    return c;
  }, [plans]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p: any) => {
      if (tab !== "all" && normalizePlanStatus(p.status) !== tab) return false;
      if (!q) return true;
      const name = `${p.patients?.first_name ?? ""} ${p.patients?.last_name ?? ""} ${p.name}`.toLowerCase();
      return name.includes(q);
    });
  }, [plans, tab, search]);

  const setStatus = (plan: any, status: PlanStatus, extra: Record<string, unknown> = {}) =>
    updatePlan.mutate({ id: plan.id, status, ...extra }, { onSuccess: () => toast({ title: `Plan marked ${PLAN_STATUS_LABEL[status]}` }) });

  const saveLine = (procId: string, field: "discount" | "insurance_coverage" | "phase", value: string) =>
    updateProc.mutate({ id: procId, [field]: Number(value) || (field === "phase" ? 1 : 0) });

  const convertToInvoice = (plan: any) => {
    const procs = plan.treatment_plan_procedures || [];
    if (!procs.length) return toast({ title: "Plan has no procedures", variant: "destructive" });
    createInvoice.mutate(
      {
        patient_id: plan.patient_id,
        discount_percent: 0,
        payment_method: "cash",
        amount_paid: 0,
        notes: `From treatment plan: ${plan.name}`,
        line_items: procs.map((p: any) => {
          const copay = lineCopay(p);
          const surf = formatSurfaces(p.surfaces);
          return {
            treatment_id: null,
            description: `${p.procedure_name}${p.tooth_number ? ` (#${p.tooth_number}${surf ? ` ${surf}` : ""})` : ""}`,
            quantity: 1,
            unit_price: copay,
            line_total: copay,
          };
        }),
      } as any,
      { onSuccess: () => toast({ title: "Invoice created", description: "Find it on the Billing page." }) },
    );
  };

  const confirmAccept = () => {
    if (!accepting || !signerName.trim() || !signature) return;
    setStatus(accepting, "accepted", {
      accepted_at: new Date().toISOString(),
      accepted_by_name: signerName.trim(),
      acceptance_signature: signature,
      consent_status: "signed",
      consent_date: new Date().toISOString(),
    });
    setAccepting(null); setSignerName(""); setSignature(null);
  };

  return (
    <div className="space-y-6">
      {patientId ? (
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium">Treatment Plans</h3>
          <Button size="sm" onClick={() => setNewOpen(true)}><Plus className="mr-2 h-4 w-4" /> New Plan</Button>
        </div>
      ) : (
        <PageHeader title="Treatment Plans" description="Every patient's planned treatment, from draft to completed">
          <Button size="sm" onClick={() => setPickOpen(true)}><Plus className="mr-2 h-4 w-4" /> New Plan</Button>
        </PageHeader>
      )}

      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="all">All ({counts.all || 0})</TabsTrigger>
            {PLAN_STATUSES.map((s) => (
              <TabsTrigger key={s} value={s}>{PLAN_STATUS_LABEL[s]} ({counts[s] || 0})</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative md:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search patient or plan" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No treatment plans" description="Create a plan to group a patient's procedures into phases." actionLabel="New Plan" onAction={() => (patientId ? setNewOpen(true) : setPickOpen(true))} />
      ) : (
        <div className="space-y-4">
          {filtered.map((plan: any) => {
            const status = normalizePlanStatus(plan.status);
            const procs = plan.treatment_plan_procedures || [];
            const totals = planTotals(procs);
            const editable = status === "draft" || status === "presented";
            return (
              <Card key={plan.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2 flex-wrap">
                        {plan.name}
                        <Badge variant={STATUS_VARIANT[status]}>{PLAN_STATUS_LABEL[status]}</Badge>
                      </CardTitle>
                      <Link to={`/dashboard/patients/${plan.patient_id}`} className="text-sm text-muted-foreground hover:text-foreground">
                        {plan.patients ? `${plan.patients.first_name} ${plan.patients.last_name}` : "Unknown patient"}
                      </Link>
                      {plan.accepted_by_name && (
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Accepted by {plan.accepted_by_name}
                          {plan.accepted_at ? ` on ${new Date(plan.accepted_at).toLocaleDateString()}` : ""}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {status === "draft" && <Button size="sm" variant="outline" onClick={() => setStatus(plan, "presented", { presented_at: new Date().toISOString() })}>Present</Button>}
                      {status === "presented" && <Button size="sm" onClick={() => setAccepting(plan)}>Accept</Button>}
                      {(status === "draft" || status === "presented") && <Button size="sm" variant="ghost" onClick={() => setStatus(plan, "declined")}>Decline</Button>}
                      {status === "accepted" && <Button size="sm" onClick={() => setStatus(plan, "in_progress")}>Start</Button>}
                      {status === "in_progress" && <Button size="sm" onClick={() => setStatus(plan, "completed")}>Complete</Button>}
                      {status === "declined" && <Button size="sm" variant="outline" onClick={() => setStatus(plan, "draft")}>Reopen</Button>}
                      {(status === "accepted" || status === "in_progress" || status === "completed") && (
                        <Button size="sm" variant="outline" disabled={createInvoice.isPending} onClick={() => convertToInvoice(plan)}>
                          <Receipt className="mr-1 h-3.5 w-3.5" /> Convert to Invoice
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {procs.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No procedures in this plan.</p>
                  ) : groupByPhase(procs).map(([phase, lines]) => (
                    <div key={phase} className="rounded-lg border border-border">
                      <div className="px-3 py-2 bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Phase {phase}</div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="text-xs text-muted-foreground">
                            <tr className="border-b border-border">
                              <th className="text-left p-2">Procedure</th><th className="text-left p-2">Tooth</th>
                              <th className="text-right p-2">Fee</th><th className="text-right p-2">Discount</th>
                              <th className="text-right p-2">Insurance</th><th className="text-right p-2">Patient pays</th>
                              {editable && <th className="text-right p-2">Phase</th>}
                            </tr>
                          </thead>
                          <tbody>
                            {(lines as any[]).map((p) => (
                              <tr key={p.id} className="border-b border-border last:border-0">
                                <td className="p-2">{p.procedure_name}</td>
                                <td className="p-2 text-muted-foreground">{p.tooth_number ? `#${p.tooth_number} ${formatSurfaces(p.surfaces)}` : "—"}</td>
                                <td className="p-2 text-right">{fmt(Number(p.estimated_cost) || 0)}</td>
                                {(["discount", "insurance_coverage"] as const).map((f) => (
                                  <td key={f} className="p-2 text-right">
                                    {editable ? (
                                      <Input type="number" min={0} className="h-8 w-24 ml-auto text-right" defaultValue={Number(p[f]) || 0}
                                        aria-label={f === "discount" ? "Discount" : "Insurance coverage"}
                                        onBlur={(e) => Number(e.target.value) !== Number(p[f] || 0) && saveLine(p.id, f, e.target.value)} />
                                    ) : fmt(Number(p[f]) || 0)}
                                  </td>
                                ))}
                                <td className="p-2 text-right font-medium">{fmt(lineCopay(p))}</td>
                                {editable && (
                                  <td className="p-2 text-right">
                                    <Input type="number" min={1} className="h-8 w-16 ml-auto text-right" defaultValue={p.phase || 1} aria-label="Phase"
                                      onBlur={(e) => Number(e.target.value) !== (p.phase || 1) && saveLine(p.id, "phase", e.target.value)} />
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                    <div><p className="text-xs text-muted-foreground">Total fees</p><p className="font-semibold">{fmt(totals.fees)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Discounts</p><p className="font-semibold">{fmt(totals.discount)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Insurance covers</p><p className="font-semibold">{fmt(totals.insurance)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Patient pays</p><p className="font-semibold text-primary">{fmt(totals.copay)}</p></div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Patient picker for new plan */}
      <Dialog open={pickOpen} onOpenChange={setPickOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>New plan — choose patient</DialogTitle></DialogHeader>
          <Select value={newPatientId} onValueChange={setNewPatientId}>
            <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
            <SelectContent>
              {patients.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button disabled={!newPatientId} onClick={() => { setPickOpen(false); setNewOpen(true); }}>Continue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {newPatientId && <NewTreatmentPlanDialog open={newOpen} onOpenChange={setNewOpen} patientId={newPatientId} />}

      {/* Digital acceptance */}
      <Dialog open={!!accepting} onOpenChange={(o) => { if (!o) { setAccepting(null); setSignature(null); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Patient acceptance — {accepting?.name}</DialogTitle></DialogHeader>
          {accepting && (
            <p className="text-sm text-muted-foreground">
              Patient pays {fmt(planTotals(accepting.treatment_plan_procedures || []).copay)} after discounts and insurance.
            </p>
          )}
          <div className="space-y-1">
            <Label className="text-xs">Signed by (full name)</Label>
            <Input value={signerName} onChange={(e) => setSignerName(e.target.value)} />
          </div>
          <SignaturePad onChange={setSignature} label="Patient signature" />
          <DialogFooter>
            <Button disabled={!signerName.trim() || !signature || updatePlan.isPending} onClick={confirmAccept}>Accept plan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
