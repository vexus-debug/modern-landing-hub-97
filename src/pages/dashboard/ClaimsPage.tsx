import { useMemo, useState } from "react";
import { ShieldCheck, Plus, MoreHorizontal } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AnimatedCounter } from "@/components/dashboard/AnimatedCounter";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { TableSkeleton } from "@/components/dashboard/TableSkeleton";
import { useClaims, useSaveClaim } from "@/hooks/usePhase3Billing";
import { useInvoices } from "@/hooks/useInvoices";
import { usePatients } from "@/hooks/usePatients";
import { CLAIM_NEXT, claimStats, money, type ClaimStatus } from "@/lib/phase3-billing";

export const CLAIM_STYLE: Record<string, string> = {
  submitted: "bg-primary/10 text-primary border-primary/20",
  approved: "bg-secondary text-secondary-foreground border-border",
  rejected: "bg-destructive/10 text-destructive border-destructive/30",
  settled: "bg-muted text-foreground border-border",
};
const LABEL: Record<string, string> = { submitted: "Submitted", approved: "Approved", rejected: "Rejected", settled: "Settled" };

export default function ClaimsPage() {
  const { data: claims = [], isLoading } = useClaims();
  const save = useSaveClaim();
  const [open, setOpen] = useState(false);
  const stats = useMemo(() => claimStats(claims), [claims]);

  const setStatus = (c: (typeof claims)[number], s: ClaimStatus) =>
    save.mutate({ id: c.id, status: s, ...(s === "settled" && !Number(c.approved_amount) ? { approved_amount: c.claimed_amount } : {}) });

  return (
    <div className="space-y-6">
      <PageHeader title="Insurance Claims" description="Track claims sent to HMOs and insurers">
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" />New claim</Button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {([["Total claimed", stats.total, money], ["Settled", stats.settled, money], ["Pending", stats.pending, money], ["Rejection rate", Number(stats.rejectionRate), (n: number) => `${n}%`]] as const).map(([k, v, f]) => (
          <Card key={k} className="stat-card"><CardContent className="p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="text-xl font-semibold tabular-nums mt-1"><AnimatedCounter value={Number(v) || 0} formatter={f} /></p></CardContent></Card>
        ))}
      </div>

      <Card><CardContent className="p-0">
        {isLoading ? <TableSkeleton /> : claims.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="No claims yet" description="Create a claim from a billed invoice." />
        ) : (
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow>
              <TableHead>Patient</TableHead><TableHead>Insurer</TableHead><TableHead>Policy #</TableHead><TableHead>Invoice</TableHead>
              <TableHead>Pre-auth</TableHead><TableHead className="text-right">Claimed</TableHead><TableHead>Submitted</TableHead><TableHead>Status</TableHead><TableHead />
            </TableRow></TableHeader>
            <TableBody>{claims.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.patient_name}</TableCell>
                <TableCell>{c.insurer || "—"}</TableCell>
                <TableCell className="tabular-nums">{c.policy_number || "—"}</TableCell>
                <TableCell className="tabular-nums">{c.invoice_number || "—"}</TableCell>
                <TableCell>{c.preauth_code || "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{money(c.claimed_amount)}</TableCell>
                <TableCell className="tabular-nums">{c.submitted_at}</TableCell>
                <TableCell><Badge variant="outline" className={CLAIM_STYLE[c.status]}>{LABEL[c.status]}</Badge></TableCell>
                <TableCell>
                  {CLAIM_NEXT[c.status as ClaimStatus]?.length > 0 && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Claim actions"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {CLAIM_NEXT[c.status as ClaimStatus].map((s) => (
                          <DropdownMenuItem key={s} onClick={() => setStatus(c, s)}>Mark {LABEL[s].toLowerCase()}</DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </TableCell>
              </TableRow>
            ))}</TableBody>
          </Table></div>
        )}
      </CardContent></Card>

      <NewClaimDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function NewClaimDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: invoices = [] } = useInvoices();
  const { data: patients = [] } = usePatients();
  const save = useSaveClaim();
  const [invoiceId, setInvoiceId] = useState("");
  const [f, setF] = useState({ insurer: "", policy_number: "", preauth_code: "", claimed_amount: "" });

  const pick = (id: string) => {
    setInvoiceId(id);
    const inv = invoices.find((i) => i.id === id);
    const p: any = patients.find((x) => x.id === inv?.patient_id);
    setF({ insurer: p?.insurance_provider || "", policy_number: p?.insurance_number || p?.insurance_policy_number || "", preauth_code: "", claimed_amount: String(Math.max(Number(inv?.total_amount || 0) - Number(inv?.amount_paid || 0), 0) || inv?.total_amount || "") });
  };

  const submit = () => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    save.mutate({ patient_id: inv.patient_id, invoice_id: inv.id, ...f, claimed_amount: Number(f.claimed_amount) || 0 }, {
      onSuccess: () => { onOpenChange(false); setInvoiceId(""); },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>New insurance claim</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Billed invoice</Label>
            <Select value={invoiceId} onValueChange={pick}>
              <SelectTrigger><SelectValue placeholder="Choose invoice" /></SelectTrigger>
              <SelectContent>{invoices.map((i) => <SelectItem key={i.id} value={i.id}>{i.invoice_number} · {i.patient_name} · {money(i.total_amount)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Insurer / HMO</Label><Input value={f.insurer} onChange={(e) => setF({ ...f, insurer: e.target.value })} /></div>
            <div><Label>Policy number</Label><Input value={f.policy_number} onChange={(e) => setF({ ...f, policy_number: e.target.value })} /></div>
            <div><Label>Pre-auth code</Label><Input value={f.preauth_code} onChange={(e) => setF({ ...f, preauth_code: e.target.value })} /></div>
            <div><Label>Amount claimed</Label><Input type="number" value={f.claimed_amount} onChange={(e) => setF({ ...f, claimed_amount: e.target.value })} /></div>
          </div>
        </div>
        <DialogFooter><Button onClick={submit} disabled={!invoiceId || save.isPending}>Submit claim</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
