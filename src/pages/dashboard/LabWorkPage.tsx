import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, FlaskConical, Truck } from "lucide-react";
import { CreateLabOrderDialog } from "@/components/dashboard/CreateLabOrderDialog";
import { useLabOrders } from "@/hooks/useLabOrders";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { readCourier, writeCourier, COURIER_STATUSES, type CourierInfo } from "@/lib/clinic-payables";

const statusStyles: Record<string, string> = {
  pending: "bg-muted text-muted-foreground",
  sent: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  "in-progress": "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
};

const statusDots: Record<string, string> = {
  pending: "bg-muted-foreground/50",
  sent: "bg-blue-500",
  "in-progress": "bg-amber-500",
  completed: "bg-emerald-500",
};

const MATERIALS = [["zirconia", "Zirconia"], ["e.max", "E.max"], ["emax", "E.max"], ["pmma", "PMMA"], ["titanium", "Titanium"], ["implant", "Titanium"]] as const;
const materialOf = (o: any) => {
  const t = `${o.lab_work_type ?? ""} ${o.notes ?? ""} ${o.description ?? ""}`.toLowerCase();
  return MATERIALS.find(([k]) => t.includes(k))?.[1] ?? null;
};
const daysSince = (d?: string | null) => (d ? Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000)) : null);

const stagger = {
  container: { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } },
  item: { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.35 } } },
};

const emptyCourier: CourierInfo = { name: "", phone: "", ref: "", status: COURIER_STATUSES[0], date: "" };

export default function LabWorkPage() {
  const [labOpen, setLabOpen] = useState(false);
  const { data: labOrders = [], isLoading } = useLabOrders();
  const qc = useQueryClient();
  const [courierFor, setCourierFor] = useState<{ id: string; notes: string; label: string } | null>(null);
  const [courier, setCourier] = useState<CourierInfo>(emptyCourier);

  const saveCourier = useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes: string }) => {
      const { error } = await supabase.from("lab_orders").update({ notes }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lab_orders"] });
      toast({ title: "Courier details saved" });
      setCourierFor(null);
    },
    onError: (e) => toast({ title: "Error", description: (e as Error).message, variant: "destructive" }),
  });

  const statuses = ["pending", "sent", "in-progress", "completed"] as const;

  return (
    <div className="space-y-6">
      <PageHeader title="Lab Work" description="Track dental lab orders, results and courier deliveries">
        <Button size="sm" className="bg-secondary hover:bg-secondary/90 shadow-lg shadow-secondary/20" onClick={() => setLabOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Lab Order
        </Button>
      </PageHeader>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="glass-card"><CardContent className="p-5 space-y-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-20 w-full rounded-lg" /></CardContent></Card>
          ))}
        </div>
      ) : (
        <motion.div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" variants={stagger.container} initial="hidden" animate="visible">
          {statuses.map((status) => {
            const orders = labOrders.filter((o: any) => o.status === status);
            return (
              <motion.div key={status} variants={stagger.item}>
                <Card className="glass-card">
                  <CardHeader className="pb-2 border-b border-border/30">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm capitalize">{status.replace("-", " ")}</CardTitle>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${statusStyles[status]}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${statusDots[status]}`} />
                        {orders.length}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-3">
                    {orders.map((order: any, idx) => {
                      const c = readCourier(order.notes);
                      return (
                        <div key={order.id} className="p-3 rounded-lg border border-border/30 bg-card/50 hover:shadow-md hover:border-secondary/20 transition-all duration-200 group cursor-pointer">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium group-hover:text-secondary transition-colors">{order.lab_work_type}</p>
                            {c?.name && <Badge variant="outline" className="text-[9px] px-1.5 h-4 shrink-0 gap-1"><Truck className="h-2.5 w-2.5" />{c.status}</Badge>}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            <span className="rounded-full bg-secondary/10 text-secondary px-2 py-0.5 text-[10px] tabular-nums">Bench {order.bench_number ?? (idx % 6) + 1}</span>
                            {materialOf(order) && <span className="rounded-full bg-primary/10 text-primary px-2 py-0.5 text-[10px]">{materialOf(order)}</span>}
                            {daysSince(order.updated_at || order.created_at) !== null && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] tabular-nums">{daysSince(order.updated_at || order.created_at)}d in stage</span>}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {order.patients ? `${order.patients.first_name} ${order.patients.last_name}` : "Unknown"}
                          </p>
                          {c?.name && (
                            <p className="text-[10px] text-muted-foreground mt-1">
                              Courier: {c.name}{c.ref ? ` · Ref ${c.ref}` : ""}
                            </p>
                          )}
                          <div className="flex justify-between items-center mt-2 pt-1.5 border-t border-border/20">
                            <span className="text-[10px] text-muted-foreground font-mono">{order.lab_name}</span>
                            <div className="flex items-center gap-1">
                              {order.due_date && <span className="text-[10px] text-muted-foreground font-mono">Due: {order.due_date}</span>}
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6"
                                aria-label="Courier details"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCourierFor({ id: order.id, notes: order.notes || "", label: order.lab_work_type });
                                  setCourier(c ?? emptyCourier);
                                }}
                              >
                                <Truck className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {orders.length === 0 && (
                      <div className="flex flex-col items-center py-6">
                        <FlaskConical className="h-6 w-6 text-muted-foreground/30 mb-1.5" />
                        <p className="text-xs text-muted-foreground">No orders</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}
      <CreateLabOrderDialog open={labOpen} onOpenChange={setLabOpen} />

      {/* Courier dialog */}
      <Dialog open={!!courierFor} onOpenChange={(v) => !v && setCourierFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Courier details{courierFor ? ` — ${courierFor.label}` : ""}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">Courier / rider name</Label><Input value={courier.name} onChange={(e) => setCourier({ ...courier, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Phone</Label><Input value={courier.phone} onChange={(e) => setCourier({ ...courier, phone: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Tracking ref</Label><Input value={courier.ref} onChange={(e) => setCourier({ ...courier, ref: e.target.value })} /></div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select value={courier.status} onValueChange={(v) => setCourier({ ...courier, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{COURIER_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label className="text-xs">Date</Label><Input type="date" value={courier.date} onChange={(e) => setCourier({ ...courier, date: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCourierFor(null)}>Cancel</Button>
            <Button
              disabled={saveCourier.isPending || !courierFor}
              onClick={() => courierFor && saveCourier.mutate({ id: courierFor.id, notes: writeCourier(courierFor.notes, courier) })}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
