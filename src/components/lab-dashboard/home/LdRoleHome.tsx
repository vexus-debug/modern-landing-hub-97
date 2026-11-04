import { Link } from "react-router-dom";
import { format, isToday } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle2, ClipboardList, Clock, Inbox, Truck, Users, Wrench } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLdCases, useLdStaff } from "@/hooks/useLabDashboard";
import { useLdPickupSchedules } from "@/hooks/useLdExtendedFeatures";
import { benchQueue, unassignedCases, type LabOverviewRole } from "@/lib/ld-overview-role";
import { getStage, stageLabel } from "@/lib/ld-production";

type Stat = { label: string; value: number; icon: typeof Clock; alert?: boolean };

function Stats({ items }: { items: Stat[] }) {
  return (
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
      {items.map((s) => (
        <Card key={s.label} className={s.alert && s.value > 0 ? "border-destructive/40" : ""}>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">{s.label}</p>
              <p className="text-2xl font-bold">{s.value}</p>
            </div>
            <s.icon className={`h-5 w-5 ${s.alert && s.value > 0 ? "text-destructive" : "text-primary"}`} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function CaseList({ title, cases, empty, action }: { title: string; cases: any[]; empty: string; action?: { to: string; label: string } }) {
  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm">{title} <span className="text-muted-foreground">({cases.length})</span></CardTitle>
        {action && <Button asChild size="sm" variant="outline"><Link to={action.to}>{action.label}</Link></Button>}
      </CardHeader>
      <CardContent className="space-y-2">
        {cases.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">{empty}</p>
        ) : cases.slice(0, 8).map((c) => (
          <Link key={c.id} to={`/lab-dashboard/cases/${c.id}`} className="block p-3 rounded-lg border hover:bg-muted/40">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium truncate">{c.case_number} · {c.work_type_name || c.job_description || "Case"}</span>
              <div className="flex gap-1 shrink-0">
                {c.is_urgent && <Badge variant="destructive" className="text-[10px] h-5">Urgent</Badge>}
                <Badge variant="outline" className="text-[10px] h-5">{stageLabel(getStage(c))}</Badge>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {c.patient_name}{c.shade ? ` · Shade ${c.shade}` : ""}{c.due_date ? ` · Due ${format(new Date(c.due_date), "MMM d")}` : ""}
            </p>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

const isOverdue = (c: any) => c.due_date && new Date(c.due_date) < new Date() && !["delivered", "ready"].includes(c.status);
const dueToday = (c: any) => c.due_date && isToday(new Date(c.due_date)) && c.status !== "delivered";

function ManagerHome({ cases, staff }: { cases: any[]; staff: any[] }) {
  const open = cases.filter((c) => c.status !== "delivered");
  const stages = open.reduce<Record<string, number>>((m, c) => { const s = getStage(c); m[s] = (m[s] || 0) + 1; return m; }, {});
  const techs = staff.filter((s) => s.status === "active");
  return (
    <>
      <Stats items={[
        { label: "Open cases", value: open.length, icon: ClipboardList },
        { label: "Urgent", value: open.filter((c) => c.is_urgent).length, icon: AlertTriangle, alert: true },
        { label: "Due today", value: open.filter(dueToday).length, icon: Clock },
        { label: "Overdue", value: open.filter(isOverdue).length, icon: AlertTriangle, alert: true },
      ]} />
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Cases at each stage</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {Object.entries(stages).map(([s, n]) => <Badge key={s} variant="secondary" className="text-xs">{stageLabel(s as any)}: {n}</Badge>)}
          {open.length === 0 && <p className="text-xs text-muted-foreground">No open cases</p>}
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Technician workload</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {techs.map((t) => (
              <div key={t.id} className="flex justify-between text-sm"><span>{t.full_name}</span><span className="font-semibold">{benchQueue(cases, t.id).length} open</span></div>
            ))}
            <div className="flex justify-between text-sm text-muted-foreground"><span>Not assigned</span><span>{unassignedCases(cases).length}</span></div>
          </CardContent>
        </Card>
        <CaseList title="Overdue" cases={open.filter(isOverdue)} empty="Nothing overdue" action={{ to: "/lab-dashboard/cases", label: "Case Board" }} />
      </div>
    </>
  );
}

function TechnicianHome({ cases, staff }: { cases: any[]; staff: any[] }) {
  const { user } = useAuth();
  const me = staff.find((s) => s.user_id === user?.id);
  const mine = benchQueue(cases, me?.id);
  return (
    <>
      {!me && <p className="text-sm text-muted-foreground">Your login is not linked to a staff profile yet. Ask the admin to link it.</p>}
      <Stats items={[
        { label: "My open cases", value: mine.length, icon: Wrench },
        { label: "Urgent", value: mine.filter((c) => c.is_urgent).length, icon: AlertTriangle, alert: true },
        { label: "Due today", value: mine.filter(dueToday).length, icon: Clock },
        { label: "Overdue", value: mine.filter(isOverdue).length, icon: AlertTriangle, alert: true },
      ]} />
      <CaseList title="My bench" cases={mine} empty="No cases assigned to you" action={{ to: "/lab-dashboard/bench", label: "Open My Bench" }} />
    </>
  );
}

function ClerkHome({ cases }: { cases: any[] }) {
  const unassigned = unassignedCases(cases);
  const incoming = cases.filter((c) => c.status === "pending");
  const missingShade = incoming.filter((c) => !c.shade);
  const ready = cases.filter((c) => c.status === "ready");
  return (
    <>
      <Stats items={[
        { label: "New / pending", value: incoming.length, icon: Inbox },
        { label: "Not assigned", value: unassigned.length, icon: Users, alert: true },
        { label: "Missing shade", value: missingShade.length, icon: AlertTriangle, alert: true },
        { label: "Ready to send", value: ready.length, icon: CheckCircle2 },
      ]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <CaseList title="Waiting for a technician" cases={unassigned} empty="Every case has a technician" action={{ to: "/lab-dashboard/cases", label: "Register case" }} />
        <CaseList title="Missing shade details" cases={missingShade} empty="No missing details" />
      </div>
    </>
  );
}

function RiderHome() {
  const { user } = useAuth();
  const { data: runs = [] } = useLdPickupSchedules();
  const mine = (runs as any[]).filter((r) => (!r.rider_user_id || r.rider_user_id === user?.id) && !["completed", "cancelled"].includes(r.status));
  const today = mine.filter((r) => isToday(new Date(r.pickup_date)));
  return (
    <>
      <Stats items={[
        { label: "Today's runs", value: today.length, icon: Truck },
        { label: "On the way", value: mine.filter((r) => r.status === "in-progress").length, icon: Clock },
        { label: "Urgent", value: mine.filter((r) => r.urgency === "urgent").length, icon: AlertTriangle, alert: true },
        { label: "All open runs", value: mine.length, icon: ClipboardList },
      ]} />
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm">My run sheet</CardTitle>
          <Button asChild size="sm" variant="outline"><Link to="/lab-dashboard/dispatch">Open Dispatch</Link></Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {mine.length === 0 ? <p className="text-xs text-muted-foreground py-6 text-center">No runs waiting</p> : mine.slice(0, 10).map((r) => (
            <div key={r.id} className="p-3 rounded-lg border">
              <div className="flex justify-between gap-2">
                <span className="text-sm font-medium capitalize">{r.pickup_type} · {format(new Date(r.pickup_date), "MMM d")}{r.pickup_time ? ` ${r.pickup_time.slice(0, 5)}` : ""}</span>
                <Badge variant={r.urgency === "urgent" ? "destructive" : "outline"} className="text-[10px] h-5 capitalize">{r.status}</Badge>
              </div>
              {r.notes && <p className="text-xs text-muted-foreground mt-1">{r.notes}</p>}
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}

export function LdRoleHome({ role }: { role: Exclude<LabOverviewRole, "admin"> }) {
  const { data: cases = [] } = useLdCases();
  const { data: staff = [] } = useLdStaff();
  return (
    <div className="space-y-6">
      {role === "lab_manager" && <ManagerHome cases={cases} staff={staff} />}
      {role === "lab_technician" && <TechnicianHome cases={cases} staff={staff} />}
      {role === "lab_entry_clerk" && <ClerkHome cases={cases} />}
      {role === "dispatch_rider" && <RiderHome />}
    </div>
  );
}
