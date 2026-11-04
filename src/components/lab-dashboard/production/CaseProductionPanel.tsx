import { lazy, Suspense, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, PauseCircle, PlayCircle, RotateCcw, Box, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ACTIVE_STAGES, getStage, nextStage, prevStage, stageLabel } from "@/lib/ld-production";
import { useHoldCase, useUpdateCaseFields } from "@/hooks/useLdProduction";
import { useAuth } from "@/hooks/useAuth";
import { useStageMover } from "./useStageMover";
import { HoldDialog, RemakeDialog } from "./CaseDialogs";
import { PrintTravelerButton } from "./PrintTravelerButton";

const StlViewer = lazy(() => import("./StlViewer"));

/** Stage stepper, hold/remake, traveler slip, material lots and 3D scan viewer for one case. */
export function CaseProductionPanel({ c, stlUrls = [] }: { c: any; stlUrls?: string[] }) {
  const st = getStage(c); const nx = nextStage(st); const pv = prevStage(st);
  const mover = useStageMover();
  const release = useHoldCase();
  const save = useUpdateCaseFields();
  const { user, profile } = useAuth() as any;
  const [hold, setHold] = useState(false);
  const [remake, setRemake] = useState(false);
  const [lot, setLot] = useState("");
  const [stl, setStl] = useState<string | File | null>(stlUrls[0] ?? null);
  const lots: string[] = c.material_lots ?? [];
  const activeIdx = ACTIVE_STAGES.findIndex((s) => s.key === st);
  const teeth: { tooth: number; role: string }[] = c.teeth ?? [];
  const sm = c.shade_map ?? {};

  const addLot = () => { const v = lot.trim(); if (!v || lots.includes(v)) return; save.mutate({ id: c.id, material_lots: [...lots, v] }); setLot(""); };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-sm flex items-center gap-2">Production <Badge variant={st === "on_hold" ? "destructive" : "secondary"}>{stageLabel(st)}</Badge></CardTitle>
        <div className="flex flex-wrap gap-2">
          <PrintTravelerButton c={c} />
          {st === "on_hold" ? (
            <Button size="sm" variant="outline" onClick={() => release.mutate({ c, hold: false, by: user?.id, byName: profile?.full_name })}><PlayCircle className="h-4 w-4 mr-1" />Release hold</Button>
          ) : st !== "remake_spawned" && (
            <>
              <Button size="sm" variant="outline" disabled={!pv} onClick={() => pv && mover.request([{ c, to: pv }])}><ChevronLeft className="h-4 w-4" />Back</Button>
              <Button size="sm" disabled={!nx} onClick={() => nx && mover.request([{ c, to: nx }])}>{nx ? stageLabel(nx) : "Done"}<ChevronRight className="h-4 w-4" /></Button>
              {st !== "delivered" && <Button size="sm" variant="outline" onClick={() => setHold(true)}><PauseCircle className="h-4 w-4 mr-1" />Hold</Button>}
              <Button size="sm" variant="outline" onClick={() => setRemake(true)}><RotateCcw className="h-4 w-4 mr-1" />Remake</Button>
            </>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-6 gap-1">
          {ACTIVE_STAGES.map((s, i) => (
            <div key={s.key} className={cn("rounded px-1 py-1.5 text-center text-[10px] font-medium",
              st === "delivered" || i < activeIdx ? "bg-primary/20 text-foreground" : i === activeIdx ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{s.label}</div>
          ))}
        </div>
        {st === "on_hold" && <p className="text-sm text-destructive">On hold: {c.hold_reason}{c.hold_notes ? ` — ${c.hold_notes}` : ""}</p>}
        {c.remake_fault && <p className="text-sm text-muted-foreground">Remake fault: <span className="capitalize">{c.remake_fault}</span>{c.remake_notes ? ` — ${c.remake_notes}` : ""}</p>}

        <div className="grid gap-3 sm:grid-cols-3 text-sm">
          <div><p className="text-[10px] uppercase text-muted-foreground">Teeth</p><p>{teeth.length ? teeth.map((t) => `${t.tooth} ${t.role}`).join(", ") : "—"}</p></div>
          <div><p className="text-[10px] uppercase text-muted-foreground">Shade map</p><p>{sm.cervical || sm.body || sm.incisal || sm.stump ? `C ${sm.cervical || "—"} / B ${sm.body || "—"} / I ${sm.incisal || "—"}${sm.stump ? ` · ${sm.stump}` : ""}` : c.shade || "—"}</p></div>
          <div><p className="text-[10px] uppercase text-muted-foreground">Material</p><p>{c.material || "—"}</p></div>
        </div>

        <div>
          <p className="text-[10px] uppercase text-muted-foreground mb-1">Material lots used</p>
          <div className="flex flex-wrap gap-1 mb-2">
            {lots.map((l) => (
              <Badge key={l} variant="outline" className="gap-1 font-mono">{l}
                <button aria-label={`Remove ${l}`} onClick={() => save.mutate({ id: c.id, material_lots: lots.filter((x) => x !== l) })}><X className="h-3 w-3" /></button>
              </Badge>
            ))}
            {!lots.length && <span className="text-xs text-muted-foreground">None recorded</span>}
          </div>
          <div className="flex gap-2">
            <Input value={lot} onChange={(e) => setLot(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addLot()} placeholder="Lot number (e.g. disc, resin)" className="h-8 max-w-xs" />
            <Button size="sm" variant="outline" onClick={addLot} disabled={!lot.trim()}>Add lot</Button>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <p className="text-[10px] uppercase text-muted-foreground flex items-center gap-1"><Box className="h-3 w-3" />3D scan (STL)</p>
            {stlUrls.map((u, i) => <Button key={u} size="sm" variant="ghost" className="h-6 text-xs" onClick={() => setStl(u)}>Scan {i + 1}</Button>)}
            <label className="text-xs underline cursor-pointer">Open STL file
              <input type="file" accept=".stl" className="hidden" onChange={(e) => e.target.files?.[0] && setStl(e.target.files[0])} />
            </label>
          </div>
          {stl ? <Suspense fallback={<div className="h-80 rounded-md bg-muted animate-pulse" />}><StlViewer src={stl} /></Suspense>
            : <p className="text-xs text-muted-foreground">No 3D scan attached. Upload an .stl in Photos or open one here to view it.</p>}
        </div>
      </CardContent>
      {mover.dialog}
      {hold && <HoldDialog c={c} open onOpenChange={setHold} />}
      {remake && <RemakeDialog c={c} open onOpenChange={setRemake} />}
    </Card>
  );
}
