import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ChevronLeft, ChevronRight, PauseCircle, PlayCircle, RotateCcw, ScanLine, AlertTriangle, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ALL_STAGES, StageKey, TriageFilter, casesWithLot, getStage, isOverdue, nextStage, prevStage, triage } from "@/lib/ld-production";
import { beep, useBarcodeScanner, useHoldCase } from "@/hooks/useLdProduction";
import { useAuth } from "@/hooks/useAuth";
import { useStageMover } from "./useStageMover";
import { HoldDialog, RemakeDialog } from "./CaseDialogs";

const COL_LIMIT = 20;
const TRIAGE_LABEL: Record<TriageFilter, string> = { late_rush: "Late & Rush", due_today: "Due today", on_hold: "On hold", ready: "Ready to ship" };

/** 9-stage manufacturing board with scanner, lot recall, batch advance and hold/remake actions. */
export function ProductionBoard({ cases }: { cases: any[] }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const triageParam = params.get("triage") as TriageFilter | null;
  const stageParam = params.get("stage");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [lot, setLot] = useState("");
  const [batchTo, setBatchTo] = useState<string>("next");
  const [holdCase, setHoldCase] = useState<any>(null);
  const [remakeCase, setRemakeCase] = useState<any>(null);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const mover = useStageMover();
  const release = useHoldCase();
  const { user, profile } = useAuth() as any;

  const visible = useMemo(() => (triageParam || stageParam ? triage(cases, triageParam ?? "late_rush", stageParam) : cases), [cases, triageParam, stageParam]);
  const byStage = useMemo(() => {
    const m: Record<string, any[]> = {};
    for (const c of visible) (m[getStage(c)] ||= []).push(c);
    return m;
  }, [visible]);
  const recalled = useMemo(() => casesWithLot(cases, lot), [cases, lot]);

  const handleScan = (code: string) => {
    const hit = cases.find((c) => c.case_number?.toLowerCase() === code.trim().toLowerCase());
    if (!hit) return toast.error(`No case found for ${code}`);
    beep();
    setSelected((s) => new Set(s).add(hit.id));
    toast.success(`Scanned ${hit.case_number} — selected`);
  };
  useBarcodeScanner(handleScan);

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const runBatch = () => {
    const items = cases.filter((c) => selected.has(c.id)).map((c) => ({ c, to: (batchTo === "next" ? nextStage(getStage(c)) : batchTo) as StageKey | null }))
      .filter((i): i is { c: any; to: StageKey } => !!i.to && i.to !== getStage(i.c));
    if (!items.length) return toast.info("Nothing to move.");
    mover.request(items);
    setSelected(new Set());
  };
  const clearTriage = () => { const p = new URLSearchParams(params); p.delete("triage"); p.delete("stage"); setParams(p); };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="gap-1"><ScanLine className="h-3.5 w-3.5" />Scanner ready — scan a case barcode to select it</Badge>
        <div className="relative">
          <Input value={lot} onChange={(e) => setLot(e.target.value)} placeholder="Lot recall: enter lot number" className="h-8 w-56" />
        </div>
        {(triageParam || stageParam) && (
          <Badge variant="secondary" className="gap-1">
            {stageParam ? ALL_STAGES.find((s) => s.key === stageParam)?.label : TRIAGE_LABEL[triageParam!]}
            <button onClick={clearTriage} aria-label="Clear filter"><X className="h-3 w-3" /></button>
          </Badge>
        )}
      </div>

      {lot.trim() && (
        <Alert variant={recalled.length ? "destructive" : "default"}>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>{recalled.length ? `${recalled.length} case(s) used lot ${lot}` : `No cases used lot ${lot}`}</AlertTitle>
          {recalled.length > 0 && (
            <AlertDescription className="flex flex-wrap gap-1 mt-1">
              {recalled.map((c) => <Button key={c.id} size="sm" variant="outline" className="h-6 text-xs" onClick={() => navigate(`/lab-dashboard/cases/${c.id}`)}>{c.case_number} · {c.client?.clinic_name || "—"}</Button>)}
            </AlertDescription>
          )}
        </Alert>
      )}

      {selected.size > 0 && (
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-md border bg-card p-2 shadow-sm">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <Select value={batchTo} onValueChange={setBatchTo}>
            <SelectTrigger className="h-8 w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="next">Advance to next stage</SelectItem>
              {ALL_STAGES.filter((s) => s.key !== "on_hold" && s.key !== "remake_spawned").map((s) => <SelectItem key={s.key} value={s.key}>Move to {s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={runBatch} disabled={mover.isPending}>Apply</Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
        </div>
      )}

      <div className="flex gap-3 overflow-x-auto pb-2">
        {ALL_STAGES.map((s) => {
          const list = byStage[s.key] ?? [];
          const lim = limits[s.key] ?? COL_LIMIT;
          return (
            <Card key={s.key} className={cn("w-64 shrink-0 border-border/50", s.key === "on_hold" && "border-amber-500/40")}>
              <CardHeader className="p-3 pb-2 border-b">
                <CardTitle className="text-sm flex items-center justify-between">{s.label}<Badge variant="secondary">{list.length}</Badge></CardTitle>
              </CardHeader>
              <CardContent className="p-2 space-y-2 max-h-[65vh] overflow-y-auto">
                {list.slice(0, lim).map((c) => {
                  const st = getStage(c); const nx = nextStage(st); const pv = prevStage(st);
                  const late = isOverdue(c);
                  return (
                    <div key={c.id} className={cn("rounded-md border p-2 text-xs space-y-1 bg-background", late && "border-destructive/60", selected.has(c.id) && "ring-2 ring-primary")}>
                      <div className="flex items-center gap-1.5">
                        <Checkbox checked={selected.has(c.id)} onCheckedChange={() => toggle(c.id)} aria-label={`Select ${c.case_number}`} />
                        <button className="font-mono font-semibold hover:underline" onClick={() => navigate(`/lab-dashboard/cases/${c.id}`)}>{c.case_number}</button>
                        {c.is_urgent && <Badge variant="destructive" className="h-4 px-1 text-[9px]">Rush</Badge>}
                        {late && <Badge variant="outline" className="h-4 px-1 text-[9px] border-destructive text-destructive">Late</Badge>}
                      </div>
                      <p className="truncate">{c.work_type_name || "—"}</p>
                      <p className="truncate text-muted-foreground">{c.client?.clinic_name || "—"} · {c.technician?.full_name || "Unassigned"}</p>
                      {st === "on_hold" && <p className="text-amber-700 dark:text-amber-400">{c.hold_reason}</p>}
                      <div className="flex items-center gap-1 pt-1">
                        {st === "on_hold" ? (
                          <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => release.mutate({ c, hold: false, by: user?.id, byName: profile?.full_name })}><PlayCircle className="h-3 w-3 mr-1" />Release</Button>
                        ) : st !== "remake_spawned" && (
                          <>
                            <Button size="icon" variant="ghost" className="h-6 w-6" disabled={!pv} onClick={() => pv && mover.request([{ c, to: pv }])} aria-label="Back one stage"><ChevronLeft className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-6 w-6" disabled={!nx} onClick={() => nx && mover.request([{ c, to: nx }])} aria-label="Forward one stage"><ChevronRight className="h-3.5 w-3.5" /></Button>
                            {st !== "delivered" && <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setHoldCase(c)} aria-label="Put on hold"><PauseCircle className="h-3.5 w-3.5" /></Button>}
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setRemakeCase(c)} aria-label="Create remake"><RotateCcw className="h-3.5 w-3.5" /></Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
                {list.length > lim && <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setLimits((l) => ({ ...l, [s.key]: lim + COL_LIMIT }))}>Show more ({list.length - lim})</Button>}
                {!list.length && <p className="text-center text-xs text-muted-foreground py-4">Empty</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
      {mover.dialog}
      {holdCase && <HoldDialog c={holdCase} open onOpenChange={(o) => !o && setHoldCase(null)} />}
      {remakeCase && <RemakeDialog c={remakeCase} open onOpenChange={(o) => !o && setRemakeCase(null)} />}
    </div>
  );
}
