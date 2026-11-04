import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Square, ScanLine, Palette, Clock, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useLdCases, useLdStaff } from "@/hooks/useLabDashboard";
import { useLdShadeLibrary } from "@/hooks/useLdExtendedFeatures";
import { useBarcodeScanner, beep } from "@/hooks/useLdProduction";
import { useLogWorkEvent, useWorkEvents } from "@/hooks/useLdWorkflow";
import { useAuth } from "@/hooks/useAuth";
import { useStageMover } from "@/components/lab-dashboard/production/useStageMover";
import { getStage, nextStage, stageLabel, canOverride } from "@/lib/ld-production";
import { formatDuration, minutesBetween } from "@/lib/ld-workflow";

const TIMER_KEY = "ld-bench-timer";
type Timer = { caseId: string; start: number; stage: string; techId: string } | null;

export default function LdBenchPage() {
  const { data: cases = [] } = useLdCases();
  const { data: staff = [] } = useLdStaff();
  const { data: shades = [] } = useLdShadeLibrary();
  const { data: labor = [] } = useWorkEvents(["labor"], 300);
  const { user, profile, roles = [] } = useAuth() as any;
  const log = useLogWorkEvent();
  const mover = useStageMover();
  const supervisor = canOverride(roles) || roles.includes("admin");
  const me = staff.find((s: any) => s.user_id === user?.id);
  const [techId, setTechId] = useState<string>("");
  const [timer, setTimer] = useState<Timer>(() => { try { return JSON.parse(localStorage.getItem(TIMER_KEY) || "null"); } catch { return null; } });
  const [now, setNow] = useState(Date.now());
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => { if (!techId && me) setTechId(me.id); }, [me, techId]);
  useEffect(() => { localStorage.setItem(TIMER_KEY, JSON.stringify(timer)); }, [timer]);
  useEffect(() => { if (!timer) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [timer]);

  const techs = staff.filter((s: any) => s.status === "active");
  const myCases = useMemo(() => cases.filter((c: any) => {
    const st = getStage(c);
    return (!techId || techId === "all" || c.assigned_technician_id === techId) && !["delivered", "remake_spawned"].includes(st);
  }).sort((a: any, b: any) => Number(!!b.is_urgent) - Number(!!a.is_urgent) || String(a.due_date ?? "9").localeCompare(String(b.due_date ?? "9"))), [cases, techId]);

  const active = timer ? cases.find((c: any) => c.id === timer.caseId) : null;
  const todayMin = labor.filter((e) => e.data.technician_id === techId && e.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10))
    .reduce((s, e) => s + Number(e.data.minutes ?? 0), 0);

  const start = (c: any) => {
    if (timer) { toast.error("Stop the current timer first"); return; }
    if (getStage(c) === "on_hold") { toast.error("This case is on hold"); return; }
    setTimer({ caseId: c.id, start: Date.now(), stage: getStage(c), techId: techId && techId !== "all" ? techId : c.assigned_technician_id ?? "" });
    beep();
  };

  const stop = async (advance: boolean) => {
    if (!timer || !active) { setTimer(null); return; }
    const minutes = minutesBetween(timer.start, Date.now());
    await log.mutateAsync([{ caseId: active.id, kind: "labor", by: user?.id, byName: profile?.full_name,
      data: { technician_id: timer.techId, stage: timer.stage, minutes, started_at: new Date(timer.start).toISOString(), ended_at: new Date().toISOString(), note } }]);
    toast.success(`${minutes} min logged on ${active.case_number}`);
    const nx = nextStage(getStage(active));
    if (advance && nx) mover.request([{ c: active, to: nx }]);
    setTimer(null); setNote("");
  };

  const handleCode = (raw: string) => {
    const v = raw.trim().toUpperCase();
    const c = cases.find((x: any) => String(x.case_number).toUpperCase() === v);
    if (!c) { toast.error(`No case ${v}`); return; }
    if (timer?.caseId === c.id) stop(false); else start(c);
  };
  useBarcodeScanner(handleCode);

  const recipeFor = (c: any) => {
    const codes = [c.shade_map?.body, c.shade_map?.cervical, c.shade_map?.incisal, c.shade].filter(Boolean).map((s: string) => s.toUpperCase());
    return shades.filter((s: any) => codes.includes(String(s.shade_code).toUpperCase()));
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My Bench" description="Start a timer on a case, log your time and move it to the next stage." />

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="py-4">
          <p className="text-xs text-muted-foreground mb-1">Technician</p>
          {supervisor ? (
            <Select value={techId || "all"} onValueChange={setTechId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All technicians</SelectItem>
                {techs.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          ) : <p className="font-medium">{me?.full_name ?? "Your account is not linked to a staff record"}</p>}
        </CardContent></Card>
        <Card><CardContent className="py-4 flex items-center gap-3">
          <Clock className="h-6 w-6 text-primary" />
          <div><p className="text-2xl font-bold">{Math.floor(todayMin / 60)}h {todayMin % 60}m</p><p className="text-xs text-muted-foreground">Logged today</p></div>
        </CardContent></Card>
        <Card><CardContent className="py-4">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code) handleCode(code); setCode(""); }}>
            <Input placeholder="Scan or type case no." value={code} onChange={(e) => setCode(e.target.value)} />
            <Button type="submit" size="icon" variant="outline"><ScanLine className="h-4 w-4" /></Button>
          </form>
          <p className="text-xs text-muted-foreground mt-1">Scanning a case starts its timer; scanning again stops it.</p>
        </CardContent></Card>
      </div>

      {active && timer && (
        <Card className="border-primary/50 bg-primary/5">
          <CardContent className="py-4 flex flex-wrap items-center gap-4">
            <div className="font-mono text-3xl font-bold tabular-nums">{formatDuration(now - timer.start)}</div>
            <div className="flex-1 min-w-[180px]">
              <p className="font-semibold">{active.case_number} · {active.patient_name}</p>
              <p className="text-sm text-muted-foreground">{stageLabel(timer.stage)} · {active.work_type?.name ?? active.work_type_name}</p>
            </div>
            <Input className="max-w-xs" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button variant="outline" onClick={() => stop(false)} disabled={log.isPending}><Square className="h-4 w-4 mr-1" />Stop</Button>
            <Button onClick={() => stop(true)} disabled={log.isPending}>Stop & next stage <ChevronRight className="h-4 w-4 ml-1" /></Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Cases on the bench ({myCases.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {myCases.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">No active cases.</p>}
          {myCases.slice(0, 60).map((c: any) => {
            const recipes = recipeFor(c); const st = getStage(c); const running = timer?.caseId === c.id;
            return (
              <div key={c.id} className={`rounded-lg border p-3 flex flex-wrap items-center gap-3 ${running ? "border-primary" : "border-border"}`}>
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{c.case_number}</span>
                    <Badge variant={st === "on_hold" ? "destructive" : "secondary"}>{stageLabel(st)}</Badge>
                    {c.is_urgent && <Badge variant="destructive">Rush</Badge>}
                    {c.due_date && <span className="text-xs text-muted-foreground">Due {c.due_date}</span>}
                  </div>
                  <p className="text-sm text-muted-foreground">{c.patient_name} · {c.client?.clinic_name} · {c.work_type?.name ?? c.work_type_name}</p>
                  {(c.shade || c.shade_map?.body) && (
                    <div className="mt-1 text-xs flex items-start gap-1">
                      <Palette className="h-3.5 w-3.5 mt-0.5 text-primary" />
                      <span>
                        Shade {[c.shade_map?.cervical && `C ${c.shade_map.cervical}`, c.shade_map?.body && `B ${c.shade_map.body}`, c.shade_map?.incisal && `I ${c.shade_map.incisal}`, c.shade_map?.stump && `Stump ${c.shade_map.stump}`].filter(Boolean).join(" · ") || c.shade}
                        {recipes.map((r: any) => <span key={r.id} className="block text-muted-foreground">{r.shade_code}: {r.description || r.shade_name}</span>)}
                      </span>
                    </div>
                  )}
                </div>
                {running ? <Badge>Running</Badge> : <Button size="sm" onClick={() => start(c)} disabled={!!timer}><Play className="h-4 w-4 mr-1" />Start</Button>}
              </div>
            );
          })}
        </CardContent>
      </Card>
      {mover.dialog}
    </div>
  );
}
