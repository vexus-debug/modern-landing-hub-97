import { useState, useMemo } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, AlertTriangle, Clock, Truck, ShieldCheck, Cog } from "lucide-react";
import {
  format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, addWeeks, subWeeks,
  addMonths, subMonths, addDays, subDays, isToday, isSameDay, isSameMonth, parseISO, isBefore,
} from "date-fns";
import { useLdCases, useLdStaff } from "@/hooks/useLabDashboard";
import { getStage, stageLabel } from "@/lib/ld-production";

type View = "month" | "week" | "day";

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-300",
  "in-progress": "bg-blue-100 text-blue-800 border-blue-300",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-300",
  delivered: "bg-purple-100 text-purple-800 border-purple-300",
};

const isOpen = (c: any) => c.status !== "completed" && c.status !== "delivered";

export default function LdCalendarPage() {
  const { data: cases = [] } = useLdCases();
  const { data: staff = [] } = useLdStaff();

  const [view, setView] = useState<View>("week");
  const [cursor, setCursor] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [selectedTechnician, setSelectedTechnician] = useState<string>("all");

  const technicians = staff.filter((s: any) => s.role === "technician" && s.status === "active");

  const days = useMemo(() => {
    if (view === "day") return [cursor];
    if (view === "week") return eachDayOfInterval({ start: startOfWeek(cursor, { weekStartsOn: 1 }), end: endOfWeek(cursor, { weekStartsOn: 1 }) });
    return eachDayOfInterval({ start: startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }) });
  }, [view, cursor]);

  const filteredCases = useMemo(() => {
    let f = (cases as any[]).filter((c) => c.due_date);
    if (selectedTechnician !== "all") f = f.filter((c) => c.assigned_technician_id === selectedTechnician);
    return f;
  }, [cases, selectedTechnician]);

  const casesForDay = (day: Date) => filteredCases.filter((c) => isSameDay(parseISO(c.due_date), day));

  const overdueCases = (cases as any[]).filter((c) => c.due_date && isBefore(parseISO(c.due_date), new Date()) && !isToday(parseISO(c.due_date)) && isOpen(c));
  const dueTodayCases = (cases as any[]).filter((c) => c.due_date && isToday(parseISO(c.due_date)) && isOpen(c));

  const techName = (id: string | null) => (id ? staff.find((s: any) => s.id === id)?.full_name || "Unknown" : "Unassigned");

  const step = (dir: 1 | -1) => {
    const next = view === "month" ? (dir > 0 ? addMonths : subMonths)(cursor, 1)
      : view === "week" ? (dir > 0 ? addWeeks : subWeeks)(cursor, 1)
      : (dir > 0 ? addDays : subDays)(cursor, 1);
    setCursor(next);
    if (view === "day") setSelectedDay(next);
  };

  const title = view === "month" ? format(cursor, "MMMM yyyy")
    : view === "week" ? `Week of ${format(days[0], "MMM dd, yyyy")}`
    : format(cursor, "EEEE, MMM dd, yyyy");

  // Day summary
  const summaryDay = view === "day" ? cursor : selectedDay;
  const daySet = casesForDay(summaryDay);
  const dispatch = daySet.filter((c) => isOpen(c) && ["ready_to_ship", "qc", "ceramics"].includes(getStage(c)));
  const pendingQc = filteredCases.filter((c) => getStage(c) === "qc");
  const milling = filteredCases.filter((c) => getStage(c) === "milling");

  const CaseChip = ({ c }: { c: any }) => (
    <div className={`text-xs p-1.5 rounded border ${statusColors[c.status] || "bg-muted"}`} title={`${c.case_number} - ${c.patient_name}`}>
      <p className="font-medium truncate">{c.case_number}</p>
      {view !== "month" && <p className="truncate text-[10px] opacity-80">{c.work_type_name}</p>}
      {view !== "month" && <p className="truncate text-[10px] opacity-60">{techName(c.assigned_technician_id)}</p>}
    </div>
  );

  const SummaryList = ({ icon: Icon, label, items }: { icon: any; label: string; items: any[] }) => (
    <div className="space-y-2">
      <p className="text-sm font-medium flex items-center gap-2"><Icon className="h-4 w-4 text-primary" />{label}<Badge variant="secondary">{items.length}</Badge></p>
      {items.length === 0 ? <p className="text-xs text-muted-foreground">None</p> : (
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {items.map((c) => (
            <div key={c.id} className="text-xs flex justify-between gap-2 p-2 rounded border">
              <span className="font-medium truncate">{c.case_number} · {c.patient_name}</span>
              <span className="text-muted-foreground shrink-0">{stageLabel(getStage(c))}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Production Calendar" description="Month, week and day view of case due dates" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className={overdueCases.length > 0 ? "border-destructive/50 bg-destructive/5" : ""}>
          <CardContent className="flex items-center gap-4 py-4">
            <AlertTriangle className={`h-6 w-6 ${overdueCases.length > 0 ? "text-destructive" : "text-muted-foreground"}`} />
            <div><p className="text-2xl font-bold">{overdueCases.length}</p><p className="text-sm text-muted-foreground">Overdue Cases</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 py-4">
            <Clock className="h-6 w-6 text-muted-foreground" />
            <div><p className="text-2xl font-bold">{dueTodayCases.length}</p><p className="text-sm text-muted-foreground">Due Today</p></div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4">
        <Card className="min-w-0">
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between pb-2">
            <CardTitle className="flex items-center gap-2 text-base"><CalendarIcon className="h-5 w-5 text-primary" />{title}</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <Tabs value={view} onValueChange={(v) => { setView(v as View); if (v === "day") setCursor(selectedDay); }}>
                <TabsList><TabsTrigger value="month">Month</TabsTrigger><TabsTrigger value="week">Week</TabsTrigger><TabsTrigger value="day">Day</TabsTrigger></TabsList>
              </Tabs>
              <Select value={selectedTechnician} onValueChange={setSelectedTechnician}>
                <SelectTrigger className="w-44"><SelectValue placeholder="All Technicians" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Technicians</SelectItem>
                  {technicians.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" onClick={() => step(-1)}><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="outline" size="sm" onClick={() => { setCursor(new Date()); setSelectedDay(new Date()); }}>Today</Button>
              <Button variant="outline" size="icon" onClick={() => step(1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </CardHeader>
          <CardContent>
            {view === "day" ? (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {casesForDay(cursor).map((c) => <CaseChip key={c.id} c={c} />)}
                {casesForDay(cursor).length === 0 && <p className="text-sm text-muted-foreground py-8">No cases due this day</p>}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <div className="grid grid-cols-7 gap-2 min-w-[640px]">
                  {view === "month" && ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                    <p key={d} className="text-xs text-center text-muted-foreground">{d}</p>
                  ))}
                  {days.map((day) => {
                    const dc = casesForDay(day);
                    const sel = isSameDay(day, selectedDay);
                    const faded = view === "month" && !isSameMonth(day, cursor);
                    return (
                      <button
                        type="button"
                        key={day.toISOString()}
                        onClick={() => setSelectedDay(day)}
                        className={`text-left border rounded-lg p-2 transition-colors ${view === "month" ? "min-h-[96px]" : "min-h-[200px]"} ${sel ? "border-primary ring-1 ring-primary" : isToday(day) ? "border-primary/60 bg-primary/5" : "border-border"} ${faded ? "opacity-40" : ""}`}
                      >
                        <div className="flex justify-between items-baseline mb-1">
                          {view === "week" && <span className="text-xs text-muted-foreground">{format(day, "EEE")}</span>}
                          <span className={`text-sm ${isToday(day) ? "font-bold text-primary" : ""}`}>{format(day, "d")}</span>
                        </div>
                        <div className="space-y-1">
                          {(view === "month" ? dc.slice(0, 3) : dc).map((c) => <CaseChip key={c.id} c={c} />)}
                          {view === "month" && dc.length > 3 && <p className="text-[10px] text-muted-foreground">+{dc.length - 3} more</p>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Day Summary · {format(summaryDay, "MMM dd")}</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <SummaryList icon={Truck} label="Due for dispatch" items={dispatch} />
            <SummaryList icon={ShieldCheck} label="Pending QC" items={pendingQc} />
            <SummaryList icon={Cog} label="In milling / printing" items={milling} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
