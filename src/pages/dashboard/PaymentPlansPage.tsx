import { useMemo, useState } from "react";
import { CalendarClock, Plus, LayoutGrid, List, Search, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { TableSkeleton } from "@/components/dashboard/TableSkeleton";
import { AnimatedCounter } from "@/components/dashboard/AnimatedCounter";
import { usePaymentPlans, useSavePaymentPlan, useRecordInstallment, type PlanRow } from "@/hooks/usePhase3Billing";
import { useInvoices } from "@/hooks/useInvoices";
import { installmentAmount, money, planProgress, planSchedule, type Frequency } from "@/lib/phase3-billing";

const FREQ: Record<Frequency, string> = { weekly: "Weekly", biweekly: "Bi-weekly", monthly: "Monthly" };
const METHODS = [{ v: "cash", l: "Cash" }, { v: "card", l: "POS / Card" }, { v: "transfer", l: "Bank Transfer" }];
type StatusFilter = "all" | "active" | "completed";

export default function PaymentPlansPage() {
  const { data: plans = [], isLoading } = usePaymentPlans();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"cards" | "table">("cards");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [payPlan, setPayPlan] = useState<PlanRow | null>(null);
  const [schedPlan, setSchedPlan] = useState<PlanRow | null>(null);

  const stats = useMemo(() => {
    let financed = 0, collected = 0, active = 0;
    for (const p of plans) {
      financed += Number(p.total_amount);
      collected += Number(p.deposit) + Number(p.paid_amount);
      if (p.status === "active") active++;
    }
    return { active, financed, collected, outstanding: Math.max(financed - collected, 0) };
  }, [plans]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return plans.filter((p) =>
      (status === "all" || p.status === status) &&
      (!s || p.patient_name.toLowerCase().includes(s) || (p.invoice_number || "").toLowerCase().includes(s)));
  }, [plans, q, status]);

  const kpis = [
    { k: "Active plans", v: stats.active },
    { k: "Total financed", v: stats.financed, f: money },
    { k: "Collected", v: stats.collected, f: money },
    { k: "Outstanding", v: stats.outstanding, f: money },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Payment Plans" description="Patients paying for treatment in instalments">
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" />New plan</Button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((s) => (
          <Card key={s.k} className="stat-card"><CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{s.k}</p>
            <p className="text-xl font-semibold tabular-nums mt-1"><AnimatedCounter value={s.v} formatter={s.f} /></p>
          </CardContent></Card>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search patient or invoice" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-1">
          {(["all", "active", "completed"] as StatusFilter[]).map((s) => (
            <Button key={s} size="sm" variant={status === s ? "default" : "outline"} onClick={() => setStatus(s)} className="capitalize">{s}</Button>
          ))}
        </div>
        <div className="flex gap-1">
          <Button size="icon" variant={view === "cards" ? "default" : "outline"} onClick={() => setView("cards")} aria-label="Card view"><LayoutGrid className="h-4 w-4" /></Button>
          <Button size="icon" variant={view === "table" ? "default" : "outline"} onClick={() => setView("table")} aria-label="Table view"><List className="h-4 w-4" /></Button>
        </div>
      </div>

      {isLoading ? <TableSkeleton /> : filtered.length === 0 ? (
        <Card><CardContent><EmptyState icon={CalendarClock} title="No payment plans" description={plans.length ? "No plans match your filters." : "Split an open invoice into instalments."} /></CardContent></Card>
      ) : view === "cards" ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => <PlanCard key={p.id} plan={p} onPay={() => setPayPlan(p)} onSchedule={() => setSchedPlan(p)} />)}
        </div>
      ) : (
        <Card><CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Patient</TableHead><TableHead>Frequency</TableHead><TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Paid</TableHead><TableHead className="text-right">Balance</TableHead>
              <TableHead className="min-w-32">Progress</TableHead><TableHead>Next due</TableHead><TableHead>Status</TableHead><TableHead />
            </TableRow></TableHeader>
            <TableBody>
              {filtered.map((p) => {
                const pr = planProgress(p);
                return (
                  <TableRow key={p.id}>
                    <TableCell><p className="font-medium">{p.patient_name}</p><p className="text-xs text-muted-foreground tabular-nums">{p.invoice_number || "No invoice"}</p></TableCell>
                    <TableCell>{FREQ[p.frequency]}<p className="text-xs text-muted-foreground tabular-nums">{pr.paidCount} of {p.installments}</p></TableCell>
                    <TableCell className="text-right tabular-nums">{money(p.total_amount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(pr.paid)}</TableCell>
                    <TableCell className="text-right tabular-nums font-medium">{money(pr.remaining)}</TableCell>
                    <TableCell><div className="flex items-center gap-2"><Progress value={pr.pct} className="h-2" /><span className="text-xs tabular-nums">{pr.pct}%</span></div></TableCell>
                    <TableCell className="tabular-nums">{p.status === "completed" ? "Paid off" : pr.nextDue || "—"}</TableCell>
                    <TableCell><Badge variant={p.status === "completed" ? "secondary" : "outline"} className="capitalize">{p.status}</Badge></TableCell>
                    <TableCell className="text-right whitespace-nowrap space-x-1">
                      <Button size="sm" variant="ghost" onClick={() => setSchedPlan(p)}>Schedule</Button>
                      {p.status === "active" && pr.remaining > 0 && <Button size="sm" onClick={() => setPayPlan(p)}>Record</Button>}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent></Card>
      )}

      <PlanDialog open={open} onOpenChange={setOpen} />
      <PayDialog plan={payPlan} onClose={() => setPayPlan(null)} />
      <ScheduleDialog plan={schedPlan} onClose={() => setSchedPlan(null)} />
    </div>
  );
}

function PlanCard({ plan, onPay, onSchedule }: { plan: PlanRow; onPay: () => void; onSchedule: () => void }) {
  const pr = planProgress(plan);
  return (
    <Card className="stat-card"><CardContent className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div><p className="font-semibold">{plan.patient_name}</p><p className="text-xs text-muted-foreground tabular-nums">{plan.invoice_number || "No invoice"}</p></div>
        <Badge variant="outline">{FREQ[plan.frequency]}</Badge>
      </div>
      <Progress value={pr.pct} />
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div><p className="text-xs text-muted-foreground">Plan total</p><p className="tabular-nums">{money(plan.total_amount)}</p></div>
        <div><p className="text-xs text-muted-foreground">Deposit</p><p className="tabular-nums">{money(plan.deposit)}</p></div>
        <div><p className="text-xs text-muted-foreground">Remaining</p><p className="tabular-nums font-medium">{money(pr.remaining)}</p></div>
        <div><p className="text-xs text-muted-foreground">Next due</p><p className="tabular-nums">{plan.status === "completed" ? "Paid off" : pr.nextDue || "—"}</p></div>
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">{pr.paidCount} of {plan.installments} instalments · {money(pr.each)} each</p>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" className="flex-1" onClick={onSchedule}>Schedule</Button>
        {plan.status === "active" && pr.remaining > 0 && <Button size="sm" className="flex-1" onClick={onPay}>Record instalment</Button>}
      </div>
    </CardContent></Card>
  );
}

function PayDialog({ plan, onClose }: { plan: PlanRow | null; onClose: () => void }) {
  const record = useRecordInstallment();
  const pr = plan ? planProgress(plan) : null;
  const suggested = pr ? Math.min(pr.each, pr.remaining) : 0;
  const [amount, setAmount] = useState<number | null>(null);
  const [method, setMethod] = useState("cash");
  const value = amount ?? suggested;
  const valid = !!pr && value > 0 && value <= pr.remaining + 0.01;
  const close = () => { setAmount(null); setMethod("cash"); onClose(); };

  return (
    <Dialog open={!!plan} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Record instalment · {plan?.patient_name}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Amount</Label><Input type="number" min={0} value={value} onChange={(e) => setAmount(Number(e.target.value))} />
            {pr && <p className="text-xs text-muted-foreground mt-1 tabular-nums">Suggested {money(suggested)} · Balance {money(pr.remaining)}</p>}</div>
          <div><Label>Payment method</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{METHODS.map((m) => <SelectItem key={m.v} value={m.v}>{m.l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button disabled={!valid || record.isPending} onClick={() => plan && record.mutate({ plan, amount: value, method }, { onSuccess: close })}>Record {money(value)}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ScheduleDialog({ plan, onClose }: { plan: PlanRow | null; onClose: () => void }) {
  const pr = plan ? planProgress(plan) : null;
  const dates = plan ? planSchedule(plan.start_date, plan.frequency, plan.installments) : [];
  return (
    <Dialog open={!!plan} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Schedule · {plan?.patient_name}</DialogTitle></DialogHeader>
        <div className="max-h-80 overflow-y-auto divide-y divide-border">
          {dates.map((d, i) => {
            const paid = pr ? i < pr.paidCount : false;
            const next = pr?.nextDue === d && !paid;
            return (
              <div key={i} className="flex items-center justify-between py-2 text-sm">
                <span className="tabular-nums">#{i + 1} · {d}</span>
                <span className="flex items-center gap-2 tabular-nums">
                  {pr && money(pr.each)}
                  {paid ? <Badge variant="secondary"><CheckCircle2 className="h-3 w-3 mr-1" />Paid</Badge>
                    : <Badge variant={next ? "default" : "outline"}>{next ? "Due next" : "Scheduled"}</Badge>}
                </span>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PlanDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: invoices = [] } = useInvoices();
  const save = useSavePaymentPlan();
  const openInv = invoices.filter((i) => Number(i.total_amount) > Number(i.amount_paid));
  const [invoiceId, setInvoiceId] = useState("");
  const [deposit, setDeposit] = useState(0);
  const [count, setCount] = useState(3);
  const [freq, setFreq] = useState<Frequency>("monthly");
  const inv = openInv.find((i) => i.id === invoiceId);
  const balance = inv ? Number(inv.total_amount) - Number(inv.amount_paid) : 0;

  const submit = () => inv && save.mutate(
    { patient_id: inv.patient_id, invoice_id: inv.id, total_amount: balance, deposit, installments: count, frequency: freq },
    { onSuccess: () => { onOpenChange(false); setInvoiceId(""); setDeposit(0); } },
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>New payment plan</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Open invoice</Label>
            <Select value={invoiceId} onValueChange={setInvoiceId}>
              <SelectTrigger><SelectValue placeholder="Choose invoice" /></SelectTrigger>
              <SelectContent>{openInv.map((i) => <SelectItem key={i.id} value={i.id}>{i.invoice_number} · {i.patient_name} · owes {money(Number(i.total_amount) - Number(i.amount_paid))}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Deposit</Label><Input type="number" value={deposit} onChange={(e) => setDeposit(Number(e.target.value))} /></div>
            <div><Label>Instalments</Label><Input type="number" min={1} value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value)))} /></div>
            <div><Label>Frequency</Label>
              <Select value={freq} onValueChange={(v) => setFreq(v as Frequency)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(FREQ).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          {inv && <p className="text-sm tabular-nums">Balance {money(balance)} → {count} × {money(installmentAmount(balance, deposit, count))}</p>}
        </div>
        <DialogFooter><Button disabled={!inv || deposit > balance || save.isPending} onClick={submit}>Create plan</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
