import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Armchair, ClipboardList, FileText, PhoneCall, Receipt, Printer, CalendarDays } from "lucide-react";
import type { OverviewRole } from "@/lib/overview-role";

export interface ScheduleItem {
  id: string;
  patientId: string | null;
  dentistId: string | null;
  time: string;
  patientName: string;
  dentist: string;
  chair: string;
  treatment: string;
  status: string;
}

export function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount);
}

export interface PulseItem { label: string; value: string | number; tone?: "default" | "warn" }

export function PulseRibbon({ items }: { items: PulseItem[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-px rounded-xl overflow-hidden border border-border bg-border">
      {items.map((it) => (
        <div key={it.label} className="bg-card px-4 py-3">
          <p className={`text-2xl font-semibold tabular-nums tracking-tight ${it.tone === "warn" ? "text-destructive" : "text-foreground"}`}>
            {it.value}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">{it.label}</p>
        </div>
      ))}
    </div>
  );
}

function AlertTags({ alerts }: { alerts?: string[] }) {
  if (!alerts?.length) return null;
  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {alerts.slice(0, 3).map((a) => (
        <span key={a} className="inline-flex items-center gap-1 rounded-md bg-destructive/10 text-destructive px-1.5 py-0.5 text-[11px] font-medium">
          <AlertTriangle className="h-3 w-3" aria-hidden />{a}
        </span>
      ))}
    </div>
  );
}

const statusLabel: Record<string, string> = {
  scheduled: "Booked", "in-progress": "In chair", completed: "Done", cancelled: "Cancelled",
};

export function ClinicalDaySheet({ items, alerts, title }: { items: ScheduleItem[]; alerts: Record<string, string[]>; title: string }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{items.length} patient{items.length === 1 ? "" : "s"} on the list today</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {items.length === 0 ? (
          <EmptyRow />
        ) : (
          <ul className="divide-y divide-border">
            {items.map((a) => (
              <li key={a.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="w-14 shrink-0 font-semibold tabular-nums">{a.time}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{a.patientName}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {a.treatment}<span className="hidden sm:inline"> · Chair {a.chair}</span>
                  </p>
                  <AlertTags alerts={a.patientId ? alerts[a.patientId] : undefined} />
                </div>
                <Badge variant="outline" className="w-fit">{statusLabel[a.status] ?? a.status}</Badge>
                <div className="grid grid-cols-3 sm:flex gap-2">
                  <Button size="sm" variant="secondary" className="min-h-11 sm:min-h-9" asChild>
                    <Link to="/dashboard/appointments"><Armchair className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Seat</span></Link>
                  </Button>
                  <Button size="sm" variant="outline" className="min-h-11 sm:min-h-9" asChild>
                    <Link to={a.patientId ? `/dashboard/patients/${a.patientId}` : "/dashboard/patients"}><FileText className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Chart</span></Link>
                  </Button>
                  <Button size="sm" variant="outline" className="min-h-11 sm:min-h-9" asChild>
                    <Link to="/dashboard/treatment-plans"><ClipboardList className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Plan</span></Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyRow() {
  return (
    <div className="py-10 flex flex-col items-center gap-2 text-center">
      <CalendarDays className="h-6 w-6 text-muted-foreground" aria-hidden />
      <p className="text-sm text-muted-foreground">No patients booked for today</p>
    </div>
  );
}

export function PatientFlowTriage({ items, alerts }: { items: ScheduleItem[]; alerts: Record<string, string[]> }) {
  const lanes = [
    { key: "lobby", title: "Waiting", list: items.filter((a) => a.status === "scheduled"), action: { label: "Call in", icon: PhoneCall, to: "/dashboard/appointments" } },
    { key: "chair", title: "In the chair", list: items.filter((a) => a.status === "in-progress"), action: null },
    { key: "out", title: "Check-out & billing", list: items.filter((a) => a.status === "completed"), action: { label: "Collect payment", icon: Receipt, to: "/dashboard/billing" } },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {lanes.map((lane) => (
        <Card key={lane.key}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              {lane.title}<span className="tabular-nums text-muted-foreground font-normal">{lane.list.length}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {lane.list.length === 0 && <p className="text-xs text-muted-foreground py-4 text-center">Nobody here</p>}
            {lane.list.map((a) => (
              <div key={a.id} className="rounded-lg border border-border p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-medium text-sm truncate">{a.patientName}</p>
                  <span className="text-xs tabular-nums text-muted-foreground">{a.time}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate">{a.treatment} · {a.dentist}</p>
                <AlertTags alerts={a.patientId ? alerts[a.patientId] : undefined} />
                {lane.action && (
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="secondary" className="flex-1 min-h-11 sm:min-h-9" asChild>
                      <Link to={lane.action.to}><lane.action.icon className="h-4 w-4 mr-1" />{lane.action.label}</Link>
                    </Button>
                    {lane.key === "out" && (
                      <Button size="sm" variant="outline" className="min-h-11 sm:min-h-9" asChild aria-label="Print invoice">
                        <Link to="/dashboard/billing"><Printer className="h-4 w-4" /></Link>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export const VIEW_AS_OPTIONS: { role: OverviewRole; label: string }[] = [
  { role: "admin", label: "Owner" },
  { role: "dentist", label: "Dentist" },
  { role: "receptionist", label: "Front desk" },
  { role: "accountant", label: "Accounts" },
];
