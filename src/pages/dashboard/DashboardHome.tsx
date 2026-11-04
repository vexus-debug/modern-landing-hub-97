import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  Users, CalendarDays, CreditCard, TrendingUp, UserPlus, CalendarPlus, FileText, Clock, Activity,
  ArrowUpRight, ArrowDownRight, Sparkles,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart, Line, LineChart } from "recharts";
import {
  useDashboardStats, useWeeklyAppointments, useRevenueData, useTodaySchedule, useRecentActivity, useCurrentUserName,
} from "@/hooks/useDashboardData";
import { format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { hasPageAccess } from "@/config/roleAccess";
import { AnimatedCounter } from "@/components/dashboard/AnimatedCounter";
import type { Easing } from "framer-motion";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useMemo, useState } from "react";
import { resolveOverviewRole, showsClinicFinances, OVERVIEW_ROLE_LABELS, type OverviewRole } from "@/lib/overview-role";
import { useMyStaffId, useUnpaidInvoices, useTodayCollections, usePatientAlerts } from "@/hooks/useRoleOverview";
import { PulseRibbon, ClinicalDaySheet, PatientFlowTriage, VIEW_AS_OPTIONS, formatNaira, type PulseItem, type ScheduleItem } from "@/components/dashboard/RoleOverview";
import { Footprints } from "lucide-react";
import { LiveOperatoryBoard } from "@/components/dashboard/LiveOperatoryBoard";
import { WalkThroughVisitDialog } from "@/components/dashboard/WalkThroughVisitDialog";

const statusColors: Record<string, string> = {
  scheduled: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  "in-progress": "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  cancelled: "bg-red-500/10 text-red-700 dark:text-red-400",
};

const statusDots: Record<string, string> = {
  scheduled: "bg-blue-500",
  "in-progress": "bg-amber-500",
  completed: "bg-emerald-500",
  cancelled: "bg-red-500",
};

const activityColors: Record<string, string> = {
  appointment: "bg-blue-500/10 text-blue-600",
  payment: "bg-emerald-500/10 text-emerald-600",
  patient: "bg-violet-500/10 text-violet-600",
  lab: "bg-amber-500/10 text-amber-600",
  prescription: "bg-rose-500/10 text-rose-600",
};

const activityIcons: Record<string, typeof Activity> = {
  appointment: CalendarDays,
  payment: CreditCard,
  patient: Users,
  lab: FileText,
  prescription: FileText,
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount);
}

// Mini sparkline data for stat cards
const sparkData = {
  patients: [{ v: 40 }, { v: 55 }, { v: 48 }, { v: 62 }, { v: 58 }, { v: 72 }, { v: 80 }],
  appointments: [{ v: 12 }, { v: 18 }, { v: 14 }, { v: 22 }, { v: 16 }, { v: 20 }, { v: 18 }],
  payments: [{ v: 38 }, { v: 32 }, { v: 35 }, { v: 30 }, { v: 28 }, { v: 32 }, { v: 32 }],
  revenue: [{ v: 3.2 }, { v: 3.8 }, { v: 4.1 }, { v: 3.6 }, { v: 4.5 }, { v: 4.85 }],
};

function MiniSparkline({ data, color, height = 32 }: { data: { v: number }[]; color: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data}>
        <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

const stagger = {
  container: { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } },
  item: { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const } } },
};

export default function DashboardHome() {
  const [walkOpen, setWalkOpen] = useState(false);
  const { roles } = useAuth();
  const baseRole = resolveOverviewRole(roles);
  const [viewAs, setViewAs] = useState<OverviewRole | null>(null);
  const role = baseRole === "admin" ? viewAs ?? "admin" : baseRole;
  const finances = showsClinicFinances(role);
  const clinical = role === "dentist" || role === "assistant";

  const { data: weeklyData } = useWeeklyAppointments();
  const { data: revenueData } = useRevenueData();
  const { data: todayAppointments } = useTodaySchedule();
  const { data: activities } = useRecentActivity();
  const { data: myStaffId } = useMyStaffId();
  const { data: unpaid } = useUnpaidInvoices(finances || role === "receptionist");
  const { data: collected } = useTodayCollections(finances);

  const schedule = (todayAppointments || []) as ScheduleItem[];
  const recentActivities = activities || [];
  const mySchedule = useMemo(
    () => (role === "dentist" && myStaffId && baseRole !== "admin" ? schedule.filter((a) => a.dentistId === myStaffId) : schedule),
    [schedule, role, myStaffId, baseRole],
  );
  const patientIds = useMemo(
    () => Array.from(new Set(schedule.map((a) => a.patientId).filter(Boolean) as string[])),
    [schedule],
  );
  const { data: alerts = {} } = usePatientAlerts(patientIds);

  const canSeePatients = hasPageAccess(roles, "/dashboard/patients");
  const canSeeAppointments = hasPageAccess(roles, "/dashboard/appointments");

  const count = (list: ScheduleItem[], st: string) => list.filter((a) => a.status === st).length;
  const activeList = schedule.filter((a) => a.status !== "cancelled");

  const pulse: PulseItem[] = (() => {
    switch (role) {
      case "dentist":
      case "assistant": {
        const flagged = mySchedule.filter((a) => a.patientId && alerts[a.patientId]).length;
        return [
          { label: "My patients today", value: mySchedule.length },
          { label: "In the chair now", value: count(mySchedule, "in-progress") },
          { label: "Still to see", value: count(mySchedule, "scheduled") },
          { label: "With medical alerts", value: flagged, tone: flagged ? "warn" : "default" },
        ];
      }
      case "receptionist":
        return [
          { label: "Waiting", value: count(schedule, "scheduled") },
          { label: "In the chair", value: count(schedule, "in-progress") },
          { label: "Ready to check out", value: count(schedule, "completed") },
          { label: "Bills due today", value: unpaid?.todayCount ?? 0 },
        ];
      case "accountant":
        return [
          { label: "Collected today", value: formatNaira(collected ?? 0) },
          { label: "Due today", value: formatNaira(unpaid?.todayDue ?? 0) },
          { label: "Owed 30+ days", value: formatNaira(unpaid?.aged ?? 0), tone: (unpaid?.aged ?? 0) > 0 ? "warn" : "default" },
          { label: "Total unpaid", value: formatNaira(unpaid?.total ?? 0) },
        ];
      default: {
        const busy = count(schedule, "in-progress");
        return [
          { label: "Visits today", value: activeList.length },
          { label: "In the chair now", value: busy },
          { label: "Collected today", value: formatNaira(collected ?? 0) },
          { label: "Owed 30+ days", value: formatNaira(unpaid?.aged ?? 0), tone: (unpaid?.aged ?? 0) > 0 ? "warn" : "default" },
        ];
      }
    }
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs text-muted-foreground">{format(new Date(), "EEEE, d MMMM")}</p>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">{OVERVIEW_ROLE_LABELS[role]} day sheet</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {canSeeAppointments && (
            <Button variant="outline" onClick={() => setWalkOpen(true)} className="min-h-11 sm:min-h-9">
              <Footprints className="mr-2 h-4 w-4" />Walk through a visit
            </Button>
          )}
          {canSeePatients && (
            <Button variant="outline" asChild className="min-h-11 sm:min-h-9">
              <Link to="/dashboard/patients"><UserPlus className="mr-2 h-4 w-4" />New patient</Link>
            </Button>
          )}
          {canSeeAppointments && (
            <Button variant="secondary" asChild className="min-h-11 sm:min-h-9">
              <Link to="/dashboard/appointments"><CalendarPlus className="mr-2 h-4 w-4" />Book appointment</Link>
            </Button>
          )}
        </div>
      </div>

      {baseRole === "admin" && (
        <div role="group" aria-label="View as" className="flex flex-wrap items-center gap-1 text-sm">
          <span className="text-muted-foreground mr-1">View as</span>
          {VIEW_AS_OPTIONS.map((o) => (
            <button
              key={o.role}
              onClick={() => setViewAs(o.role === "admin" ? null : o.role)}
              aria-pressed={role === o.role}
              className={`min-h-11 sm:min-h-8 px-3 rounded-full border transition-colors ${role === o.role ? "bg-secondary text-secondary-foreground border-secondary" : "border-border text-muted-foreground hover:bg-muted"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}

      <PulseRibbon items={pulse} />

      {clinical && (
        <ClinicalDaySheet items={mySchedule} alerts={alerts} title={role === "dentist" ? "My patients today" : "Today's clinical list"} />
      )}
      {role === "receptionist" && <PatientFlowTriage items={activeList} alerts={alerts} />}
      {finances && canSeeAppointments && <LiveOperatoryBoard />}
      <WalkThroughVisitDialog open={walkOpen} onOpenChange={setWalkOpen} />

      {/* Charts Row */}
      {finances && (
        <motion.div
          className="grid gap-4 lg:grid-cols-2"
          variants={stagger.container}
          initial="hidden"
          animate="visible"
        >
          {(
            <motion.div variants={stagger.item}>
              <Card className="glass-card">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Weekly Appointments</CardTitle>
                      <CardDescription>Appointment trends this week</CardDescription>
                    </div>
                    <div className="flex gap-1">
                      {["7D", "30D"].map((label) => (
                        <button key={label} className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${label === "7D" ? "bg-secondary/10 text-secondary" : "text-muted-foreground hover:bg-muted"}`}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={weeklyData || []}>
                      <defs>
                        <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--secondary))" stopOpacity={0.9} />
                          <stop offset="100%" stopColor="hsl(var(--secondary))" stopOpacity={0.4} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" vertical={false} />
                      <XAxis dataKey="day" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border) / 0.5)",
                          borderRadius: "12px",
                          fontSize: "12px",
                          boxShadow: "0 8px 24px -4px hsl(var(--foreground) / 0.1)",
                          backdropFilter: "blur(8px)",
                        }}
                      />
                      <Bar dataKey="count" fill="url(#barGradient)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>
          )}
          {(
            <motion.div variants={stagger.item}>
              <Card className="glass-card">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Revenue Overview</CardTitle>
                      <CardDescription>Monthly revenue trend (₦)</CardDescription>
                    </div>
                    <div className="flex gap-1">
                      {["6M", "1Y"].map((label) => (
                        <button key={label} className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${label === "6M" ? "bg-secondary/10 text-secondary" : "text-muted-foreground hover:bg-muted"}`}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={revenueData || []}>
                      <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--secondary))" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="hsl(var(--secondary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" vertical={false} />
                      <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border) / 0.5)",
                          borderRadius: "12px",
                          fontSize: "12px",
                          boxShadow: "0 8px 24px -4px hsl(var(--foreground) / 0.1)",
                        }}
                        formatter={(value: number) => [formatCurrency(value), "Revenue"]}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="hsl(var(--secondary))" fill="url(#areaGradient)" strokeWidth={2.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </motion.div>
      )}

      <div>
        <div>
        {/* Activity Feed - Timeline Style */}
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Recent Activity</CardTitle>
              <Sparkles className="h-4 w-4 text-secondary/50" />
            </div>
            <CardDescription>Latest clinic updates</CardDescription>
          </CardHeader>
          <CardContent className="px-4">
            <div className="space-y-1">
              {recentActivities.length === 0 ? (
                <div className="text-center py-8">
                  <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-2">
                    <Activity className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">No recent activity</p>
                </div>
              ) : recentActivities.map((activity) => {
                const Icon = activityIcons[activity.event_type] || Activity;
                const colorClass = activityColors[activity.event_type] || "bg-muted text-muted-foreground";
                return (
                  <div key={activity.id} className="timeline-item flex gap-3 pb-4">
                    <div className={`h-8 w-8 rounded-full ${colorClass} flex items-center justify-center shrink-0 mt-0.5 ring-2 ring-card`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-tight">{activity.description}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {format(new Date(activity.created_at), "MMM d, h:mm a")}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
