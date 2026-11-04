import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNowStrict } from "date-fns";
import { Armchair, Clock, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useChairNames } from "@/hooks/useClinicChairs";
import { useTodayVisits, type VisitRow } from "@/hooks/useVisitQueue";
import { buildChairBoard } from "@/lib/operatory-board";
import { STATUS_LABELS, STATUS_STYLES, normalizeStatus } from "@/lib/visit-flow";
import { cn } from "@/lib/utils";

const name = (v: VisitRow | null) => (v?.patients ? `${v.patients.first_name} ${v.patients.last_name}` : "—");

/** Ticks every 30s so elapsed-time counters stay current without refetching. */
function useTick(ms = 30_000) {
  const [, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((t) => t + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}

export function LiveOperatoryBoard() {
  useTick();
  const chairs = useChairNames();
  const { data: visits = [], isLoading } = useTodayVisits();
  const board = useMemo(() => buildChairBoard(chairs, visits), [chairs, visits]);

  return (
    <Card className="glass-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Live Operatory Board</CardTitle>
            <CardDescription>Who is in each chair right now, and who is next</CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/dashboard/waiting-list">Waiting list <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {isLoading
            ? chairs.map((c) => <Skeleton key={c} className="h-36 rounded-xl" />)
            : board.map(({ chair, current, next }) => {
                const busy = !!current;
                return (
                  <div
                    key={chair}
                    className={cn(
                      "rounded-xl border p-4 space-y-3 transition-colors",
                      busy ? "border-secondary/50 bg-secondary/5" : "border-border bg-muted/30",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-semibold text-sm">
                        <Armchair className="h-4 w-4 text-muted-foreground" /> {chair}
                        {busy && <span className="h-2 w-2 rounded-full bg-secondary animate-breathe" aria-hidden />}
                      </span>
                      <Badge variant="outline" className={cn("text-[10px]", busy ? STATUS_STYLES["in-progress"] : "text-muted-foreground")}>
                        {busy ? "In use" : "Free"}
                      </Badge>
                    </div>
                    {current ? (
                      <div className="space-y-1">
                        <Link to={`/dashboard/patients/${current.patient_id}`} className="font-medium hover:underline">
                          {name(current)}
                        </Link>
                        <p className="text-xs text-muted-foreground">{current.staff?.full_name ?? "No doctor"} · {current.treatments?.name ?? current.visit_reason ?? "Visit"}</p>
                        {current.started_at && (
                          <p className="flex items-center gap-1 text-xs text-secondary">
                            <Clock className="h-3 w-3" /> {formatDistanceToNowStrict(new Date(current.started_at))} in chair
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No patient in chair</p>
                    )}
                    <div className="border-t border-border pt-2 text-xs">
                      <span className="text-muted-foreground">Next: </span>
                      {next ? (
                        <>
                          <span className="font-medium">{name(next)}</span>
                          <span className="text-muted-foreground"> · {STATUS_LABELS[normalizeStatus(next.status)]} · {next.appointment_time}</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">Nobody queued</span>
                      )}
                    </div>
                  </div>
                );
              })}
        </div>
      </CardContent>
    </Card>
  );
}
