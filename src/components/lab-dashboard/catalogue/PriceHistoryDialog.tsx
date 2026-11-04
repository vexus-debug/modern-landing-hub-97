import { useState } from "react";
import { format } from "date-fns";
import { Calendar, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/hooks/useAuth";
import { useAddLdWorkTypePrice, useDeleteLdWorkTypePrice, type LdWorkTypePrice } from "@/hooks/useLdWorkTypePrices";
import { priceStatus } from "@/lib/ld-price-history";
import { formatNaira } from "@/lib/ld-phase3";

const fmtDate = (d: string) => format(new Date(d + "T00:00:00"), "MMM dd, yyyy");
const STATUS = {
  active: { label: "Active", variant: "default" as const },
  scheduled: { label: "Scheduled", variant: "outline" as const },
  past: { label: "Past", variant: "secondary" as const },
};

export function PriceHistoryDialog({ workType, prices, onClose }: { workType: any | null; prices: LdWorkTypePrice[]; onClose: () => void }) {
  const { roles } = useAuth();
  const canEdit = roles.includes("admin") || roles.includes("lab_manager");
  const add = useAddLdWorkTypePrice();
  const del = useDeleteLdWorkTypePrice();
  const [price, setPrice] = useState("");
  const [alloc, setAlloc] = useState("");
  const [from, setFrom] = useState(format(new Date(), "yyyy-MM-dd"));
  const [notes, setNotes] = useState("");
  const rows = workType ? prices.filter((p) => p.work_type_id === workType.id) : [];

  const save = () => {
    if (!workType || !price || !from) return;
    add.mutate(
      { work_type_id: workType.id, base_price: Number(price), allocation_price: alloc.trim() ? Number(alloc) : null, effective_from: from, notes: notes || undefined },
      { onSuccess: () => { setPrice(""); setAlloc(""); setNotes(""); } },
    );
  };

  return (
    <Dialog open={!!workType} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Calendar className="h-5 w-5" /> Price history — {workType?.name}</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground">New prices only apply to cases received on or after their Effective From date. Cases already saved keep their price.</p>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Allocation</TableHead>
                <TableHead>Effective From</TableHead>
                <TableHead>Effective To</TableHead>
                <TableHead>Status</TableHead>
                {canEdit && <TableHead />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {!rows.length ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No price history yet — the service's base price is used.</TableCell></TableRow>
              ) : rows.map((p) => {
                const s = STATUS[priceStatus(p)];
                return (
                  <TableRow key={p.id}>
                    <TableCell className="text-right font-semibold">{formatNaira(p.base_price)}</TableCell>
                    <TableCell className="text-right">{p.allocation_price != null ? formatNaira(p.allocation_price) : "—"}</TableCell>
                    <TableCell>{fmtDate(p.effective_from)}</TableCell>
                    <TableCell>{p.effective_to ? fmtDate(p.effective_to) : "Ongoing"}</TableCell>
                    <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                    {canEdit && (
                      <TableCell className="text-right">
                        {priceStatus(p) === "scheduled" && (
                          <Button variant="ghost" size="icon" className="h-7 w-7" title="Remove scheduled price" onClick={() => del.mutate(p.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        {canEdit && (
          <div className="rounded-md border p-3 space-y-3">
            <p className="text-sm font-semibold">Set a new price</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label>New price (₦) *</Label><Input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
              <div><Label>Allocation price (₦)</Label><Input type="number" step="0.01" value={alloc} onChange={(e) => setAlloc(e.target.value)} placeholder="Optional" /></div>
              <div><Label>Effective From *</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
              <div className="sm:col-span-3"><Label>Note</Label><Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. 2027 inflation review" /></div>
            </div>
            <Button onClick={save} disabled={!price || !from || add.isPending} className="w-full">{add.isPending ? "Saving..." : "Save new price"}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
