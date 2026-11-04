import { useMemo } from "react";
import { format, subMonths } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { useInsightsData } from "@/hooks/useInsightsData";
import { useChairNames } from "@/hooks/useClinicChairs";
import { useTreatments } from "@/hooks/useTreatments";
import { chairHeatmap, noShowTrend, referralBreakdown, HOURS } from "@/lib/insights";

const tip = { backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 };
const PIE = ["hsl(var(--secondary))", "hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--muted-foreground))", "hsl(var(--destructive))"];

export default function AnalyticsPage() {
  const since = useMemo(() => format(subMonths(new Date(), 6), "yyyy-MM-dd"), []);
  const { data, isLoading } = useInsightsData(since);
  const chairs = useChairNames();
  const { data: treatments = [] } = useTreatments();

  const grid = useMemo(() => chairHeatmap(data?.appts ?? [], chairs), [data, chairs]);
  const max = Math.max(1, ...Object.values(grid).flatMap((r) => Object.values(r)));
  const trend = useMemo(() => noShowTrend(data?.appts ?? []), [data]);
  const referrals = useMemo(() => referralBreakdown(data?.patients ?? []), [data]);

  const staffRows = useMemo(() => {
    const price = Object.fromEntries(treatments.map((t) => [t.id, Number(t.price)]));
    const name = Object.fromEntries(treatments.map((t) => [t.id, t.name]));
    return (data?.staff ?? []).map((s) => {
      const done = (data?.appts ?? []).filter((a) => a.staff_id === s.id && a.status === "completed");
      const procs = new Map<string, number>();
      done.forEach((a) => a.treatment_id && procs.set(name[a.treatment_id] ?? "Other", (procs.get(name[a.treatment_id] ?? "Other") ?? 0) + 1));
      return {
        id: s.id, name: s.full_name, visits: done.length,
        revenue: done.reduce((sum, a) => sum + (a.treatment_id ? price[a.treatment_id] ?? 0 : 0), 0),
        top: [...procs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, c]) => `${n} (${c})`).join(", "),
      };
    }).filter((r) => r.visits > 0).sort((a, b) => b.revenue - a.revenue);
  }, [data, treatments]);

  return (
    <div className="space-y-6">
      <PageHeader title="Advanced Analytics" description="Chair use, team performance, missed visits and where patients come from (last 6 months)" />
      {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : (
        <>
          <Card>
            <CardHeader><CardTitle className="text-base">Chair busy hours</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="text-xs w-full min-w-[560px]">
                <thead><tr><th className="text-left p-1 text-muted-foreground font-medium">Chair</th>{HOURS.map((h) => <th key={h} className="p-1 text-muted-foreground font-medium">{String(h).padStart(2, "0")}:00</th>)}</tr></thead>
                <tbody>
                  {chairs.map((c) => (
                    <tr key={c}>
                      <td className="p-1 font-medium text-foreground whitespace-nowrap">{c}</td>
                      {HOURS.map((h) => {
                        const v = grid[c]?.[h] ?? 0;
                        return <td key={h} className="p-0.5"><div title={`${v} bookings`} className="h-9 rounded-md flex items-center justify-center bg-secondary text-secondary-foreground" style={{ opacity: v ? 0.2 + 0.8 * (v / max) : 0.06 }}>{v || ""}</div></td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Missed & cancelled visits</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                    <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={tip} />
                    <Legend />
                    <Line dataKey="noShow" name="No-shows" stroke="hsl(var(--destructive))" strokeWidth={2} />
                    <Line dataKey="cancelled" name="Cancelled" stroke="hsl(var(--primary))" strokeWidth={2} />
                    <Line dataKey="rate" name="Missed %" stroke="hsl(var(--secondary))" strokeWidth={2} strokeDasharray="4 4" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">How patients found you</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={referrals} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                      {referrals.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={tip} /><Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">Team performance</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-xs text-muted-foreground uppercase"><th className="text-left py-2">Staff</th><th className="text-right py-2">Visits done</th><th className="text-right py-2">Treatment value</th><th className="text-left py-2 pl-4">Top procedures</th></tr></thead>
                <tbody>
                  {staffRows.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-muted-foreground">No completed visits yet.</td></tr>}
                  {staffRows.map((r) => (
                    <tr key={r.id} className="border-b border-border/50">
                      <td className="py-2 font-medium text-foreground">{r.name}</td>
                      <td className="py-2 text-right">{r.visits}</td>
                      <td className="py-2 text-right">₦{Math.round(r.revenue).toLocaleString()}</td>
                      <td className="py-2 pl-4 text-muted-foreground">{r.top || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
