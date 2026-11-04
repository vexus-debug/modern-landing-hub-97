import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PRICE_TIERS, PRICE_TIER_LABELS, resolveTierPrice, formatNaira } from "@/lib/ld-phase3";
import { useUpdateLdWorkType } from "@/hooks/useLabDashboard";
import { toast } from "sonner";

/** Edit the tier price schedule (Tier A–C, DSO) for one restoration service. */
export function PriceMatrixEditor({ workType, onClose }: { workType: any | null; onClose: () => void }) {
  const update = useUpdateLdWorkType();
  const [prices, setPrices] = useState<Record<string, string>>({});

  useEffect(() => {
    const tp = (workType?.tier_prices || {}) as Record<string, number>;
    setPrices(Object.fromEntries(PRICE_TIERS.filter((t) => t !== "standard").map((t) => [t, tp[t] ? String(tp[t]) : ""])));
  }, [workType]);

  if (!workType) return null;
  const save = () => {
    const tier_prices = Object.fromEntries(
      Object.entries(prices).filter(([, v]) => v.trim() !== "" && Number(v) > 0).map(([k, v]) => [k, Number(v)]),
    );
    update.mutate({ id: workType.id, tier_prices } as any, {
      onSuccess: () => { toast.success("Price schedule saved"); onClose(); },
    });
  };

  return (
    <Dialog open={!!workType} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Price schedule · {workType.name}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-md bg-muted/40 p-3 text-sm">
            <span>Standard (base price)</span>
            <span className="font-semibold">{formatNaira(workType.base_price)}</span>
          </div>
          {PRICE_TIERS.filter((t) => t !== "standard").map((t) => (
            <div key={t} className="grid grid-cols-[90px_1fr_auto] items-center gap-3">
              <Label>{PRICE_TIER_LABELS[t]}</Label>
              <Input type="number" min={0} placeholder="Same as standard" value={prices[t] ?? ""} onChange={(e) => setPrices((p) => ({ ...p, [t]: e.target.value }))} />
              <span className="text-xs text-muted-foreground w-20 text-right">
                {formatNaira(resolveTierPrice(workType.base_price, { [t]: Number(prices[t]) }, t))}
              </span>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Leave a tier empty to charge the standard price.</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={update.isPending}>Save schedule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
