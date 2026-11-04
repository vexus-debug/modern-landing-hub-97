import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { remakeMetrics, rankBy } from "@/lib/ld-workflow";

const naira = (n: number) => `₦${Math.round(n).toLocaleString()}`;

/** 90-day remake rate, free remake cost and who/what causes remakes. */
export function RemakeMetrics({ cases, staff }: { cases: any[]; staff: any[] }) {
  const m = useMemo(() => remakeMetrics(cases), [cases]);
  const techName = (id?: string | null) => staff.find((s) => s.id === id)?.full_name ?? "Unassigned";
  const lists = [
    { title: "By clinic", rows: rankBy(m.remakes, (r: any) => r.client?.clinic_name) },
    { title: "By work type", rows: rankBy(m.remakes, (r: any) => r.work_type?.name ?? r.work_type_name) },
    { title: "By technician", rows: rankBy(m.remakes, (r: any) => techName(r.original_technician_id ?? r.assigned_technician_id)) },
    { title: "By fault", rows: rankBy(m.remakes, (r: any) => r.remake_fault) },
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card><CardContent className="py-4"><p className="text-2xl font-bold">{m.rate}%</p><p className="text-xs text-muted-foreground">Remake rate (last 90 days)</p></CardContent></Card>
        <Card><CardContent className="py-4"><p className="text-2xl font-bold">{m.remakes.length}</p><p className="text-xs text-muted-foreground">Remakes of {m.total} cases</p></CardContent></Card>
        <Card><CardContent className="py-4"><p className="text-2xl font-bold">{naira(m.freeValue)}</p><p className="text-xs text-muted-foreground">Work redone free ({m.freeCount} remakes)</p></CardContent></Card>
      </div>
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
        {lists.map((l) => (
          <Card key={l.title}>
            <CardHeader className="pb-2"><CardTitle className="text-sm">{l.title}</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-sm">
              {l.rows.length === 0 && <p className="text-muted-foreground">No remakes.</p>}
              {l.rows.map(([k, n]) => <div key={k} className="flex justify-between"><span className="truncate">{k}</span><span className="font-medium">{n}</span></div>)}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
