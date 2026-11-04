import { useMemo } from "react";
import { format, subMonths } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { useInsightsData } from "@/hooks/useInsightsData";
import { useInventory } from "@/hooks/useInventory";
import { useTreatments } from "@/hooks/useTreatments";
import { useMaterialRecipes, recipeCost } from "@/hooks/useProcurement";
import { useChairNames } from "@/hooks/useClinicChairs";
import { monthlyPnL, materialSpend, profitMargin, procedureMargins } from "@/lib/insights";

const naira = (n: number) => `₦${Math.round(n).toLocaleString()}`;
const tip = { backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 };
const WORK_HOURS_PER_DAY = 10;

export default function ProfitabilityPage() {
  const since = useMemo(() => format(subMonths(new Date(), 6), "yyyy-MM-dd"), []);
  const { data } = useInsightsData(since);
  const { data: inventory = [] } = useInventory();
  const { data: treatments = [] } = useTreatments();
  const { data: recipes = [] } = useMaterialRecipes();
  const chairs = useChairNames();

  const costById = useMemo(() => Object.fromEntries(inventory.map((i) => [i.id, Number(i.unit_cost || 0)])), [inventory]);
  const pnl = useMemo(() => monthlyPnL(data?.invoices ?? [], data?.expenses ?? [], data?.logs ?? [], costById), [data, costById]);
  const revenue = pnl.reduce((s, r) => s + r.revenue, 0);
  const expenses = pnl.reduce((s, r) => s + r.expenses, 0);
  const materials = materialSpend(data?.logs ?? [], costById);
  const days = new Set((data?.appts ?? []).map((a) => a.appointment_date)).size;
  const chairHours = Math.max(1, days * WORK_HOURS_PER_DAY * Math.max(chairs.length, 1));

  const margins = useMemo(() => {
    const byName = new Map<string, typeof recipes>();
    recipes.forEach((r) => byName.set(r.treatment_name, [...(byName.get(r.treatment_name) ?? []), r]));
    const costByName = Object.fromEntries([...byName.entries()].map(([n, l]) => [n, recipeCost(l, costById)]));
    return procedureMargins(treatments.map((t) => ({ name: t.name, price: Number(t.price) })), costByName);
  }, [recipes, treatments, costById]);

  return (
    <div className="space-y-6">
      <PageHeader title="Profitability" description="What the clinic earns after expenses and materials (last 6 months)" />
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          ["Net profit margin", `${profitMargin(revenue, expenses + materials)}%`],
          ["Total billed", naira(revenue)],
          ["Material costs", naira(materials)],
          ["Billed per chair hour", naira(revenue / chairHours)],
        ].map(([k, v]) => (
          <Card key={k}><CardContent className="p-5"><p className="text-xs text-muted-foreground">{k}</p><p className="text-xl font-bold text-foreground">{v}</p></CardContent></Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Income vs costs by month</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={pnl}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
              <Tooltip contentStyle={tip} formatter={(v: number) => naira(v)} />
              <Legend />
              <Bar dataKey="revenue" name="Billed" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="materials" name="Materials" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Treatment profit leaderboard</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-xs text-muted-foreground uppercase"><th className="text-left py-2">Treatment</th><th className="text-right py-2">Fee</th><th className="text-right py-2">Materials</th><th className="text-right py-2">Profit</th><th className="text-right py-2">Margin</th></tr></thead>
            <tbody>
              {margins.map((m) => (
                <tr key={m.name} className="border-b border-border/50">
                  <td className="py-2 font-medium text-foreground">{m.name}</td>
                  <td className="py-2 text-right">{naira(m.price)}</td>
                  <td className="py-2 text-right text-muted-foreground">{m.cost ? naira(m.cost) : "Not set"}</td>
                  <td className="py-2 text-right font-semibold">{naira(m.profit)}</td>
                  <td className="py-2 text-right">{m.margin}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted-foreground mt-3">Material cost comes from the Treatment Materials page.</p>
        </CardContent>
      </Card>
    </div>
  );
}
