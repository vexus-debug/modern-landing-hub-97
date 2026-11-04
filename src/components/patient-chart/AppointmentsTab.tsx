import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarPlus, Clock, User } from "lucide-react";
import { usePatientAppointments } from "@/hooks/useAppointments";
import { BookAppointmentDialog } from "@/components/dashboard/BookAppointmentDialog";

type Filter = "upcoming" | "past" | "cancelled";
const CANCELLED = ["cancelled", "no_show"];
const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  scheduled: "outline", confirmed: "secondary", arrived: "secondary", in_progress: "default",
  completed: "secondary", cancelled: "destructive", no_show: "destructive",
};

export function AppointmentsTab({ patientId, canBook }: { patientId: string; canBook: boolean }) {
  const { data: appts = [], isLoading } = usePatientAppointments(patientId);
  const [filter, setFilter] = useState<Filter>("upcoming");
  const [bookOpen, setBookOpen] = useState(false);

  const groups = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const g: Record<Filter, typeof appts> = { upcoming: [], past: [], cancelled: [] };
    appts.forEach((a) => {
      if (CANCELLED.includes(a.status)) g.cancelled.push(a);
      else if (a.appointment_date >= today && a.status !== "completed") g.upcoming.push(a);
      else g.past.push(a);
    });
    g.upcoming.reverse(); // soonest first
    return g;
  }, [appts]);

  const shown = groups[filter];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming ({groups.upcoming.length})</TabsTrigger>
            <TabsTrigger value="past">Past ({groups.past.length})</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled ({groups.cancelled.length})</TabsTrigger>
          </TabsList>
        </Tabs>
        {canBook && (
          <Button size="sm" onClick={() => setBookOpen(true)}>
            <CalendarPlus className="mr-1 h-3.5 w-3.5" /> Book Appointment
          </Button>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground py-6 text-center">Loading appointments...</p>
      ) : shown.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No {filter} appointments.</CardContent></Card>
      ) : (
        <Card>
          <CardContent className="py-4">
            <ol className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-border">
              {shown.map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute -left-6 top-1 h-4 w-4 rounded-full border-2 border-secondary bg-background" aria-hidden />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-sm">{a.treatments?.name || "Appointment"}</p>
                      <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-3 mt-0.5">
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{a.appointment_date} · {a.appointment_time?.slice(0, 5)}</span>
                        <span className="flex items-center gap-1"><User className="h-3 w-3" />{a.staff?.full_name || "—"}</span>
                        {a.chair && <span>{a.chair}</span>}
                      </p>
                      {a.notes && <p className="text-xs text-muted-foreground mt-1">{a.notes}</p>}
                    </div>
                    <Badge variant={STATUS_VARIANT[a.status] || "outline"} className="capitalize">{a.status.replace("_", " ")}</Badge>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {canBook && <BookAppointmentDialog open={bookOpen} onOpenChange={setBookOpen} preselectedPatientId={patientId} />}
    </div>
  );
}
