import { useEffect, useMemo, useState } from "react";
import { CalendarClock, Check, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { useStaff } from "@/hooks/useStaff";
import { useChairNames } from "@/hooks/useClinicChairs";
import { useStaffSchedules, useUpsertStaffSchedule, type StaffScheduleRow } from "@/hooks/useStaffSchedules";
import { WEEKDAYS, WEEK_ORDER } from "@/lib/visit-flow";
import { cn } from "@/lib/utils";

const CLINICAL_ROLES = ["dentist", "associate_dentist", "hygienist", "assistant"];
const NO_CHAIR = "__none";

const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : "");

function defaultRow(staffId: string, day: number): StaffScheduleRow {
  const weekend = day === 0 || day === 6;
  return {
    staff_id: staffId,
    day_of_week: day,
    is_working: !weekend,
    shift_start: "09:00",
    shift_end: "17:00",
    break_start: "13:00",
    break_end: "14:00",
    chair: null,
  };
}

export default function StaffSchedulesPage() {
  const { data: staff = [] } = useStaff();
  const clinicians = staff.filter((s) => CLINICAL_ROLES.includes(s.role) && s.status === "active");
  const [staffId, setStaffId] = useState("");
  const chairs = useChairNames();
  const { data: saved = [], isLoading } = useStaffSchedules(staffId || undefined);
  const upsert = useUpsertStaffSchedule();
  const [rows, setRows] = useState<Record<number, StaffScheduleRow>>({});
  const [savedDay, setSavedDay] = useState<number | null>(null);

  useEffect(() => {
    if (!staffId && clinicians[0]) setStaffId(clinicians[0].id);
  }, [clinicians, staffId]);

  const savedKey = useMemo(() => JSON.stringify(saved), [saved]);
  useEffect(() => {
    if (!staffId) return;
    const next: Record<number, StaffScheduleRow> = {};
    WEEK_ORDER.forEach((d) => {
      const s = saved.find((r) => r.day_of_week === d);
      next[d] = s
        ? { ...s, shift_start: hhmm(s.shift_start), shift_end: hhmm(s.shift_end), break_start: hhmm(s.break_start) || null, break_end: hhmm(s.break_end) || null }
        : defaultRow(staffId, d);
    });
    setRows(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staffId, savedKey]);

  const save = (day: number, patch: Partial<StaffScheduleRow>) => {
    const row = { ...rows[day], ...patch };
    setRows((r) => ({ ...r, [day]: row }));
    if (row.is_working && row.shift_end <= row.shift_start) return; // wait for a valid shift
    upsert.mutate(row, { onSuccess: () => setSavedDay(day) });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Staff Schedules" description="Weekly working hours, breaks and default chair for each clinician">
        <div className="flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
          {upsert.isPending ? (<><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…</>) : savedDay !== null ? (<><Check className="h-3.5 w-3.5 text-primary" /> Saved</>) : null}
        </div>
        <Select value={staffId} onValueChange={(v) => { setStaffId(v); setSavedDay(null); }}>
          <SelectTrigger className="w-56"><SelectValue placeholder="Choose staff member" /></SelectTrigger>
          <SelectContent>
            {clinicians.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.full_name} <span className="text-muted-foreground capitalize">· {s.role.replace("_", " ")}</span></SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PageHeader>

      {clinicians.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No clinical staff yet" description="Add dentists, hygienists or assistants on the Staff page first." />
      ) : (
        <Card className="glass-card overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/20 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 px-4 text-left font-medium">Day</th>
                  <th className="py-3 px-4 text-left font-medium">Working</th>
                  <th className="py-3 px-4 text-left font-medium">Shift</th>
                  <th className="py-3 px-4 text-left font-medium">Break</th>
                  <th className="py-3 px-4 text-left font-medium">Chair</th>
                </tr>
              </thead>
              <tbody>
                {WEEK_ORDER.map((d) => {
                  const r = rows[d];
                  if (!r) return null;
                  const off = !r.is_working;
                  const bad = r.is_working && r.shift_end <= r.shift_start;
                  return (
                    <tr key={d} className={cn("border-b border-border/30 last:border-0", off && "bg-muted/20")}>
                      <td className="py-3 px-4 font-medium">{WEEKDAYS[d]}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Switch checked={r.is_working} disabled={isLoading} onCheckedChange={(v) => save(d, { is_working: v })} aria-label={`${WEEKDAYS[d]} working`} />
                          <span className={cn("text-xs", off ? "text-muted-foreground" : "text-primary")}>{off ? "Off" : "Available"}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <Input type="time" className={cn("h-8 w-28", bad && "border-destructive")} disabled={off} value={r.shift_start} onChange={(e) => setRows((x) => ({ ...x, [d]: { ...r, shift_start: e.target.value } }))} onBlur={() => save(d, {})} aria-label="Shift start" />
                          <span className="text-muted-foreground">–</span>
                          <Input type="time" className={cn("h-8 w-28", bad && "border-destructive")} disabled={off} value={r.shift_end} onChange={(e) => setRows((x) => ({ ...x, [d]: { ...r, shift_end: e.target.value } }))} onBlur={() => save(d, {})} aria-label="Shift end" />
                        </div>
                        {bad && <p className="text-[11px] text-destructive mt-1">End must be after start</p>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <Input type="time" className="h-8 w-28" disabled={off} value={r.break_start ?? ""} onChange={(e) => setRows((x) => ({ ...x, [d]: { ...r, break_start: e.target.value || null } }))} onBlur={() => save(d, {})} aria-label="Break start" />
                          <span className="text-muted-foreground">–</span>
                          <Input type="time" className="h-8 w-28" disabled={off} value={r.break_end ?? ""} onChange={(e) => setRows((x) => ({ ...x, [d]: { ...r, break_end: e.target.value || null } }))} onBlur={() => save(d, {})} aria-label="Break end" />
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Select value={r.chair ?? NO_CHAIR} disabled={off} onValueChange={(v) => save(d, { chair: v === NO_CHAIR ? null : v })}>
                          <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value={NO_CHAIR}>No default</SelectItem>
                            {chairs.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
