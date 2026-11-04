import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { UserPlus, Bell, Play, CheckCircle2, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { TableSkeleton } from "@/components/dashboard/TableSkeleton";
import { CheckInDialog } from "@/components/dashboard/CheckInDialog";
import { VisitActionsMenu } from "@/components/dashboard/VisitActionsMenu";
import { useTodayVisits, useVisitAction, playCallChime, type VisitRow } from "@/hooks/useVisitQueue";
import { queueStage, sortQueue, type QueueStage } from "@/lib/visit-flow";
import { cn } from "@/lib/utils";

const STAGES: { key: QueueStage; label: string }[] = [
  { key: "waiting", label: "Waiting" },
  { key: "called", label: "Called" },
  { key: "in_progress", label: "In progress" },
  { key: "completed", label: "Completed" },
];

const PRIORITY_STYLE: Record<string, string> = {
  urgent: "bg-destructive/15 text-destructive border-destructive/30",
  normal: "bg-primary/10 text-primary border-primary/20",
  low: "bg-muted text-muted-foreground border-border",
};

function since(row: VisitRow, stage: QueueStage) {
  const ts = stage === "waiting" ? row.checked_in_at : stage === "called" ? row.called_at : stage === "in_progress" ? row.started_at : row.completed_at;
  return ts ? formatDistanceToNow(new Date(ts), { addSuffix: false }) : "—";
}

export default function WaitingListPage() {
  const navigate = useNavigate();
  const [checkInOpen, setCheckInOpen] = useState(false);
  const { data: visits = [], isLoading } = useTodayVisits();
  const action = useVisitAction();

  const byStage = useMemo(() => {
    const map: Record<QueueStage, VisitRow[]> = { waiting: [], called: [], in_progress: [], completed: [] };
    visits.forEach((v) => {
      const s = queueStage(v.status);
      if (s) map[s].push(v);
    });
    map.waiting = sortQueue(map.waiting);
    map.called = sortQueue(map.called);
    return map;
  }, [visits]);

  const call = (v: VisitRow) => {
    playCallChime();
    action.mutate({ id: v.id, action: "call" });
  };
  const start = (v: VisitRow) =>
    action.mutate({ id: v.id, action: "start" }, { onSuccess: () => navigate(`/dashboard/patients/${v.patient_id}`) });
  const complete = (v: VisitRow) => action.mutate({ id: v.id, action: "complete" });

  return (
    <div className="space-y-6">
      <PageHeader title="Waiting List" description="Today's arrivals, from the waiting room to the chair">
        <Button size="sm" onClick={() => setCheckInOpen(true)}>
          <UserPlus className="mr-2 h-4 w-4" /> Check in patient
        </Button>
      </PageHeader>

      <Tabs defaultValue="waiting">
        <TabsList className="bg-muted/50 flex-wrap h-auto">
          {STAGES.map((s) => (
            <TabsTrigger key={s.key} value={s.key} className="gap-2">
              {s.label}
              <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">{byStage[s.key].length}</Badge>
            </TabsTrigger>
          ))}
        </TabsList>

        {STAGES.map((s) => (
          <TabsContent key={s.key} value={s.key} className="mt-4">
            {isLoading ? (
              <TableSkeleton columns={5} rows={4} />
            ) : byStage[s.key].length === 0 ? (
              <EmptyState
                icon={Users}
                title={`No one ${s.label.toLowerCase()}`}
                description="Patients appear here as they move through today's visits."
                actionLabel={s.key === "waiting" ? "Check in patient" : undefined}
                onAction={s.key === "waiting" ? () => setCheckInOpen(true) : undefined}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {byStage[s.key].map((v) => {
                  const name = v.patients ? `${v.patients.first_name} ${v.patients.last_name}` : "Unknown patient";
                  return (
                    <Card key={v.id} className={cn("glass-card", v.priority === "urgent" && "border-destructive/40")}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{name}</p>
                            <p className="text-xs text-muted-foreground">
                              Arrived {v.checked_in_at ? new Date(v.checked_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : v.appointment_time}
                              {v.is_walk_in && " · Walk-in"}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize", PRIORITY_STYLE[v.priority] ?? PRIORITY_STYLE.normal)}>
                              {v.priority}
                            </span>
                            <VisitActionsMenu appointmentId={v.id} patientId={v.patient_id} status={v.status} />
                          </div>
                        </div>
                        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                          <dt className="text-muted-foreground">Reason</dt>
                          <dd className="truncate">{v.visit_reason || v.treatments?.name || "—"}</dd>
                          <dt className="text-muted-foreground">Doctor</dt>
                          <dd className="truncate">{v.staff?.full_name ?? "—"}</dd>
                          <dt className="text-muted-foreground">Chair</dt>
                          <dd className="truncate">{v.chair ?? "—"}</dd>
                          <dt className="text-muted-foreground">{s.key === "completed" ? "Finished" : "Time in stage"}</dt>
                          <dd className="font-mono">{since(v, s.key)}{s.key === "completed" ? " ago" : ""}</dd>
                        </dl>
                        {s.key !== "completed" && (
                          <div className="flex gap-2">
                            {s.key === "waiting" && (
                              <Button size="sm" variant="outline" className="flex-1" onClick={() => call(v)} disabled={action.isPending}>
                                <Bell className="mr-1.5 h-3.5 w-3.5" /> Call
                              </Button>
                            )}
                            {(s.key === "waiting" || s.key === "called") && (
                              <Button size="sm" className="flex-1" onClick={() => start(v)} disabled={action.isPending}>
                                <Play className="mr-1.5 h-3.5 w-3.5" /> Start visit
                              </Button>
                            )}
                            {s.key === "in_progress" && (
                              <Button size="sm" className="flex-1" onClick={() => complete(v)} disabled={action.isPending}>
                                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Complete
                              </Button>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <CheckInDialog open={checkInOpen} onOpenChange={setCheckInOpen} />
    </div>
  );
}
