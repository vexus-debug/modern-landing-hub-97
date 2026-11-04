import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarPlus, ChevronLeft, ChevronRight, CalendarIcon, UserPlus, CalendarDays, Search } from "lucide-react";
import { addDays, subDays, format, startOfWeek, addWeeks, subWeeks, isSameDay } from "date-fns";
import { BookAppointmentDialog } from "@/components/dashboard/BookAppointmentDialog";
import { AppointmentDetailDialog } from "@/components/dashboard/AppointmentDetailDialog";
import { WalkInDialog } from "@/components/dashboard/WalkInDialog";
import { VisitActionsMenu } from "@/components/dashboard/VisitActionsMenu";
import { cn } from "@/lib/utils";
import { useAppointmentsByDate, type AppointmentRow } from "@/hooks/useAppointments";
import { useChairNames } from "@/hooks/useClinicChairs";
import { useCurrentStaff } from "@/hooks/useStaff";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TableSkeleton } from "@/components/dashboard/TableSkeleton";
import { EmptyState } from "@/components/dashboard/EmptyState";
import {
  APPOINTMENT_STATUSES,
  STATUS_LABELS,
  STATUS_STYLES,
  buildSlots,
  normalizeStatus,
  slotFor,
  timeToMinutes,
} from "@/lib/visit-flow";

const ALL = "all";

export default function AppointmentsPage() {
  const chairs = useChairNames();
  const { data: me } = useCurrentStaff();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookOpen, setBookOpen] = useState(false);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"day" | "week">("day");
  const [step, setStep] = useState<15 | 30>(30);
  const [selected, setSelected] = useState<AppointmentRow | null>(null);
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [chairFilter, setChairFilter] = useState(ALL);
  const [dentistFilter, setDentistFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [search, setSearch] = useState("");

  const { data: appointments = [], isLoading } = useAppointmentsByDate(currentDate);

  const dentists = useMemo(() => {
    const m = new Map<string, string>();
    appointments.forEach((a) => a.staff?.full_name && m.set(a.staff_id, a.staff.full_name));
    return [...m.entries()];
  }, [appointments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments
      .map((a) => ({
        ...a,
        patientName: a.patients ? `${a.patients.first_name} ${a.patients.last_name}` : "Unknown",
        dentist: a.staff?.full_name || "Unknown",
        treatment: a.treatments?.name || "N/A",
        statusKey: normalizeStatus(a.status),
      }))
      .filter((a) => scope === "all" || a.staff_id === me?.id)
      .filter((a) => chairFilter === ALL || a.chair === chairFilter)
      .filter((a) => dentistFilter === ALL || a.staff_id === dentistFilter)
      .filter((a) => statusFilter === ALL || a.statusKey === statusFilter)
      .filter((a) => !q || a.patientName.toLowerCase().includes(q))
      .sort((a, b) => (timeToMinutes(a.appointment_time) ?? 0) - (timeToMinutes(b.appointment_time) ?? 0));
  }, [appointments, scope, me?.id, chairFilter, dentistFilter, statusFilter, search]);

  const gridChairs = chairFilter === ALL ? chairs : [chairFilter];

  // Day runs 08:00-18:00 by default, stretched to fit any earlier/later booking.
  const slots = useMemo(() => {
    const mins = filtered.map((a) => timeToMinutes(a.appointment_time)).filter((m): m is number => m != null);
    const start = Math.min(8 * 60, ...mins.map((m) => m - (m % 60)));
    const end = Math.max(18 * 60, ...mins.map((m) => m + 60 - (m % 60)));
    return buildSlots(start, end, step);
  }, [filtered, step]);

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div className="space-y-6">
      <PageHeader title="Appointments" description="Manage and schedule patient visits">
        <Button size="sm" variant="outline" onClick={() => setWalkInOpen(true)}>
          <UserPlus className="mr-2 h-4 w-4" /> Walk-In
        </Button>
        <Button size="sm" onClick={() => setBookOpen(true)}>
          <CalendarPlus className="mr-2 h-4 w-4" /> Book Appointment
        </Button>
      </PageHeader>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex border border-border rounded-lg overflow-hidden">
          {(["all", "mine"] as const).map((s) => (
            <button key={s} className={cn("px-3 py-1.5 text-xs font-medium", scope === s ? "bg-secondary text-secondary-foreground" : "bg-muted/30 hover:bg-muted/60")} onClick={() => setScope(s)}>
              {s === "all" ? "All chairs" : "My appointments"}
            </button>
          ))}
        </div>
        <Select value={chairFilter} onValueChange={setChairFilter}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All operatories</SelectItem>
            {chairs.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={dentistFilter} onValueChange={setDentistFilter}>
          <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All dentists</SelectItem>
            {dentists.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {APPOINTMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="relative">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search patient" className="h-8 w-48 pl-8 text-xs" />
        </div>
      </div>

      <Tabs defaultValue="schedule">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="schedule">Operatory Grid</TabsTrigger>
          <TabsTrigger value="list">List View</TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="mt-4">
          <Card className="glass-card overflow-hidden">
            <CardHeader className="pb-3 border-b border-border/30">
              <div className="flex items-center gap-2 flex-wrap">
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Previous" onClick={() => setCurrentDate(viewMode === "day" ? subDays(currentDate, 1) : subWeeks(currentDate, 1))}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <CardTitle className="text-base">
                  {viewMode === "day" ? format(currentDate, "EEEE, MMMM d, yyyy") : `${format(weekStart, "MMM d")} — ${format(addDays(weekStart, 6), "MMM d, yyyy")}`}
                </CardTitle>
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Next" onClick={() => setCurrentDate(viewMode === "day" ? addDays(currentDate, 1) : addWeeks(currentDate, 1))}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" className="text-xs" onClick={() => setCurrentDate(new Date())}>Today</Button>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="text-xs"><CalendarIcon className="mr-1.5 h-3.5 w-3.5" /> Jump to date</Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={currentDate} onSelect={(d) => d && setCurrentDate(d)} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
                <div className="flex border border-border rounded-lg overflow-hidden">
                  {(["day", "week"] as const).map((v) => (
                    <button key={v} className={cn("px-3 py-1.5 text-xs font-medium capitalize", viewMode === v ? "bg-secondary text-secondary-foreground" : "bg-muted/30 hover:bg-muted/60")} onClick={() => setViewMode(v)}>{v}</button>
                  ))}
                </div>
                {viewMode === "day" && (
                  <div className="flex border border-border rounded-lg overflow-hidden">
                    {([15, 30] as const).map((v) => (
                      <button key={v} className={cn("px-3 py-1.5 text-xs font-medium", step === v ? "bg-secondary text-secondary-foreground" : "bg-muted/30 hover:bg-muted/60")} onClick={() => setStep(v)}>{v} min</button>
                    ))}
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {isLoading ? (
                <TableSkeleton columns={4} rows={8} />
              ) : viewMode === "day" ? (
                <table className="w-full text-sm min-w-[640px]">
                  <thead>
                    <tr className="border-b bg-muted/20">
                      <th className="sticky left-0 bg-card py-3 px-3 text-left font-medium text-muted-foreground text-xs uppercase tracking-wider w-24">Time</th>
                      {gridChairs.map((c) => (
                        <th key={c} className="py-3 px-3 text-left font-medium text-muted-foreground text-xs uppercase tracking-wider">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {slots.map((slot) => (
                      <tr key={slot} className="border-b border-border/20">
                        <td className="sticky left-0 bg-card py-2 px-3 text-xs text-muted-foreground font-mono align-top">{slot}</td>
                        {gridChairs.map((c) => {
                          const here = filtered.filter((a) => a.chair === c && slotFor(a.appointment_time, step) === slot);
                          return (
                            <td key={c} className="py-1 px-1.5 align-top space-y-1">
                              {here.map((apt) => (
                                <div
                                  key={apt.id}
                                  className={cn("rounded-lg border p-2 text-xs cursor-pointer hover:shadow-md transition-shadow", STATUS_STYLES[apt.statusKey])}
                                  onClick={() => setSelected(apt)}
                                >
                                  <div className="flex items-start justify-between gap-1">
                                    <p className="font-medium truncate">{apt.patientName}</p>
                                    <VisitActionsMenu appointmentId={apt.id} patientId={apt.patient_id} status={apt.status} onReschedule={() => setSelected(apt)} />
                                  </div>
                                  <p className="opacity-75 truncate">{apt.appointment_time} · {apt.treatment}</p>
                                  <p className="opacity-60 text-[10px]">{apt.dentist} · {STATUS_LABELS[apt.statusKey]}</p>
                                </div>
                              ))}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-6 text-sm text-muted-foreground text-center">
                  <p className="mb-4">Select a day to view appointments</p>
                  <div className="grid grid-cols-7 gap-2">
                    {weekDays.map((day) => (
                      <button
                        key={day.toISOString()}
                        className={cn("p-4 rounded-xl border border-border/40 text-center hover:bg-accent/40 transition-colors", isSameDay(day, new Date()) && "bg-secondary/10 border-secondary/30")}
                        onClick={() => { setCurrentDate(day); setViewMode("day"); }}
                      >
                        <div className="text-[10px] uppercase font-medium">{format(day, "EEE")}</div>
                        <div className="text-lg font-semibold mt-0.5 text-foreground">{format(day, "d")}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="list" className="mt-4">
          <Card className="glass-card overflow-hidden">
            <CardContent className="p-0 overflow-x-auto">
              {isLoading ? (
                <TableSkeleton columns={6} rows={6} />
              ) : filtered.length === 0 ? (
                <EmptyState icon={CalendarDays} title="No appointments" description="Nothing matches this day and these filters." actionLabel="Book Appointment" onAction={() => setBookOpen(true)} />
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/20 text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 px-4 text-left font-medium">Time</th>
                      <th className="py-3 px-4 text-left font-medium">Patient</th>
                      <th className="py-3 px-4 text-left font-medium hidden md:table-cell">Dentist</th>
                      <th className="py-3 px-4 text-left font-medium hidden md:table-cell">Chair</th>
                      <th className="py-3 px-4 text-left font-medium hidden sm:table-cell">Treatment</th>
                      <th className="py-3 px-4 text-left font-medium">Status</th>
                      <th className="py-3 px-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((apt) => (
                      <tr key={apt.id} className="border-b border-border/30 last:border-0 hover:bg-accent/30 cursor-pointer" onClick={() => setSelected(apt)}>
                        <td className="py-3 px-4 font-mono text-xs">{apt.appointment_time}</td>
                        <td className="py-3 px-4 font-medium">{apt.patientName}</td>
                        <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{apt.dentist}</td>
                        <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{apt.chair}</td>
                        <td className="py-3 px-4 hidden sm:table-cell text-muted-foreground">{apt.treatment}</td>
                        <td className="py-3 px-4">
                          <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium", STATUS_STYLES[apt.statusKey])}>{STATUS_LABELS[apt.statusKey]}</span>
                        </td>
                        <td className="py-3 px-2" onClick={(e) => e.stopPropagation()}>
                          <VisitActionsMenu appointmentId={apt.id} patientId={apt.patient_id} status={apt.status} onReschedule={() => setSelected(apt)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <BookAppointmentDialog open={bookOpen} onOpenChange={setBookOpen} />
      <WalkInDialog open={walkInOpen} onOpenChange={setWalkInOpen} />
      <AppointmentDetailDialog appointment={selected} open={!!selected} onOpenChange={(o) => !o && setSelected(null)} />
    </div>
  );
}
