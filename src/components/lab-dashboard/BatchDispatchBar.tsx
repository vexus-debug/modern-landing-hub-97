import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Package } from "lucide-react";
import { useLdCases } from "@/hooks/useLabDashboard";
import { useDispatchRiders } from "@/hooks/useDispatchRiders";
import { RiderRouteManifestDialog } from "./RiderRouteManifestDialog";

/** Ready cases list with multi-select; 2+ cases can be bundled into one courier route. */
export function BatchDispatchBar() {
  const { data: cases = [] } = useLdCases();
  const { data: riders = [] } = useDispatchRiders();
  const ready = (cases as any[]).filter((c) => c.status === "ready");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);
  const toggle = (id: string) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n); };
  const chosen = ready.filter((c) => sel.has(c.id));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-primary" /> Ready to deliver ({ready.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {ready.length === 0 ? <p className="text-muted-foreground text-sm">No finished cases waiting for delivery.</p> : (
          <div className="max-h-72 overflow-y-auto divide-y rounded-md border">
            {ready.map((c) => (
              <label key={c.id} className="flex items-center gap-3 p-2 cursor-pointer">
                <Checkbox checked={sel.has(c.id)} onCheckedChange={() => toggle(c.id)} />
                <span className="font-medium">{c.case_number}</span>
                <span className="text-sm text-muted-foreground truncate">{c.client?.clinic_name || "—"}{c.patient_name ? ` · ${c.patient_name}` : ""}</span>
              </label>
            ))}
          </div>
        )}
        {sel.size > 0 && (
          <div className="sticky bottom-2 flex items-center justify-between gap-3 rounded-md border bg-card p-3 shadow-md">
            <span className="text-sm">{sel.size} case(s) selected</span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setSel(new Set())}>Clear</Button>
              <Button size="sm" disabled={sel.size < 2} onClick={() => setOpen(true)}>
                {sel.size < 2 ? "Pick 2 or more" : "Dispatch batch"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
      <RiderRouteManifestDialog open={open} onOpenChange={setOpen} cases={chosen} riders={riders} onDone={() => { setOpen(false); setSel(new Set()); }} />
    </Card>
  );
}
