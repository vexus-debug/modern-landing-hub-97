import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Wallet, CalendarClock, Flame, Timer, PauseCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ACTIVE_STAGES, TriageFilter, computeKpis, getStage, intakeVsCompleted, isOpen, isOverdue, stageLabel, triage, workMix } from "@/lib/ld-production";

const fmt = (v: number) => `₦${Math.round(v).toLocaleString()}`;
const PIE = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--accent))", "hsl(var(--muted-foreground))", "hsl(var(--border))"];

/** Production command center: pulse KPIs, stage bar, velocity, work mix, triage and workload. */
export function CommandCenter({ cases }: { cases: any[] }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<TriageFilter>("late_rush");
  const [stage, setStage] = useState<string | null>(null);
  const k = useMemo(() => computeKpis(cases), [cases]);
  const velocity = useMemo(() => intakeVsCompleted(cases), [cases]);
  const mix = useMemo(() => workMix(cases), [cases]);
  const queue = useMemo(() => triage(cases, filter, stage).slice(0, 12), [cases, filter, stage]);
  const { clients, techs } = useMemo(() => {
    const cm = new Map<string, { name: string; open: number; late: number }>();
    const tm = new Map<string, { name: string; open: number }>();
    for (const c of cases.filter(isOpen)) {
      const cn_ = c.client?.clinic_name || "Walk-in";
      const e = cm.get(cn_) ?? { name: cn_, open: 0, late: 0 }; e.open++; if (isOverdue(c)) e.late++; cm.set(cn_, e);
      if (c.assigned_technician_id) {
        const t = tm.get(c.assigned_technician_id) ?? { name: c.technician?.full_name || "—", open: 0 }; t.open++; tm.set(c.assigned_technician_id, t);
      }
    }
    return { clients: [...cm.values()].sort((a, b) => b.open - a.open).slice(0, 5), techs: [...tm.entries()].sort((a, b) => b[1].open - a[1].open).slice(0, 5) };
  }, [cases]);

  const go = (q: string) => navigate(`/lab-dashboard/cases?view=pipeline&${q}`);
  const activeTotal = ACTIVE_STAGES.reduce((s, x) => s + (k.stageCounts[x.key] ?? 0), 0);

  const pulse = [
    { label: "Work in progress", value: fmt(k.wipValue), sub: `${k.inProduction} cases in production`, icon: Wallet, onClick: () => go("") },
    { label: "Due today", value: k.dueToday, sub: `${k.dueTodayReady} ready to ship`, icon: CalendarClock, onClick: () => go("triage=due_today") },
    { label: "Late & Rush", value: k.lateAndRush, sub: `${k.late} late · ${k.rush} rush`, icon: Flame, onClick: () => go("triage=late_rush"), alert: k.late > 0 },
    { label: "On-time (30 days)", value: k.onTimePct == null ? "—" : `${k.onTimePct}%`, sub: k.avgTatDays == null ? "No deliveries yet" : `Avg turnaround ${k.avgTatDays} days`, icon: Timer },
    { label: "On hold", value: k.onHold, sub: "Waiting on clinic", icon: PauseCircle, onClick: () => go("triage=on_hold"), alert: k.onHold > 0 },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
        {pulse.map((p) => (
          <Card key={p.label} onClick={p.onClick} className={cn("border-border/50 transition-shadow", p.onClick && "cursor-pointer hover:shadow-md", p.alert && "border-destructive/40")}>
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">{p.label}<p.icon className={cn("h-4 w-4", p.alert && "text-destructive")} /></div>
              <p className="text-2xl font-bold tabular-nums">{p.value}</p>
              <p className="text-[11px] text-muted-foreground">{p.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border/50">
        <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center justify-between">Production pipeline
          {k.bottleneck && <Badge variant="outline" className="border-destructive/50 text-destructive">Bottleneck: {stageLabel(k.bottleneck)}</Badge>}</CardTitle></CardHeader>
        <CardContent>
          <div className="flex h-9 w-full overflow-hidden rounded-md border">
            {ACTIVE_STAGES.map((s, i) => {
              const n = k.stageCounts[s.key] ?? 0;
              return (
                <button key={s.key} title={`${s.label}: ${n}`} onClick={() => go(`stage=${s.key}`)}
                  style={{ flexGrow: activeTotal ? Math.max(n, 0.4) : 1, opacity: 1 - i * 0.1 }}
                  className={cn("basis-0 text-[10px] font-semibold text-primary-foreground bg-primary hover:brightness-110 border-r border-background last:border-r-0", k.bottleneck === s.key && "bg-destructive")}>{n}</button>
              );
            })}
          </div>
          <div className="mt-1 grid grid-cols-6 text-[10px] text-muted-foreground">{ACTIVE_STAGES.map((s) => <span key={s.key} className="truncate">{s.label}</span>)}</div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-border/50 lg:col-span-2">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Intake vs completed (14 days)</CardTitle></CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={velocity}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={24} />
                <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="received" name="Received" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                <Bar dataKey="completed" name="Delivered" fill="hsl(var(--secondary))" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Work mix (open cases)</CardTitle></CardHeader>
          <CardContent className="h-56">
            {mix.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={mix} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                    {mix.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                  </Pie>
                  <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground text-center pt-16">No open cases</p>}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50">
        <CardHeader className="pb-2 space-y-2">
          <CardTitle className="text-sm">Needs attention</CardTitle>
          <Tabs value={stage ? `stage:${stage}` : filter} onValueChange={(v) => { if (v.startsWith("stage:")) { setStage(v.slice(6)); } else { setStage(null); setFilter(v as TriageFilter); } }}>
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="late_rush" className="text-xs">Late & Rush</TabsTrigger>
              <TabsTrigger value="due_today" className="text-xs">Due today</TabsTrigger>
              <TabsTrigger value="on_hold" className="text-xs">On hold</TabsTrigger>
              <TabsTrigger value="ready" className="text-xs">Ready to ship</TabsTrigger>
              {ACTIVE_STAGES.slice(0, 5).map((s) => <TabsTrigger key={s.key} value={`stage:${s.key}`} className="text-xs">{s.label}</TabsTrigger>)}
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-muted/30 text-xs text-muted-foreground">
              <th className="text-left p-2">Case</th><th className="text-left p-2">Clinic</th><th className="text-left p-2">Work</th><th className="text-left p-2">Stage</th><th className="text-left p-2">Due</th><th className="p-2" />
            </tr></thead>
            <tbody>
              {queue.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="p-2 font-mono text-xs">{c.case_number} {c.is_urgent && <Badge variant="destructive" className="ml-1 h-4 px-1 text-[9px]">Rush</Badge>}</td>
                  <td className="p-2 text-xs">{c.client?.clinic_name || "—"}</td>
                  <td className="p-2 text-xs truncate max-w-[160px]">{c.work_type_name}</td>
                  <td className="p-2 text-xs">{stageLabel(getStage(c))}</td>
                  <td className={cn("p-2 text-xs", isOverdue(c) && "text-destructive font-semibold")}>{c.due_date || "—"}</td>
                  <td className="p-2 text-right"><Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => navigate(`/lab-dashboard/cases/${c.id}`)}>Open</Button></td>
                </tr>
              ))}
              {!queue.length && <tr><td colSpan={6} className="p-6 text-center text-xs text-muted-foreground">Nothing here — all clear.</td></tr>}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border/50">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Busiest clients</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {clients.map((c) => (
              <div key={c.name} className="flex items-center justify-between text-sm">
                <span className="truncate">{c.name}</span>
                <span className="flex gap-1"><Badge variant="secondary">{c.open} open</Badge>{c.late > 0 && <Badge variant="destructive">{c.late} late</Badge>}</span>
              </div>
            ))}
            {!clients.length && <p className="text-xs text-muted-foreground">No open cases</p>}
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Bench workload</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {techs.map(([id, t]) => (
              <button key={id} onClick={() => navigate(`/lab-dashboard/cases?tech=${id}`)} className="flex w-full items-center justify-between text-sm hover:underline">
                <span className="truncate">{t.name}</span><Badge variant="secondary">{t.open} on bench</Badge>
              </button>
            ))}
            {!techs.length && <p className="text-xs text-muted-foreground">No assigned cases</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
