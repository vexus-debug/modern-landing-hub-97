import { useMemo, useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ClipboardCheck, RotateCcw, Timer, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useLdCases } from "@/hooks/useLabDashboard";
import { useUploadLdCaseImage } from "@/hooks/useLdCaseExtras";
import { useLogWorkEvent, useWorkEvents } from "@/hooks/useLdWorkflow";
import { useMoveStage, useUpdateCaseFields } from "@/hooks/useLdProduction";
import { useAuth } from "@/hooks/useAuth";
import { getStage, StageKey } from "@/lib/ld-production";
import { QC_CHECKLIST, REWORK_STAGES, qcPassed } from "@/lib/ld-workflow";

export default function LdQualityControlPage() {
  const { data: cases = [] } = useLdCases();
  const { data: events = [] } = useWorkEvents(["qc_inspection"], 500);
  const [inspect, setInspect] = useState<any>(null);
  const queue = cases.filter((c: any) => getStage(c) === "qc");
  const reworkIds = new Set(events.filter((e) => !e.data.passed).map((e) => e.lab_case_id));
  const inRework = cases.filter((c: any) => reworkIds.has(c.id) && ["design", "milling", "ceramics"].includes(getStage(c)));

  const fpy = useMemo(() => {
    const first = new Map<string, boolean>();
    [...events].reverse().forEach((e) => { if (!first.has(e.lab_case_id)) first.set(e.lab_case_id, !!e.data.passed); });
    const v = [...first.values()]; return v.length ? Math.round((v.filter(Boolean).length / v.length) * 100) : 0;
  }, [events]);

  const caseNo = (id: string) => cases.find((c: any) => c.id === id)?.case_number ?? "—";

  return (
    <div className="space-y-6">
      <PageHeader title="Quality Control" description="Inspect each case on 5 points before it can be shipped." />
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Kpi icon={Timer} label="Waiting for QC" value={queue.length} />
        <Kpi icon={RotateCcw} label="Sent back for rework" value={inRework.length} />
        <Kpi icon={CheckCircle2} label="First-time pass rate" value={`${fpy}%`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Inspection queue</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {queue.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No cases waiting.</p>}
            {queue.map((c: any) => (
              <div key={c.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                <div className="flex-1">
                  <p className="font-medium">{c.case_number} {c.is_urgent && <Badge variant="destructive" className="ml-1">Rush</Badge>}</p>
                  <p className="text-sm text-muted-foreground">{c.patient_name} · {c.work_type?.name ?? c.work_type_name} · {c.technician?.full_name ?? "Unassigned"}</p>
                </div>
                <Button size="sm" onClick={() => setInspect(c)}><ClipboardCheck className="h-4 w-4 mr-1" />Inspect</Button>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Recent inspections</CardTitle></CardHeader>
          <CardContent className="space-y-1 text-sm max-h-[520px] overflow-y-auto">
            {events.length === 0 && <p className="text-muted-foreground">No inspections yet.</p>}
            {events.slice(0, 40).map((e) => (
              <div key={e.id} className="flex flex-wrap items-center gap-2 border-b border-border/50 py-1.5">
                <Badge variant={e.data.passed ? "default" : "destructive"}>{e.data.passed ? "Passed" : "Rework"}</Badge>
                <span className="font-medium">{caseNo(e.lab_case_id)}</span>
                {!e.data.passed && <span className="text-muted-foreground">→ {REWORK_STAGES.find((s) => s.key === e.data.rework_stage)?.label}</span>}
                {e.data.defects && <span className="text-muted-foreground truncate max-w-[200px]">{e.data.defects}</span>}
                <span className="ml-auto text-xs text-muted-foreground">{e.changed_by_name} · {new Date(e.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      {inspect && <InspectDialog c={inspect} onClose={() => setInspect(null)} />}
    </div>
  );
}

function Kpi({ icon: Icon, label, value }: { icon: any; label: string; value: string | number }) {
  return <Card><CardContent className="py-4 flex items-center gap-3"><Icon className="h-6 w-6 text-primary" /><div><p className="text-2xl font-bold">{value}</p><p className="text-xs text-muted-foreground">{label}</p></div></CardContent></Card>;
}

function InspectDialog({ c, onClose }: { c: any; onClose: () => void }) {
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [defects, setDefects] = useState("");
  const [rework, setRework] = useState<StageKey>("ceramics");
  const [photo, setPhoto] = useState<File | null>(null);
  const { user, profile } = useAuth() as any;
  const log = useLogWorkEvent(); const move = useMoveStage(); const save = useUpdateCaseFields(); const upload = useUploadLdCaseImage();
  const passed = qcPassed(checks);
  const busy = log.isPending || move.isPending || save.isPending || upload.isPending;

  const submit = async () => {
    if (!passed && defects.trim().length < 3) { toast.error("Describe the defect"); return; }
    try {
      if (photo) await upload.mutateAsync({ file: photo, labCaseId: c.id, description: `QC defect: ${defects}`, userId: user?.id });
      await log.mutateAsync([{ caseId: c.id, kind: "qc_inspection", by: user?.id, byName: profile?.full_name, data: { passed, checks, defects, rework_stage: passed ? null : rework, photo: !!photo } }]);
      if (passed) {
        await save.mutateAsync({ id: c.id, qc_passed: true, qc_passed_by: profile?.full_name ?? "" });
        await move.mutateAsync({ c: { ...c, qc_passed: true }, to: "ready_to_ship", by: user?.id, byName: profile?.full_name });
      } else {
        await save.mutateAsync({ id: c.id, qc_passed: false });
        await move.mutateAsync({ c, to: rework, by: user?.id, byName: profile?.full_name });
      }
      onClose();
    } catch { /* toasts shown by hooks */ }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Inspect {c.case_number}</DialogTitle></DialogHeader>
        <div className="space-y-2">
          {QC_CHECKLIST.map((q) => (
            <label key={q.key} className="flex items-center gap-2 rounded-md border border-border p-2 cursor-pointer">
              <Checkbox checked={!!checks[q.key]} onCheckedChange={(v) => setChecks((s) => ({ ...s, [q.key]: !!v }))} />{q.label}
            </label>
          ))}
        </div>
        {!passed && (
          <div className="space-y-3">
            <div><Label>Defect notes</Label><Textarea value={defects} onChange={(e) => setDefects(e.target.value)} placeholder="What needs fixing?" /></div>
            <div><Label>Send back to</Label>
              <Select value={rework} onValueChange={(v) => setRework(v as StageKey)}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{REWORK_STAGES.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}</SelectContent></Select>
            </div>
            <div><Label>Defect photo (optional)</Label><Input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /></div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={busy} variant={passed ? "default" : "destructive"}>{passed ? "Pass & ready to ship" : "Send to rework"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
