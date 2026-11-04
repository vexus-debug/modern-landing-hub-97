import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { Progress } from "@/components/ui/progress";
import { FlaskConical, Wallet, AlertTriangle, Truck, Package, Building2 } from "lucide-react";
import {
  labBalances, totals, supplierBalances, readCourier,
  type LabOrderLite, type PaymentLite,
} from "@/lib/clinic-payables";
import { motion } from "framer-motion";

const fmt = (v: number) => `₦${Math.round(v).toLocaleString()}`;

const fadeIn = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function LabDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["clinic-outsource-summary"],
    queryFn: async () => {
      const [ordersQ, expensesQ, suppliersQ, posQ] = await Promise.all([
        supabase.from("lab_orders").select("lab_name, status, received_date, notes, lab_order_items(total_price)"),
        supabase.from("expenses").select("vendor, amount, category"),
        supabase.from("suppliers").select("id, name"),
        supabase.from("purchase_orders").select("supplier_id, status, total_amount"),
      ]);
      if (ordersQ.error) throw ordersQ.error;
      if (expensesQ.error) throw expensesQ.error;
      if (suppliersQ.error) throw suppliersQ.error;
      if (posQ.error) throw posQ.error;
      return {
        orders: (ordersQ.data || []) as unknown as (LabOrderLite & { id: string; notes: string | null; lab_work_type: string | null })[],
        expenses: (expensesQ.data || []) as unknown as PaymentLite[],
        suppliers: (suppliersQ.data || []) as { id: string; name: string }[],
        pos: (posQ.data || []) as { supplier_id: string | null; status: string; total_amount: number }[],
      };
    },
  });

  if (isLoading || !data) return <PageSkeleton />;

  const labRows = labBalances(data.orders, data.expenses);
  const labTotals = totals(labRows);
  const supplierRows = supplierBalances(data.suppliers, data.pos, data.expenses)
    .filter((s) => s.outstanding > 0)
    .sort((a, b) => b.outstanding - a.outstanding);
  const suppliersOwed = supplierRows.reduce((t, s) => t + s.outstanding, 0);

  const paidPct = labTotals.billed > 0 ? Math.round((labTotals.paid / labTotals.billed) * 100) : 0;

  const courierOrders = data.orders
    .map((o) => ({ o, c: readCourier(o.notes) }))
    .filter((x) => x.c && x.c.name)
    .slice(0, 8);

  const kpis = [
    { title: "Billed by labs", value: fmt(labTotals.billed), icon: FlaskConical, color: "text-primary", border: "border-primary/20" },
    { title: "Paid to labs", value: fmt(labTotals.paid), icon: Wallet, color: "text-emerald-600", border: "border-emerald-500/20" },
    { title: "Outstanding with labs", value: fmt(labTotals.outstanding), icon: AlertTriangle, color: "text-destructive", border: "border-destructive/20" },
    { title: "Owed to suppliers", value: fmt(suppliersOwed), icon: Package, color: "text-amber-600", border: "border-amber-500/20" },
  ];

  return (
    <div className="space-y-8">
      <motion.div variants={fadeIn} initial="hidden" animate="visible">
        <h1 className="text-2xl font-bold tracking-tight">Lab Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          What the clinic owes across all its outside labs — billed, paid and outstanding at a glance
        </p>
      </motion.div>

      {/* KPI strip */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.title} className={`border ${k.border}`}>
            <CardContent className="p-5 flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{k.title}</p>
                <p className="text-2xl font-bold tracking-tight">{k.value}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-muted/40 flex items-center justify-center">
                <k.icon className={`h-5 w-5 ${k.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Collection progress */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground font-medium">Share of lab bills settled</span>
            <span className="text-xs font-semibold text-secondary">{paidPct}%</span>
          </div>
          <Progress value={paidPct} className="h-2" />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Per-lab breakdown */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" /> By outside lab
            </CardTitle>
            <CardDescription className="text-xs">Every partner lab and where its balance stands</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {labRows.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">No lab orders yet — balances appear as orders are placed.</p>
            ) : labRows.map((b) => (
              <div key={b.lab} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1.4fr_repeat(3,auto)_auto] gap-x-4 gap-y-1 items-center p-3 rounded-lg border border-border/40 hover:bg-muted/30 transition-colors">
                <div>
                  <p className="text-sm font-medium">{b.lab}</p>
                  <p className="text-[11px] text-muted-foreground">{b.orders} orders · {b.delivered} delivered</p>
                </div>
                <div className="text-right"><p className="text-[10px] text-muted-foreground uppercase">Billed</p><p className="text-sm font-semibold tabular-nums">{fmt(b.billed)}</p></div>
                <div className="text-right"><p className="text-[10px] text-muted-foreground uppercase">Paid</p><p className="text-sm font-semibold tabular-nums text-emerald-600">{fmt(b.paid)}</p></div>
                <div className="text-right"><p className="text-[10px] text-muted-foreground uppercase">Outstanding</p><p className={`text-sm font-semibold tabular-nums ${b.outstanding > 0 ? "text-destructive" : ""}`}>{fmt(b.outstanding)}</p></div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Courier tracker */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Truck className="h-4 w-4 text-secondary" /> Courier
            </CardTitle>
            <CardDescription className="text-xs">Pickups and deliveries in motion</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {courierOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">No courier details yet — add them on any lab work order.</p>
            ) : courierOrders.map(({ o, c }) => (
              <div key={o.id ?? c!.ref} className="p-3 rounded-lg border border-border/40 hover:bg-muted/30 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium truncate">{c!.name}</p>
                  <Badge variant="outline" className="text-[10px] shrink-0">{c!.status}</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {o.lab_name} · {o.lab_work_type}
                  {c!.ref ? ` · Ref ${c!.ref}` : ""}
                </p>
                {c!.date && <p className="text-[10px] text-muted-foreground mt-0.5">{c!.date}</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Suppliers owed */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Package className="h-4 w-4 text-amber-600" /> Owed to suppliers
          </CardTitle>
          <CardDescription className="text-xs">What the clinic still owes the companies it buys supplies from</CardDescription>
        </CardHeader>
        <CardContent>
          {supplierRows.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">All supplier bills are settled.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {supplierRows.slice(0, 6).map((s) => (
                <div key={s.id} className="p-3 rounded-lg border border-border/40 flex items-center justify-between">
                  <p className="text-sm font-medium truncate">{s.name}</p>
                  <p className="text-sm font-semibold text-amber-600 tabular-nums">{fmt(s.outstanding)}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
