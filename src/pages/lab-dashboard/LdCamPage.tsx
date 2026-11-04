import { lazy, Suspense, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Box } from "lucide-react";
import { toast } from "sonner";
import { useLdCases } from "@/hooks/useLabDashboard";
import { useLdDigitalFiles, useLdEquipment } from "@/hooks/useLdExtendedFeatures";
import { useLogWorkEvent, useWorkEvents, WorkEventKind } from "@/hooks/useLdWorkflow";
import { useAuth } from "@/hooks/useAuth";
import { useStageMover } from "@/components/lab-dashboard/production/useStageMover";
import { getStage } from "@/lib/ld-production";
import { FIRING_PROFILES, RESIN_WAVELENGTHS, SCAN_VERDICTS, capacityPct, thermalWarnings, validateResin, verdictAdvances } from "@/lib/ld-workflow";

const StlViewer = lazy(() => import("@/components/lab-dashboard/production/StlViewer"));
const TABS = [
  { key: "scan", label: "Scan Intake" },
  { key: "milling", label: "Milling" },
  { key: "sintering", label: "Sintering" },
  { key: "printing", label: "3D Printing" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default function LdCamPage() {
  const { pathname } = useLocation(); const nav = useNavigate();
  const tab = (TABS.find((t) => pathname.endsWith(`/cam/${t.key}`))?.key ?? "scan") as TabKey;
  return (
    <div className="space-y-6">
      <PageHeader title="CAD/CAM" description="Check incoming scans, then run milling, sintering and 3D printing batches." />
      <Tabs value={tab} onValueChange={(v) => nav(`/lab-dashboard/cam/${v}`)}>
        <TabsList className="flex-wrap h-auto">{TABS.map((t) => <TabsTrigger key={t.key} value={t.key}>{t.label}</TabsTrigger>)}</TabsList>
      </Tabs>
      {tab === "scan" ? <ScanIntake /> : <RunPanel kind={tab} />}
    </div>
  );
}

function ScanIntake() {
  const { data: cases = [] } = useLdCases();
  const { data: events = [] } = useWorkEvents(["cam_scan"], 200);
  const { user, profile } = useAuth() as any;
  const log = useLogWorkEvent(); const mover = useStageMover();
  const [sel, setSel] = useState<any>(null);
  const { data: files = [] } = useLdDigitalFiles(sel?.id);
  const stls = files.filter((f: any) => /\.stl$/i.test(f.file_name) || /stl/i.test(f.file_type));
  const queue = cases.filter((c: any) => getStage(c) === "received");
  const last = (id: string) => events.find((e) => e.lab_case_id === id);

  const verdict = async (c: any, v: string) => {
    await log.mutateAsync([{ caseId: c.id, kind: "cam_scan", data: { verdict: v }, by: user?.id, byName: profile?.full_name }]);
    if (verdictAdvances(v)) mover.request([{ c, to: "design" }]);
    else toast.info(`${c.case_number}: ${v} recorded`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Scans waiting ({queue.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2 max-h-[640px] overflow-y-auto">
          {queue.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No scans waiting.</p>}
          {queue.map((c: any) => { const l = last(c.id); return (
            <div key={c.id} className={`rounded-lg border p-3 ${sel?.id === c.id ? "border-primary" : "border-border"}`}>
              <button className="text-left w-full" onClick={() => setSel(c)}>
                <span className="font-medium">{c.case_number}</span> <span className="text-sm text-muted-foreground">{c.patient_name} · {c.client?.clinic_name}</span>
                {l && <Badge variant="outline" className="ml-2">{l.data.verdict}</Badge>}
              </button>
              <div className="flex flex-wrap gap-1 mt-2">
                {SCAN_VERDICTS.map((v) => <Button key={v} size="sm" variant={v === "Verified" ? "default" : "outline"} disabled={log.isPending} onClick={() => verdict(c, v)}>{v}</Button>)}
              </div>
            </div>
          ); })}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Box className="h-4 w-4" />3D review {sel && `· ${sel.case_number}`}</CardTitle></CardHeader>
        <CardContent>
          {!sel ? <p className="text-sm text-muted-foreground">Pick a case to view its scan.</p>
            : stls.length === 0 ? <p className="text-sm text-muted-foreground">No .stl file uploaded for this case.</p>
            : <Suspense fallback={<p className="text-sm">Loading viewer…</p>}><StlViewer src={stls[0].file_url} height={420} /></Suspense>}
        </CardContent>
      </Card>
      {mover.dialog}
    </div>
  );
}

const STAGE_FOR: Record<string, string> = { milling: "milling", sintering: "milling", printing: "milling" };

function RunPanel({ kind }: { kind: "milling" | "sintering" | "printing" }) {
  const evKind = `cam_${kind}` as WorkEventKind;
  const { data: cases = [] } = useLdCases();
  const { data: equipment = [] } = useLdEquipment();
  const { data: events = [] } = useWorkEvents([evKind], 300);
  const { user, profile } = useAuth() as any;
  const log = useLogWorkEvent();
  const [picked, setPicked] = useState<string[]>([]);
  const [machine, setMachine] = useState(""); const [lot, setLot] = useState("");
  const [capacity, setCapacity] = useState(kind === "milling" ? 20 : kind === "printing" ? 12 : 30);
  const [profileKey, setProfileKey] = useState<string>(FIRING_PROFILES[1].key);
  const [printerNm, setPrinterNm] = useState(405); const [resinNm, setResinNm] = useState(405); const [expiry, setExpiry] = useState("");

  const done = new Set(events.flatMap((e) => e.data.case_ids ?? []));
  const queue = cases.filter((c: any) => getStage(c) === STAGE_FOR[kind] && !done.has(c.id));
  const chosen = queue.filter((c: any) => picked.includes(c.id));
  const units = chosen.reduce((s: number, c: any) => s + Math.max(1, (c.teeth?.length ?? 0) || 1), 0);
  const pct = capacityPct(units, capacity);
  const warnings = kind === "sintering" ? thermalWarnings(profileKey, chosen.map((c: any) => c.material)) : [];
  const resinErr = kind === "printing" ? validateResin(printerNm, resinNm, expiry || null) : [];
  const blocked = !chosen.length || units > capacity || resinErr.length > 0;

  const run = async () => {
    const data: any = { case_ids: chosen.map((c: any) => c.id), case_numbers: chosen.map((c: any) => c.case_number), machine, lot, units, capacity };
    if (kind === "sintering") Object.assign(data, { profile: profileKey, warnings });
    if (kind === "printing") Object.assign(data, { printer_nm: printerNm, resin_nm: resinNm, resin_expiry: expiry });
    await log.mutateAsync(chosen.map((c: any) => ({ caseId: c.id, kind: evKind, data, by: user?.id, byName: profile?.full_name })));
    toast.success(`Run completed for ${chosen.length} case(s)`); setPicked([]);
  };

  const runs = useMemo(() => { const seen = new Set<string>(); return events.filter((e) => { const k = e.created_at.slice(0, 19); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 15); }, [events]);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="pb-2"><CardTitle className="text-base">Queue ({queue.length})</CardTitle></CardHeader>
        <CardContent className="space-y-1 max-h-[560px] overflow-y-auto">
          {queue.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Nothing waiting. Cases appear here when they reach Milling & Printing.</p>}
          {queue.map((c: any) => (
            <label key={c.id} className="flex items-center gap-3 rounded-md border border-border p-2 cursor-pointer">
              <Checkbox checked={picked.includes(c.id)} onCheckedChange={(v) => setPicked((p) => v ? [...p, c.id] : p.filter((x) => x !== c.id))} />
              <span className="font-medium">{c.case_number}</span>
              <span className="text-sm text-muted-foreground flex-1">{c.work_type?.name ?? c.work_type_name} · {c.material || "material not set"}</span>
              <Badge variant="outline">{Math.max(1, c.teeth?.length ?? 0)} unit</Badge>
            </label>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">New run</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div><Label>Machine</Label>
            <Select value={machine} onValueChange={setMachine}><SelectTrigger><SelectValue placeholder="Choose machine" /></SelectTrigger>
              <SelectContent>{equipment.map((e: any) => <SelectItem key={e.id} value={e.name}>{e.name}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>{kind === "printing" ? "Resin lot" : kind === "sintering" ? "Batch no." : "Disc lot"}</Label><Input value={lot} onChange={(e) => setLot(e.target.value)} /></div>
            <div><Label>Capacity (units)</Label><Input type="number" min={1} value={capacity} onChange={(e) => setCapacity(Number(e.target.value) || 1)} /></div>
          </div>
          <div><div className="flex justify-between text-xs mb-1"><span>{kind === "printing" ? "Platform" : kind === "sintering" ? "Furnace tray" : "Disc fill"}</span><span>{units}/{capacity} · {pct}%</span></div><Progress value={pct} /></div>
          {kind === "sintering" && (
            <div><Label>Firing profile</Label>
              <Select value={profileKey} onValueChange={setProfileKey}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{FIRING_PROFILES.map((p) => <SelectItem key={p.key} value={p.key}>{p.label}</SelectItem>)}</SelectContent></Select>
            </div>
          )}
          {kind === "printing" && (
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Printer nm</Label><Select value={String(printerNm)} onValueChange={(v) => setPrinterNm(Number(v))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{RESIN_WAVELENGTHS.map((w) => <SelectItem key={w} value={String(w)}>{w}nm</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Resin nm</Label><Select value={String(resinNm)} onValueChange={(v) => setResinNm(Number(v))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{RESIN_WAVELENGTHS.map((w) => <SelectItem key={w} value={String(w)}>{w}nm</SelectItem>)}</SelectContent></Select></div>
              <div className="col-span-2"><Label>Resin expiry</Label><Input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} /></div>
            </div>
          )}
          {[...warnings, ...resinErr, ...(units > capacity ? ["Over capacity"] : [])].map((w) => (
            <p key={w} className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />{w}</p>
          ))}
          <Button className="w-full" disabled={blocked || log.isPending} onClick={run}>Complete run ({chosen.length})</Button>
        </CardContent>
      </Card>
      <Card className="lg:col-span-3">
        <CardHeader className="pb-2"><CardTitle className="text-base">Recent runs</CardTitle></CardHeader>
        <CardContent className="space-y-1 text-sm">
          {runs.length === 0 && <p className="text-muted-foreground">No runs yet.</p>}
          {runs.map((r) => (
            <div key={r.id} className="flex flex-wrap gap-2 border-b border-border/50 py-1">
              <span className="text-muted-foreground">{new Date(r.created_at).toLocaleString()}</span>
              <span>{r.data.machine || "—"}</span><span>Lot {r.data.lot || "—"}</span>
              <span>{(r.data.case_numbers ?? []).join(", ")}</span>
              {r.data.warnings?.length > 0 && <Badge variant="destructive">{r.data.warnings.length} warning(s)</Badge>}
              <span className="text-muted-foreground ml-auto">{r.changed_by_name}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
