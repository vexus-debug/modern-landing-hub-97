import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Coins } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { InventoryThumb } from "@/components/dashboard/InventoryImage";
import { useInventory } from "@/hooks/useInventory";
import { useInventoryLogs } from "@/hooks/useProcurement";

const naira = (n: number) => `₦${Math.round(n).toLocaleString()}`;
const tip = { backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 };

export default function MaterialCostsPage() {
  const { data: inventory = [] } = useInventory();
  const { data: logs = [] } = useInventoryLogs();

  const { byCategory, top, total } = useMemo(() => {
    const byId = Object.fromEntries(inventory.map((i) => [i.id, i]));
    const spendById = new Map<string, number>();
    logs.forEach((l) => {
      if ((l.change_type !== "use" && l.change_type !== "waste") || l.quantity_change >= 0) return;
      const item = byId[l.inventory_id];
      if (!item) return;
      spendById.set(l.inventory_id, (spendById.get(l.inventory_id) ?? 0) + Math.abs(l.quantity_change) * Number(item.unit_cost || 0));
    });
    const cat = new Map<string, number>();
    spendById.forEach((v, id) => cat.set(byId[id].category, (cat.get(byId[id].category) ?? 0) + v));
    return {
      byCategory: [...cat.entries()].map(([category, spend]) => ({ category, spend })).sort((a, b) => b.spend - a.spend),
      top: [...spendById.entries()].map(([id, spend]) => ({ item: byId[id], spend })).sort((a, b) => b.spend - a.spend).slice(0, 10),
      total: [...spendById.values()].reduce((s, v) => s + v, 0),
    };
  }, [inventory, logs]);

  return (
    <div className="space-y-6">
      <PageHeader title="Material Costs" description="What clinical supplies used and wasted have cost the clinic" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Materials used & wasted</p><p className="text-2xl font-bold text-foreground">{naira(total)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Categories with spend</p><p className="text-2xl font-bold text-foreground">{byCategory.length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Biggest category</p><p className="text-2xl font-bold text-foreground">{byCategory[0]?.category ?? "—"}</p></CardContent></Card>
      </div>
      {total === 0 ? (
        <Card><EmptyState icon={Coins} title="No material usage yet" description="Log stock used or wasted on the Stock page to see costs here." /></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base">Spend by category</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={byCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="category" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={tip} formatter={(v: number) => naira(v)} />
                  <Bar dataKey="spend" fill="hsl(var(--secondary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Top consumables by cost</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {top.map(({ item, spend }) => (
                <div key={item.id} className="flex items-center gap-3 min-h-11">
                  <InventoryThumb url={item.image_url} name={item.name} size="h-9 w-9" />
                  <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate text-foreground">{item.name}</p><p className="text-xs text-muted-foreground">{item.category}</p></div>
                  <span className="text-sm font-semibold text-foreground">{naira(spend)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
